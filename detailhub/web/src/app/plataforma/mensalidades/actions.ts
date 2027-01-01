'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { mensagemErro } from '@/lib/erros';
import { hojeSP } from '@/lib/mensalidade';

const txt = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const volta = (e?: { message: string } | null, ok?: string) => {
  revalidatePath('/plataforma', 'layout');
  redirect(`/plataforma/mensalidades?${e ? 'erro=' + encodeURIComponent(mensagemErro(e)) : 'ok=' + encodeURIComponent(ok || 'Salvo.')}`);
};

export async function salvarPix(f: FormData) {
  const sb = await supabaseServer();
  const { error } = await sb.from('plataforma_pix').upsert({ id: 1, chave: txt(f, 'chave').slice(0, 77), nome: txt(f, 'nome').slice(0, 60), cidade: txt(f, 'cidade').slice(0, 40), atualizado_em: new Date().toISOString() });
  volta(error, 'Chave Pix salva.');
}

export async function salvarMensalidade(f: FormData) {
  const valor = Math.max(0, Math.round(Number(txt(f, 'valor').replace(/\./g, '').replace(',', '.')) * 100) / 100 || 0);
  const dia = Math.max(1, Math.min(28, Number(txt(f, 'dia')) || 10));
  const sb = await supabaseServer();
  const empresa_id = txt(f, 'empresa_id');
  const { data: atual } = await sb.from('mensalidades').select('inicio').eq('empresa_id', empresa_id).maybeSingle();
  const { error } = await sb.from('mensalidades').upsert({ empresa_id, ativa: txt(f, 'ativa') === '1', valor, dia, inicio: atual?.inicio ?? hojeSP().slice(0, 7), atualizado_em: new Date().toISOString() });
  volta(error, 'Mensalidade salva.');
}

// Confirma (ou desfaz) o recebimento de um mês. Nunca apaga o registro: só marca ou desmarca as datas.
export async function marcarPagamento(f: FormData) {
  const empresa_id = txt(f, 'empresa_id'), competencia = txt(f, 'competencia'), acao = txt(f, 'acao');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) volta({ message: 'Mês inválido.' });
  const sb = await supabaseServer();
  const { data: m } = await sb.from('mensalidades').select('valor').eq('empresa_id', empresa_id).maybeSingle();
  const agora = new Date().toISOString();
  const campos = acao === 'confirmar' ? { confirmado_em: agora } : acao === 'nao_recebi' ? { informado_em: null, informado_por: null, informado_nome: null, confirmado_em: null } : { confirmado_em: null };
  const { error } = await sb.from('mensalidade_pagamentos').upsert({ empresa_id, competencia, valor: Number(m?.valor ?? 0), ...campos });
  volta(error, acao === 'confirmar' ? 'Recebimento confirmado.' : acao === 'nao_recebi' ? 'Marcado como não recebido: o aviso volta a aparecer para a empresa.' : 'Confirmação desfeita.');
}
