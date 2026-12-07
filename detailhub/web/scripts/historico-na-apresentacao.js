// Ficha da venda: quadro "Histórico de alterações" (quem mudou, quando e o que mudou), lido do banco.
(function () {
  const A = window.DH_ACESSO;
  if (!A || !A.slug) return;
  const NOMES = {
    status: 'Status', etapa: 'Tarefa atual', consultor: 'Consultor', origem: 'Origem do cliente', servicos: 'Serviços', desconto: 'Desconto',
    data: 'Data da venda', inicio: 'Início', cliente: 'Cliente', veiculoIdx: 'Veículo', veiculoObj: 'Veículo', motivo: 'Motivo da perda', obs: 'Observações',
    resumo: 'Resumo', anexos: 'Anexos', os: 'Nº da OS', linha: 'Unidade', funil: 'Funil',
    'pag.entrada': 'Entrada', 'pag.formaEntrada': 'Forma da entrada', 'pag.parcEntrada': 'Parcelas da entrada', 'pag.dataEntrada': 'Data da entrada',
    'pag.entradaPaga': 'Entrada paga', 'pag.parcelas': 'Parcelas do saldo', 'pag.formaSaldo': 'Forma do saldo', 'pag.quando': 'Pagamento do saldo', 'pag.prazo': 'Prazo do boleto',
    'ag.entrada': 'Entrada do carro', 'ag.saida': 'Entrega do carro',
    'op.etapa': 'Etapa no pátio', 'op.tempos': 'Relógio', 'op.chkIn': 'Checklist de entrada', 'op.chkOut': 'Checklist de saída', 'op.exec': 'Aplicadores',
    'op.tecnico': 'Responsável técnico', 'op.hist': 'Movimentação no pátio', 'op.impresso': 'Impressão da OS',
    'fin.liberado': 'Liberação do Financeiro', 'fin.titulos': 'Recebimentos', 'fin.conf': 'Conferência do Financeiro', 'fin.nota': 'Nota fiscal',
  };
  const DINHEIRO = /^(desconto|pag\.entrada)$/;
  const nomeCampo = (k) => NOMES[k] || (k.startsWith('home.') ? 'Home · ' + k.slice(5) : k.startsWith('bob.') ? 'Bobina · ' + k.slice(4) : k);
  function valor(k, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (v === '(alterado)') return 'alterado';
    if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
    if (k === 'op.etapa') return patioNome(v);
    if (DINHEIRO.test(k) && typeof v === 'number') return fmt(v);
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return fdate(v);
    if (Array.isArray(v)) return v.length + (v.length === 1 ? ' item' : ' itens');
    if (typeof v === 'object') return 'alterado';
    return String(v);
  }
  const quando = (s) => new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  function linha(h) {
    if (h.acao === 'criou') return `<li><span class="mono faint">${quando(h.inicio)}</span><b>${esc(h.quem_nome || 'Alguém')}</b> criou o registro</li>`;
    if (h.acao === 'excluiu') return `<li><span class="mono faint">${quando(h.fim)}</span><b>${esc(h.quem_nome || 'Alguém')}</b> excluiu o registro</li>`;
    const itens = Object.entries(h.alteracoes || {}).filter(([k]) => k !== 'op.hist').map(([k, d]) => {
      const de = valor(k, d.de), para = valor(k, d.para);
      return `<span class="hist-c"><span class="faint">${esc(nomeCampo(k))}:</span> ${de === para || para === 'alterado' ? esc(para) : `${esc(de)} → <b>${esc(para)}</b>`}</span>`;
    });
    if (!itens.length) return '';
    return `<li><span class="mono faint">${quando(h.fim)}</span><b>${esc(h.quem_nome || 'Alguém')}</b> alterou<div class="hist-cs">${itens.join('')}</div></li>`;
  }
  const estilo = document.createElement('style');
  estilo.textContent = `.dh-hist ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
    .dh-hist li{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:13.5px;padding-bottom:12px;border-bottom:1px solid var(--line)}
    .dh-hist li:last-child{border-bottom:0;padding-bottom:0}
    .dh-hist li>.mono{font-size:12px;min-width:118px}
    .dh-hist .hist-cs{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 14px;padding-left:128px;font-size:13px}
    @media (max-width:640px){ .dh-hist .hist-cs{padding-left:0} }`;
  document.head.appendChild(estilo);

  const cache = new Map();
  async function carregar(id, alvo) {
    alvo.innerHTML = '<p class="faint" style="margin:0">Carregando…</p>';
    try {
      const r = await fetch(`/api/empresas/${A.slug}/historico?colecao=atendimentos&id=${encodeURIComponent(id)}`, { credentials: 'same-origin', cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'erro');
      cache.set(id, j.historico);
      mostrar(id, alvo);
    } catch { alvo.innerHTML = '<p class="faint" style="margin:0">Não foi possível carregar o histórico agora.</p>'; }
  }
  function mostrar(id, alvo) {
    const L = (cache.get(id) || []).map(linha).filter(Boolean);
    alvo.innerHTML = L.length ? `<ol>${L.join('')}</ol>` : '<p class="faint" style="margin:0">Nenhuma alteração registrada ainda. As mudanças feitas a partir de agora aparecem aqui.</p>';
  }
  function colocar() {
    if (S.view !== 'ficha') return;
    const r = cur(), view = document.querySelector('#main .view');
    if (!r || !view || view.querySelector('.dh-hist')) return;
    view.insertAdjacentHTML('beforeend', `<section class="card dh-hist"><div class="card-h"><h3>Histórico de alterações</h3><button class="btn sm ghost" type="button" data-dhhist="1">Atualizar</button></div><div class="dh-hist-c"></div></section>`);
    const alvo = view.querySelector('.dh-hist-c');
    if (cache.has(r.id)) mostrar(r.id, alvo); else carregar(r.id, alvo);
  }
  new MutationObserver(colocar).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
  document.addEventListener('click', (e) => {
    if (!(e.target.closest && e.target.closest('[data-dhhist]'))) return;
    const r = cur(), alvo = document.querySelector('.dh-hist-c'); if (r && alvo) carregar(r.id, alvo);
  });
})();
