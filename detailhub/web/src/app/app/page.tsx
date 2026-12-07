import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/supabase/server';
import { Marca } from '@/app/ui';
import { inicioDaEmpresa } from '@/lib/nav';
import { temSistema } from '@/lib/pagina-empresa';

export const metadata = { title: 'Suas empresas · DetailHub' };

export default async function Empresas() {
  const { sb, user } = await usuarioAtual();
  if (!user) redirect('/entrar');
  const [{ data: dono }, { data: empresas }] = await Promise.all([
    sb.rpc('eh_dono_plataforma'),
    sb.from('empresas').select('id, nome, slug, ativa').order('nome'),
  ]);
  if (dono) redirect('/plataforma');
  { const { data: cadastrado } = await sb.rpc('sou_dono_cadastrado'); if (cadastrado) redirect('/conta/seguranca?dono=1'); }
  // Entrou só pelo link do e-mail e ainda não criou senha: cria agora, senão não consegue entrar da próxima vez
  const { data: temSenha } = await sb.rpc('tenho_senha');
  if (temSenha === false) redirect('/nova-senha?next=/app');
  let lista = (empresas ?? []).filter((e) => dono || e.ativa);
  // Conta criada por um link de cadastro: o convite fica guardado na conta. Se a confirmação do e-mail foi aberta
  // em outro aparelho e a conta ainda não está na empresa, entra agora, no primeiro acesso.
  let avisoConvite = '';
  const convite = String(user.user_metadata?.convite ?? '');
  if (!lista.length && convite) {
    const { data: empresaId, error } = await sb.rpc('aceitar_convite', { p_token: convite });
    await sb.auth.updateUser({ data: { convite: null } }).catch(() => null);
    if (!error && empresaId) {
      const { data: emp } = await sb.from('empresas').select('id, nome, slug, ativa').eq('id', empresaId).maybeSingle();
      if (emp) lista = [emp];
    } else if (error) avisoConvite = 'O link de cadastro que você usou não está mais valendo. Peça um novo para quem te enviou.';
  }
  if (!dono && lista.length === 1) redirect(inicioDaEmpresa(lista[0].slug, temSistema(lista[0].slug)));

  return (
    <main className="auth" style={{ maxWidth: 560 }}>
      <Marca href="/app" />
      <h1>Olá{user.user_metadata?.full_name ? `, ${String(user.user_metadata.full_name).split(' ')[0]}` : ''}</h1>
      {dono && (
        <Link href="/plataforma" className="card" style={{ textDecoration: 'none' }}>
          <h3>Painel do dono da plataforma</h3>
          <p className="muted">Criar empresas, liberar módulos e convidar administradores.</p>
        </Link>
      )}
      {lista.length ? (
        <div className="grade" style={{ gridTemplateColumns: '1fr' }}>
          {lista.map((e) => (
            <Link key={e.id} href={`/app/${e.slug}`} className="card" style={{ textDecoration: 'none', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <b>{e.nome}</b>{!e.ativa && <span className="chip bad">Desativada</span>}
            </Link>
          ))}
        </div>
      ) : !dono && (
        <div className="vazio">{avisoConvite && <p style={{ marginTop: 0 }}><b>{avisoConvite}</b></p>}Sua conta ({user.email}) ainda não foi adicionada a nenhuma empresa. Peça para o administrador da sua empresa te adicionar em <b>Adicionar colaborador</b>, com este mesmo e-mail. Você vai receber um link por e-mail para entrar.</div>
      )}
      <form action="/sair" method="post"><button className="link">Sair da conta</button></form>
    </main>
  );
}
