import Link from 'next/link';
import { usuarioAtual } from '@/lib/supabase/server';
import { Aviso, Marca } from '@/app/ui';
import { aceitarDono } from './actions';

export const metadata = { title: 'Convite de dono · DetailHub' };

export default async function ConviteDono({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { token } = await params; const { erro } = await searchParams;
  const { sb, user } = await usuarioAtual();
  const { data } = await sb.rpc('ver_convite_dono', { p_token: token });
  const c = (data as { email: string; expirado: boolean; usado: boolean }[] | null)?.[0];
  const volta = encodeURIComponent(`/dono/${token}`);
  let corpo: React.ReactNode;
  if (!c) corpo = <p>Este convite não existe.</p>;
  else if (c.usado) corpo = <p>Este convite já foi usado.</p>;
  else if (c.expirado) corpo = <p>Este convite venceu. Peça um novo ao dono da plataforma.</p>;
  else if (!user) corpo = (<>
    <p>Este convite é para <b>{c.email}</b>. Entre (ou crie sua conta) com esse e-mail para continuar.</p>
    <Link className="btn pri" href={`/entrar?next=${volta}`}>Entrar</Link>
    <Link className="btn" href={`/entrar?modo=cadastrar&next=${volta}`}>Criar conta com {c.email}</Link>
  </>);
  else if (user.email?.toLowerCase() !== c.email) corpo = (<>
    <p>Este convite é para <b>{c.email}</b>, mas você está logado como <b>{user.email}</b>.</p>
    <form action="/sair" method="post"><button className="btn">Sair e entrar com o e-mail certo</button></form>
  </>);
  else corpo = (<>
    <p>Você foi convidado para ser <b>dono da plataforma DetailHub</b>, com acesso a todas as empresas.</p>
    <p className="muted" style={{ fontSize: 13.5 }}>No próximo passo, você ativa a verificação em duas etapas (código no celular). Sem ela, o acesso de dono não funciona.</p>
    <form action={aceitarDono}><input type="hidden" name="token" value={token} /><button className="btn pri" style={{ width: '100%' }}>Aceitar e continuar</button></form>
  </>);
  return (
    <main className="auth"><Marca /><h1>Convite de dono</h1><Aviso erro={erro} /><div className="auth-card campos">{corpo}</div></main>
  );
}
