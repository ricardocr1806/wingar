import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/supabase/server';
import { Marca } from '@/app/ui';
import { DuasEtapas } from '@/app/plataforma/seguranca/DuasEtapas';

export const metadata = { title: 'Verificação em duas etapas · DetailHub' };

// Para quem precisa ativar as duas etapas fora do painel (ex.: dono reserva recém-convidado).
export default async function SegurancaConta() {
  const { sb, user } = await usuarioAtual();
  if (!user) redirect('/entrar?next=/conta/seguranca');
  const [{ data: fatores }, { data: dono }, { data: cadastrado }] = await Promise.all([sb.auth.mfa.listFactors(), sb.rpc('eh_dono_plataforma'), sb.rpc('sou_dono_cadastrado')]);
  if (dono) redirect('/plataforma');
  const ativa = (fatores?.totp ?? []).length > 0;
  return (
    <main className="auth" style={{ maxWidth: 620 }}>
      <Marca />
      <h1>Verificação em duas etapas</h1>
      {cadastrado && <p className="muted">Você é dono da plataforma. Para usar o painel de dono, ative a verificação em duas etapas: depois da senha, o login vai pedir o código do seu celular.</p>}
      <section className="auth-card campos"><DuasEtapas ativa={ativa} depois={cadastrado ? { href: '/plataforma', texto: 'Ir para o painel' } : { href: '/app', texto: 'Continuar' }} /></section>
      <form action="/sair" method="post" style={{ textAlign: 'center' }}><button className="link">Sair</button></form>
    </main>
  );
}
