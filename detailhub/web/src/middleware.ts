import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_DOMAIN, SUPABASE_KEY, SUPABASE_URL } from './lib/supabase/config';

const PROTEGIDAS = ['/app', '/plataforma', '/conta'];

export async function middleware(req: NextRequest) {
  // As rotas /api conferem a sessão por conta própria: pular aqui deixa cada pedido mais leve.
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.next();
  // Cookie de sessão repetido (sobra de um login antigo com outro alcance): o navegador manda os dois e o
  // servidor pode ler o velho. Limpa antes de qualquer coisa — evita a pessoa ficar presa no login.
  if (req.method === 'GET' && !req.headers.get('rsc') && req.nextUrl.pathname !== '/limpar-sessao'
    && req.nextUrl.searchParams.get('erro') !== 'sessao' && cookieDuplicado(req)) {
    const url = new URL('/limpar-sessao', req.url);
    url.searchParams.set('next', req.nextUrl.pathname === '/entrar' ? (req.nextUrl.searchParams.get('next') ?? '/app') : req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : undefined,
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  const p = req.nextUrl.pathname;
  // Conta com verificação em duas etapas que ainda não digitou o código nesta sessão: pede o código antes de seguir.
  const precisaLogin = PROTEGIDAS.some((x) => p === x || p.startsWith(x + '/')) || p === '/apresentacao' || p.startsWith('/apresentacao/');
  const hostMfa = (req.headers.get('host') ?? '').toLowerCase();
  const naEmpresa = hostMfa.endsWith('.detailhub.com.br') && !hostMfa.startsWith('www.') && p === '/';
  if (data.user && (precisaLogin || naEmpresa) && !req.headers.get('next-action')) {
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      const destino = naEmpresa ? `https://${hostMfa}/` : p + req.nextUrl.search;
      const url = new URL('/verificar', 'https://detailhub.com.br'); url.searchParams.set('next', destino);
      return NextResponse.redirect(naEmpresa ? url : new URL(`/verificar?next=${encodeURIComponent(destino)}`, req.url));
    }
  }
  // Endereço próprio da empresa (ex.: wingard.detailhub.com.br): a página inicial é a versão de apresentação dela.
  const host = (req.headers.get('host') ?? '').toLowerCase();
  const sub = host.endsWith('.detailhub.com.br') ? host.slice(0, -'.detailhub.com.br'.length) : '';
  if (sub && sub !== 'www' && p === '/') {
    if (!data.user) {
      const url = req.nextUrl.clone(); url.pathname = '/entrar'; url.search = '?next=/';
      return NextResponse.redirect(url);
    }
    // o slug vai no caminho: a reescrita no Cloudflare perde a query string
    const url = req.nextUrl.clone(); url.pathname = `/apresentacao/${encodeURIComponent(sub)}`; url.search = '';
    return NextResponse.rewrite(url, { headers: res.headers });
  }
  if (!data.user && PROTEGIDAS.some((x) => p === x || p.startsWith(x + '/'))) {
    const url = req.nextUrl.clone();
    url.pathname = '/entrar';
    url.search = `?next=${encodeURIComponent(p + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return res;
}

function cookieDuplicado(req: NextRequest) {
  const nomes = (req.headers.get('cookie') ?? '').split(/;\s*/).map((p) => p.split('=')[0].trim()).filter((n) => n.startsWith('sb-'));
  return new Set(nomes).size !== nomes.length;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
};
