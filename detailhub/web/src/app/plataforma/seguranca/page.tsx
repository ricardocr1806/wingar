import { usuarioAtual } from '@/lib/supabase/server';
import { DuasEtapas } from './DuasEtapas';

export default async function Seguranca() {
  const { sb } = await usuarioAtual();
  const { data } = await sb.auth.mfa.listFactors();
  const ativa = (data?.totp ?? []).length > 0;
  return (
    <>
      <div className="topo"><div><span className="faint" style={{ fontSize: 13 }}>Painel administrativo</span><h1>Segurança da sua conta</h1>
        <p className="muted">Sua conta acessa todas as empresas. Com a verificação em duas etapas, só a senha não basta: é preciso também o código do seu celular.</p></div></div>
      <section className="card" style={{ maxWidth: 720 }}>
        <h3>Verificação em duas etapas</h3>
        <DuasEtapas ativa={ativa} />
      </section>
    </>
  );
}
