import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_DOMAIN } from '@/lib/supabase/config';
import { destinoSeguro } from '@/lib/nav';

// Limpa a sessão guardada neste navegador (cookies antigos ou duplicados que impedem o login)
// e volta para a tela de entrar. Só mexe nos cookies do DetailHub; nada do banco é alterado.
function limpar(req: NextRequest) {
  const next = destinoSeguro(req.nextUrl.searchParams.get('next'));
  const res = NextResponse.redirect(new URL(`/entrar?erro=sessao&next=${encodeURIComponent(next)}`, req.url), 303);
  // O navegador apaga todos os cookies do site (inclusive os que o servidor não consegue enxergar direito).
  res.headers.set('Clear-Site-Data', '"cookies"');
  res.headers.set('Cache-Control', 'no-store');
  // Reforço para navegadores que ignoram o cabeçalho acima: expira cada cookie de sessão nas duas formas.
  const nomes = new Set(
    (req.headers.get('cookie') ?? '').split(/;\s*/).map((p) => p.split('=')[0].trim()).filter((n) => n.startsWith('sb-')),
  );
  for (const n of nomes) {
    res.headers.append('Set-Cookie', `${n}=; Path=/; Max-Age=0; Secure; SameSite=Lax`);
    if (COOKIE_DOMAIN) res.headers.append('Set-Cookie', `${n}=; Path=/; Domain=${COOKIE_DOMAIN}; Max-Age=0; Secure; SameSite=Lax`);
  }
  return res;
}

export const GET = limpar;
export const POST = limpar;
