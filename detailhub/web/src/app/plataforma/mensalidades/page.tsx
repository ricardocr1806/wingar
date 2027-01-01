import { usuarioAtual } from '@/lib/supabase/server';
import { Aviso } from '@/app/ui';
import { hojeSP, nomeMes, pixCopiaECola, qrSvg, situacao, vencimento, type Mensalidade, type Pagamento } from '@/lib/mensalidade';
import { temModulo } from '@/lib/pagina-empresa';
import { marcarPagamento, salvarMensalidade, salvarPix } from './actions';

type Emp = { id: string; nome: string; slug: string; ativa: boolean };
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataHora = (s: string) => new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const anterior = (c: string) => { const a = +c.slice(0, 4), m = +c.slice(5, 7); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; };

export default async function Mensalidades({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { erro, ok } = await searchParams;
  const { sb } = await usuarioAtual();
  const [{ data: emps }, { data: ms }, { data: pags }, { data: pix }] = await Promise.all([
    sb.from('empresas').select('id, nome, slug, ativa').neq('slug', '_padrao').order('nome'),
    sb.from('mensalidades').select('empresa_id, ativa, valor, dia, inicio'),
    sb.from('mensalidade_pagamentos').select('empresa_id, competencia, informado_em, informado_nome, confirmado_em').order('competencia', { ascending: false }),
    sb.from('plataforma_pix').select('chave, nome, cidade').maybeSingle(),
  ]);
  const hoje = hojeSP(), mes = hoje.slice(0, 7);
  const E = (emps ?? []) as Emp[];
  const cfg = new Map((ms ?? []).map((m) => [m.empresa_id as string, { ...(m as unknown as Mensalidade), valor: Number(m.valor) }]));
  const P = (pags ?? []) as (Pagamento & { empresa_id: string })[];
  const pag = (e: string, c: string) => P.find((p) => p.empresa_id === e && p.competencia === c);
  const informados = P.filter((p) => p.informado_em && !p.confirmado_em);
  const ativas = E.filter((e) => cfg.get(e.id)?.ativa);
  const previsto = ativas.reduce((t, e) => t + (cfg.get(e.id)?.valor ?? 0), 0);
  const recebido = ativas.reduce((t, e) => t + (pag(e.id, mes)?.confirmado_em ? cfg.get(e.id)!.valor : 0), 0);
  const exemplo = pix?.chave ? pixCopiaECola(pix, 0) : '';

  return (
    <>
      <div className="topo"><div><span className="faint" style={{ fontSize: 13 }}>Painel administrativo</span><h1>Mensalidades</h1>
        <p className="muted">Quanto cada empresa paga, quem já avisou que pagou e quem está atrasado. O aviso aparece para o Financeiro da empresa 3 dias antes do vencimento.</p></div></div>
      <Aviso erro={erro} ok={ok} />

      <div className="kpis">
        <div className="kpi destaque"><span>Para confirmar</span><b>{informados.length}</b><small>{informados.length ? 'empresa(s) avisaram que pagaram' : 'nenhum aviso pendente'}</small></div>
        <div className="kpi"><span>Previsto em {nomeMes(mes)}</span><b>{brl(previsto)}</b><small>{ativas.length} empresa(s) com cobrança</small></div>
        <div className="kpi"><span>Recebido em {nomeMes(mes)}</span><b>{brl(recebido)}</b><small>confirmado por você</small></div>
      </div>

      {informados.length > 0 && (
        <section className="card" id="confirmar"><div className="card-h"><h3>Avisaram que pagaram</h3><span className="chip">{informados.length}</span></div>
          <p className="faint" style={{ fontSize: 13, margin: '0 0 10px' }}>Confira no extrato do banco e confirme. Se o dinheiro não entrou, marque "Não recebi": o aviso volta a aparecer para a empresa.</p>
          <div className="mx-wrap"><table className="lista"><thead><tr><th>Empresa</th><th>Mês</th><th>Valor</th><th>Avisou</th><th /></tr></thead><tbody>
            {informados.map((p) => { const e = E.find((x) => x.id === p.empresa_id); return (
              <tr key={p.empresa_id + p.competencia}><td><b>{e?.nome ?? '—'}</b></td><td>{nomeMes(p.competencia)}</td><td>{brl(cfg.get(p.empresa_id)?.valor ?? 0)}</td>
                <td>{dataHora(p.informado_em!)}{p.informado_nome ? <div className="faint" style={{ fontSize: 12 }}>por {p.informado_nome}</div> : null}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <form action={marcarPagamento} style={{ display: 'inline' }}><input type="hidden" name="empresa_id" value={p.empresa_id} /><input type="hidden" name="competencia" value={p.competencia} /><input type="hidden" name="acao" value="confirmar" /><button className="btn sm pri">Confirmar recebimento</button></form>{' '}
                  <form action={marcarPagamento} style={{ display: 'inline' }}><input type="hidden" name="empresa_id" value={p.empresa_id} /><input type="hidden" name="competencia" value={p.competencia} /><input type="hidden" name="acao" value="nao_recebi" /><button className="btn sm">Não recebi</button></form>
                </td></tr>); })}
          </tbody></table></div></section>
      )}

      <section className="card" id="empresas"><div className="card-h"><h3>Empresas</h3></div>
        <div className="mx-wrap"><table className="lista"><thead><tr><th>Empresa</th><th>Cobrança</th><th>{nomeMes(mes)}</th><th>{nomeMes(anterior(mes))}</th><th /></tr></thead><tbody>
          {E.map((e) => { const m = cfg.get(e.id) ?? { ativa: false, valor: 0, dia: 10, inicio: mes };
            const s = situacao(m, pag(e.id, mes), mes, hoje), pa = pag(e.id, anterior(mes));
            const sa = m.ativa && anterior(mes) >= m.inicio ? situacao(m, pa, anterior(mes), hoje) : null;
            const teste = temModulo(e.slug, 'mensalidade');
            return (
              <tr key={e.id}>
                <td><b>{e.nome}</b><div className="faint mono" style={{ fontSize: 12 }}>/{e.slug}</div>{!teste && <div className="faint" style={{ fontSize: 11.5 }}>aviso na tela ainda não liberado</div>}</td>
                <td><form action={salvarMensalidade} className="linha" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input type="hidden" name="empresa_id" value={e.id} />
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" name="ativa" value="1" defaultChecked={m.ativa} /> Cobrar</label>
                  <label style={{ fontSize: 12.5 }}>R$ <input name="valor" inputMode="decimal" defaultValue={m.valor ? m.valor.toFixed(2).replace('.', ',') : ''} placeholder="0,00" style={{ width: 96 }} /></label>
                  <label style={{ fontSize: 12.5 }}>dia <input name="dia" type="number" min={1} max={28} defaultValue={m.dia} style={{ width: 62 }} /></label>
                  <button className="btn sm">Salvar</button></form></td>
                <td><span className={`chip ${s.k}`}>{s.t}</span>{m.ativa && <div className="faint" style={{ fontSize: 12 }}>vence {vencimento(mes, m.dia).split('-').reverse().join('/')}</div>}
                  {(() => { const p = pag(e.id, mes); return p?.confirmado_em ? (
                    <form action={marcarPagamento}><input type="hidden" name="empresa_id" value={e.id} /><input type="hidden" name="competencia" value={mes} /><input type="hidden" name="acao" value="desfazer" /><button className="btn sm ghost" style={{ marginTop: 4 }}>Desfazer</button></form>
                  ) : m.ativa && !p?.informado_em ? (
                    <form action={marcarPagamento}><input type="hidden" name="empresa_id" value={e.id} /><input type="hidden" name="competencia" value={mes} /><input type="hidden" name="acao" value="confirmar" /><button className="btn sm ghost" style={{ marginTop: 4 }}>Marcar como recebido</button></form>
                  ) : null; })()}</td>
                <td>{sa ? <span className={`chip ${sa.k}`}>{sa.t}</span> : <span className="faint">—</span>}
                  {sa && !pa?.confirmado_em && !pa?.informado_em && <form action={marcarPagamento}><input type="hidden" name="empresa_id" value={e.id} /><input type="hidden" name="competencia" value={anterior(mes)} /><input type="hidden" name="acao" value="confirmar" /><button className="btn sm ghost" style={{ marginTop: 4 }}>Marcar como recebido</button></form>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{teste && m.ativa && m.valor > 0 && (
                  <span className="linha" style={{ gap: 6 }}>{[3, 0, -2].map((n) => (
                    <a key={n} className="btn sm" target="_blank" rel="noopener" href={`/apresentacao?empresa=${e.slug}&previa_mensalidade=${n}`}>{n > 0 ? `Prévia: faltam ${n}` : n === 0 ? 'Prévia: hoje' : 'Prévia: vencida'}</a>))}</span>)}</td>
              </tr>); })}
        </tbody></table></div></section>

      <section className="card" id="pix"><div className="card-h"><h3>Sua chave Pix</h3></div>
        <p className="faint" style={{ fontSize: 13, margin: '0 0 12px' }}>Com a chave, o sistema monta o QR Code de cada empresa já com o valor da mensalidade. Telefone com +55 e DDD (ex.: +5511999999999); CPF ou CNPJ só números.</p>
        <div className="linha" style={{ alignItems: 'flex-start', gap: 24, flexWrap: 'wrap' }}>
          <form action={salvarPix} style={{ display: 'grid', gap: 10, minWidth: 280, flex: '1 1 320px' }}>
            <label>Chave Pix<input name="chave" defaultValue={pix?.chave ?? ''} placeholder="e-mail, telefone, CPF/CNPJ ou chave aleatória" maxLength={77} /></label>
            <label>Nome de quem recebe<input name="nome" defaultValue={pix?.nome ?? ''} placeholder="como aparece no banco" maxLength={60} /></label>
            <label>Cidade<input name="cidade" defaultValue={pix?.cidade ?? ''} placeholder="ex.: São Paulo" maxLength={40} /></label>
            <button className="btn pri" style={{ justifySelf: 'start' }}>Salvar chave Pix</button>
          </form>
          {exemplo ? <div style={{ textAlign: 'center' }}><div style={{ width: 170, height: 170, background: '#fff', padding: 6, borderRadius: 10, border: '1px solid var(--line)' }} dangerouslySetInnerHTML={{ __html: qrSvg(exemplo) }} />
            <span className="faint" style={{ fontSize: 12 }}>Teste: leia no app do banco<br />(sem valor; no aviso vai com valor)</span></div> : <div className="vazio" style={{ flex: '0 1 220px' }}>Cadastre a chave para ver o QR Code.</div>}
        </div></section>
    </>
  );
}
