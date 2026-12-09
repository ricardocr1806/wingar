import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { acertarPerfil, mudarEmail, mudarNome, mudarSenha } from '@/lib/conta';

// "Minha conta" dentro do sistema da empresa: dados de quem está logado e troca de nome/senha.
export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ erro: 'Entre de novo.' }, { status: 401 });
  const { data: f } = await sb.auth.mfa.listFactors();
  if (user.email) await acertarPerfil(sb, user.id, user.email).catch(() => {});
  return NextResponse.json({
    emailNovo: user.new_email ?? '',
    nome: String(user.user_metadata?.full_name ?? ''), email: user.email ?? '',
    temSenha: (user.identities ?? []).some((i) => i.provider === 'email'),
    duasEtapas: (f?.totp ?? []).length > 0,
  }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ erro: 'Sua sessão terminou. Entre de novo.' }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const r = b.acao === 'nome' ? await mudarNome(sb, b.nome) : b.acao === 'senha' ? await mudarSenha(sb, b.atual, b.senha, b.confirmar)
    : b.acao === 'email' ? await mudarEmail(sb, b.email, b.senha) : { erro: 'Pedido inválido.' };
  return NextResponse.json(r, { status: r.erro ? 400 : 200 });
}
