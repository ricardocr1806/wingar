import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { APRESENTACAO } from '@/generated/apresentacao';
import { paginaDaEmpresa, temModulo } from '@/lib/pagina-empresa';
import { avisoMensalidade } from '@/lib/mensalidade-aviso';

// Sistema da empresa (ex.: wingard.detailhub.com.br) para quem é da empresa ou para o dono.
// Mostra só as áreas que o cargo da pessoa libera; o administrador vê Adicionar colaborador.
export async function servirApresentacao(req: NextRequest, slug: string) {
  if (!slug || (!APRESENTACAO[slug] && !APRESENTACAO._padrao)) return new NextResponse('Não encontrado', { status: 404 });
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.redirect(new URL(`/entrar?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`, req.url));
  // Entrou só pelo link do e-mail e ainda não tem senha: cria a senha antes (senão não consegue entrar da próxima vez)
  const { data: temSenha } = await sb.rpc('tenho_senha');
  if (temSenha === false) return NextResponse.redirect(new URL(`/nova-senha?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`, req.url));
  const { data: emp } = await sb.from('empresas').select('id, nome').eq('slug', slug).eq('ativa', true).maybeSingle();
  if (!emp) return new NextResponse('Você não tem acesso a esta empresa.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });

  const [{ data: perms }, { data: dono }, { data: m }] = await Promise.all([
    sb.rpc('minhas_permissoes', { p_empresa: emp.id }),
    sb.rpc('eh_dono_plataforma'),
    sb.from('membros').select('cargos(nome)').eq('empresa_id', emp.id).eq('user_id', user.id).maybeSingle(),
  ]);
  const pode = new Set(((perms ?? []) as { modulo: string; acao: string }[]).map((p) => `${p.modulo}:${p.acao}`));
  const acesso = {
    // Estoque: quem vê o Operacional ou o Financeiro vê o estoque (mesma regra do banco).
    modulos: ['comercial', 'operacional', 'financeiro', 'estoque'].filter((k) => k === 'estoque' ? pode.has('operacional:ver') || pode.has('financeiro:ver') : pode.has(`${k}:ver`)),
    editar: ['comercial', 'operacional', 'financeiro', 'estoque'].filter((k) => k === 'estoque' ? pode.has('operacional:editar') || pode.has('financeiro:editar') : pode.has(`${k}:editar`)),
    admin: pode.has('equipe:editar'),
    nome: String(user.user_metadata?.full_name || user.email || ''),
    cargo: dono ? 'Administrador total' : String((m?.cargos as unknown as { nome?: string } | null)?.nome ?? ''),
    configurar: pode.has('equipe:editar') ? 'sim' : '',
    slug,
  };
  if (!acesso.modulos.length) return new NextResponse('Seu acesso ainda não tem nenhuma área liberada. Fale com o administrador da empresa.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  // Aviso da mensalidade da plataforma: só para quem vê o Financeiro (e só nas empresas em teste).
  if (acesso.modulos.includes('financeiro') && temModulo(slug, 'mensalidade')) {
    const previa = dono ? req.nextUrl.searchParams.get('previa_mensalidade') : null;
    const aviso = await avisoMensalidade(sb, emp.id, previa);
    if (aviso) Object.assign(acesso, { mensalidade: aviso });
  }
  const html = paginaDaEmpresa(slug, String(emp.nome ?? ''));
  const pagina = html.replace('<!--DH_ACESSO-->', `<script>window.DH_ACESSO=${JSON.stringify(acesso).replace(/</g, '\\u003c')}</script>`);
  return new NextResponse(pagina, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } });
}
