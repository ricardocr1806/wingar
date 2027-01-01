import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hojeSP, mesEmAberto, nomeMes, pixCopiaECola, qrSvg, vencimento, type Mensalidade, type Pagamento, type Pix } from './mensalidade';

// Dados do aviso que aparece ao entrar no sistema. As regras do banco já limitam quem lê (Financeiro ou dono).
// "previa" (só o dono): mostra o aviso como se faltassem N dias, para ver como fica.
export async function avisoMensalidade(sb: SupabaseClient, empresa: string, previa: string | null) {
  const [{ data: m }, { data: pags }, { data: pix }] = await Promise.all([
    sb.from('mensalidades').select('ativa, valor, dia, inicio').eq('empresa_id', empresa).maybeSingle(),
    sb.from('mensalidade_pagamentos').select('competencia, informado_em, confirmado_em').eq('empresa_id', empresa),
    sb.from('plataforma_pix').select('chave, nome, cidade').maybeSingle(),
  ]);
  if (!m) return null;
  const M = { ...(m as Mensalidade), valor: Number(m.valor) };
  const hoje = hojeSP();
  let aberto = mesEmAberto(M, (pags ?? []) as Pagamento[], hoje);
  const n = previa != null && /^-?\d{1,2}$/.test(previa) ? Number(previa) : null;
  if (n != null && M.valor > 0) {
    const c = aberto?.competencia ?? hoje.slice(0, 7);
    aberto = { competencia: c, venc: vencimento(c, M.dia), dias: n };
  }
  if (!aberto) return null;
  const P = (pix ?? { chave: '', nome: '', cidade: '' }) as Pix;
  const copia = P.chave ? pixCopiaECola(P, M.valor, 'DH' + aberto.competencia.replace('-', '')) : '';
  return {
    ...aberto, mes: nomeMes(aberto.competencia), valor: M.valor, previa: n != null,
    pix: P.chave ? { chave: P.chave, nome: P.nome, copia, qr: qrSvg(copia) } : null,
  };
}
