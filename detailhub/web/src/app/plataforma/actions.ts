'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { mensagemErro } from '@/lib/erros';
import { COM_SUBDOMINIO } from '@/lib/nav';
import { APRESENTACAO } from '@/generated/apresentacao';

const txt = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const slugDe = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export async function criarEmpresa(f: FormData) {
  const nome = txt(f, 'nome');
  const slug = slugDe(txt(f, 'slug') || nome);
  if (nome.length < 2 || !slug) redirect(`/plataforma?erro=${encodeURIComponent('Informe o nome da empresa.')}`);
  const sb = await supabaseServer();
  const { data: id, error } = await sb.rpc('criar_empresa', { p_nome: nome, p_slug: slug });
  if (error) redirect(`/plataforma?erro=${encodeURIComponent(error.code === '23505' ? `O endereço "${slug}" já está em uso. Escolha outro.` : mensagemErro(error))}`);
  revalidatePath('/plataforma');
  redirect(`/plataforma/empresas/${id}?ok=${encodeURIComponent(`Empresa ${nome} criada. Agora adicione o administrador e a equipe.`)}`);
}

export async function alternarAtiva(f: FormData) {
  const id = txt(f, 'empresa_id');
  const sb = await supabaseServer();
  const { error } = await sb.from('empresas').update({ ativa: txt(f, 'ativa') === '1' }).eq('id', id);
  revalidatePath('/plataforma', 'layout');
  redirect(`/plataforma/empresas/${id}?${error ? 'erro=' + encodeURIComponent(mensagemErro(error)) : 'ok=' + encodeURIComponent(txt(f, 'ativa') === '1' ? 'Empresa reativada.' : 'Empresa desativada: a equipe dela perdeu o acesso.')}`);
}

export async function alternarTeto(f: FormData) {
  const id = txt(f, 'empresa_id');
  const sb = await supabaseServer();
  const base = { empresa_id: id, modulo: txt(f, 'modulo'), acao: txt(f, 'acao') };
  const { error } = txt(f, 'ligar') === '1' ? await sb.from('empresa_teto').insert(base) : await sb.from('empresa_teto').delete().match(base);
  revalidatePath(`/plataforma/empresas/${id}`);
  redirect(`/plataforma/empresas/${id}${error ? '?erro=' + encodeURIComponent(mensagemErro(error)) : ''}#modulos`);
}

export async function salvarLimite(f: FormData) {
  const id = txt(f, 'empresa_id');
  const n = Math.max(1, Math.min(500, Number(txt(f, 'limite')) || 5));
  const sb = await supabaseServer();
  const { error } = await sb.from('empresas').update({ limite_usuarios: n }).eq('id', id);
  revalidatePath(`/plataforma/empresas/${id}`);
  redirect(`/plataforma/empresas/${id}?${error ? 'erro=' + encodeURIComponent(mensagemErro(error)) : 'ok=' + encodeURIComponent(`Limite do plano: ${n} pessoas.`)}`);
}

export type EstadoEmpresa = { erro?: string; ok?: string };

// Empresas com sistema próprio ligado ao endereço (ex.: wingard.detailhub.com.br): o endereço não muda e não se exclui.
const protegida = (slug: string) => COM_SUBDOMINIO.has(slug) || (slug !== '_padrao' && !!APRESENTACAO[slug]);

export async function editarEmpresa(_: EstadoEmpresa, f: FormData): Promise<EstadoEmpresa> {
  const id = txt(f, 'empresa_id'), nome = txt(f, 'nome').replace(/\s+/g, ' ').slice(0, 120);
  const atual = txt(f, 'slug_atual'), slug = slugDe(txt(f, 'slug') || atual);
  if (nome.length < 2) return { erro: 'Informe o nome da empresa.' };
  if (!slug) return { erro: 'Informe o endereço da empresa.' };
  if (slug !== atual && protegida(atual)) return { erro: `O endereço da ${nome} não pode mudar: o sistema dela está ligado a /${atual}.` };
  const sb = await supabaseServer();
  const { data, error } = await sb.from('empresas').update({ nome, slug }).eq('id', id).select('id');
  if (error) return { erro: error.code === '23505' ? `O endereço "${slug}" já está em uso. Escolha outro.` : mensagemErro(error) };
  if (!data?.length) return { erro: 'Não foi possível salvar. Confira se você entrou com o código de duas etapas.' };
  revalidatePath('/plataforma', 'layout');
  return { ok: slug !== atual ? `Salvo. O novo endereço é /${slug}.` : 'Salvo.' };
}

// Excluir só empresa sem nada salvo (vendas, clientes, contas). Com dados, o caminho é desativar: nada se perde.
export async function excluirEmpresa(_: EstadoEmpresa, f: FormData): Promise<EstadoEmpresa> {
  const id = txt(f, 'empresa_id'), slug = txt(f, 'slug');
  const sb = await supabaseServer();
  const { data: emp } = await sb.from('empresas').select('id, nome, slug').eq('id', id).maybeSingle();
  if (!emp) return { erro: 'Empresa não encontrada.' };
  if (protegida(emp.slug) || protegida(slug)) return { erro: `A ${emp.nome} tem sistema próprio e dados em uso: ela não pode ser excluída. Se precisar, desative em Gerenciar.` };
  if (txt(f, 'confirmar').toLocaleLowerCase('pt-BR') !== String(emp.nome).trim().toLocaleLowerCase('pt-BR')) return { erro: `Para confirmar, digite o nome da empresa exatamente: ${emp.nome}` };
  const [reg, contas] = await Promise.all([
    sb.from('registros').select('id', { count: 'exact', head: true }).eq('empresa_id', id),
    sb.from('contas_pagar').select('id', { count: 'exact', head: true }).eq('empresa_id', id),
  ]);
  if (reg.error || contas.error || reg.count == null || contas.count == null) return { erro: 'Não foi possível conferir os dados da empresa. Nada foi excluído.' };
  const total = reg.count + contas.count;
  if (total > 0) return { erro: `A ${emp.nome} já tem ${total} lançamento${total === 1 ? '' : 's'} salvo${total === 1 ? '' : 's'} (vendas, clientes ou contas). Para não perder esses dados, ela não pode ser excluída. Use "Desativar" em Gerenciar: a equipe perde o acesso e os dados ficam guardados.` };
  const { data, error } = await sb.from('empresas').delete().eq('id', id).select('id');
  if (error) return { erro: mensagemErro(error) };
  if (!data?.length) return { erro: 'Não foi possível excluir. Confira se você entrou com o código de duas etapas.' };
  revalidatePath('/plataforma', 'layout');
  return { ok: `${emp.nome} foi excluída.` };
}
