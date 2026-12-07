import { usuarioAtual } from '@/lib/supabase/server';
import { DuasEtapas } from './DuasEtapas';
import { Donos } from './Donos';

export default async function Seguranca() {
  const { sb } = await usuarioAtual();
  const { data } = await sb.auth.mfa.listFactors();
  const ativa = (data?.totp ?? []).length > 0;
  const { data: donos } = await sb.rpc('donos_plataforma');
  return (
    <>
      <div className="topo"><div><span className="faint" style={{ fontSize: 13 }}>Painel administrativo</span><h1>Segurança da sua conta</h1>
        <p className="muted">Sua conta acessa todas as empresas. Com a verificação em duas etapas, só a senha não basta: é preciso também o código do seu celular.</p></div></div>
      <section className="card" style={{ maxWidth: 720 }}>
        <h3>Verificação em duas etapas</h3>
        <DuasEtapas ativa={ativa} />
      </section>
      <section className="card" style={{ maxWidth: 720 }}>
        <h3>Donos da plataforma</h3>
        <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>Tenha um dono reserva para não ficar sem acesso se perder a senha ou o celular. Todo dono entra com senha e código do celular.</p>
        <Donos donos={(donos ?? []) as { user_id: string; email: string; nome: string; duas_etapas: boolean; desde: string; sou_eu: boolean }[]} />
      </section>
    </>
  );
}
