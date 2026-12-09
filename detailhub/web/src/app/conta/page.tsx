import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/nav';
import { Marca } from '@/app/ui';
import { FormEmail, FormNome, FormSenha } from './Forms';
import { acertarPerfil } from '@/lib/conta';

export const metadata = { title: 'Configurações · DetailHub' };

// Configurações da própria conta: nome, senha e verificação em duas etapas. Vale para todas as empresas.
export default async function Conta({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const sp = await searchParams;
  const volta = destinoSeguro(sp.volta);
  const { sb, user } = await usuarioAtual();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(`/conta?volta=${encodeURIComponent(volta)}`)}`);
  const [{ data: fatores }, { data: dono }] = await Promise.all([sb.auth.mfa.listFactors(), sb.rpc('eh_dono_plataforma')]);
  const duas = (fatores?.totp ?? []).length > 0;
  const temSenha = (user.identities ?? []).some((i) => i.provider === 'email');
  if (user.email) await acertarPerfil(sb, user.id, user.email).catch(() => {});
  return (
    <main className="auth" style={{ maxWidth: 520 }}>
      <Marca href={volta} />
      <h1>Configurações</h1>
      <p className="muted">{user.email}</p>

      <section className="auth-card conta-sec">
        <h2>Seus dados</h2>
        <FormNome nome={String(user.user_metadata?.full_name ?? '')} />
      </section>

      <section className="auth-card conta-sec">
        <h2>E-mail de acesso</h2>
        <p className="muted" style={{ fontSize: 13.5 }}>Hoje você entra com <b>{user.email}</b>.{user.new_email ? <> Aguardando a confirmação de <b>{user.new_email}</b>: abra o link que enviamos.</> : null}</p>
        <FormEmail temSenha={temSenha} />
      </section>

      <section className="auth-card conta-sec">
        <h2>Senha</h2>
        {temSenha ? <FormSenha /> : (
          <p className="muted" style={{ fontSize: 13.5 }}>Você entra com o Google. <a href={`/nova-senha?next=${encodeURIComponent('/conta')}`}>Criar uma senha</a> para entrar também com e-mail.</p>
        )}
      </section>

      <section className="auth-card conta-sec">
        <h2>Verificação em duas etapas</h2>
        <p className="muted" style={{ fontSize: 13.5 }}>{duas ? 'Ativada: depois da senha, o login pede o código do aplicativo no celular.' : 'Desativada. Ative para pedir um código do celular depois da senha.'}</p>
        <a className="btn" href={dono ? '/plataforma/seguranca' : '/conta/seguranca'} style={{ alignSelf: 'flex-start' }}>{duas ? 'Gerenciar' : 'Ativar'}</a>
      </section>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
        <a className="btn" href={volta}>← Voltar ao sistema</a>
        <form action="/sair" method="post"><button className="link">Sair</button></form>
      </div>
    </main>
  );
}
