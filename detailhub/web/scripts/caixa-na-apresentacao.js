// Financeiro → "Caixa da empresa" e "Custos do dia a dia".
// Caixa: contas/bancos com saldo, entradas, saídas e transferências. Cada saída diz para que foi; as que têm
// centro de custo entram na DRE. Custos do dia a dia: as compras pequenas, com pizza por categoria, gráfico e
// projeção; entram na DRE na linha "Custos do dia a dia". Os dados ficam em DHX.caixa e DHX.variaveis.
(function () {
  if (!DEPTS.financeiro) return;
  const A = window.DH_ACESSO;
  const pode = () => !A || dhPode('financeiro');
  const G = window.dhG;

  const menu = DEPTS.financeiro.menu, iPagar = menu.findIndex((m) => m[0] === 'pagar');
  menu.splice(iPagar >= 0 ? iPagar + 1 : menu.length, 0, ['caixa', 'Caixa da empresa', 'wallet'], ['variaveis', 'Custos do dia a dia', 'coins']);

  const TIPOS_CONTA = ['Conta corrente', 'Conta PJ', 'Poupança', 'Caixa físico (dinheiro)', 'Aplicação / investimento', 'Maquininha / conta de pagamento'];
  const BANCOS = ['Itaú', 'Bradesco', 'Banco do Brasil', 'Caixa Econômica', 'Santander', 'Nubank', 'Inter', 'C6 Bank', 'Sicoob', 'Sicredi', 'BTG Pactual', 'Mercado Pago', 'PagBank', 'Stone', 'Cora', 'Dinheiro em espécie'];
  const ENTRADAS = ['Venda recebida', 'Aporte dos sócios', 'Empréstimo / financiamento', 'Rendimento de aplicação', 'Devolução / estorno', 'Outras entradas'];
  const FORA_DRE = ['Conta já lançada em Contas a pagar', 'Pagamento de empréstimo (parte principal)'];
  const CAT_VAR = ['Alimentação e copa', 'Limpeza e higiene', 'Combustível e transporte', 'Produtos e insumos', 'Ferramentas e manutenção', 'Escritório e papelaria', 'Estacionamento e pedágio', 'Outros'];
  const FORMAS = ['PIX', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Boleto'];
  const LINHA_VAR = 'Custos do dia a dia';
  const centrosDRE = () => [...new Set([...CATS_PAGAR, ...PAGAR.map((p) => p.cat).filter(Boolean)])].filter((c) => c !== LINHA_VAR);

  const contas = () => dhxLista('caixa', (d) => d.tipo === 'conta').sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
  const movs = () => dhxLista('caixa', (d) => d.tipo === 'mov');
  const vars = () => dhxLista('variaveis');
  const nomeConta = (id) => { const c = (DHX.caixa[id] || {}); return c.nome ? c.nome + (c.banco ? ' · ' + c.banco : '') : '—'; };
  const curto = (id) => (DHX.caixa[id] || {}).nome || '—';
  const entraNaDRE = (m) => m.sentido === 'saida' && m.categoria && !FORA_DRE.includes(m.categoria);

  // ---------- o que vai para a DRE (mesmo formato das contas a pagar) ----------
  window.dhGastosExtra = () => [
    ...movs().filter(entraNaDRE).map((m) => ({ id: m.id, venc: m.data, valor: +m.valor || 0, cat: m.categoria, desc: m.descricao || 'Saída do caixa', forn: 'Caixa · ' + nomeConta(m.conta), pago: true, pagoEm: m.data, origem: 'Caixa da empresa' })),
    ...vars().map((v) => ({ id: v.id, venc: v.data, valor: +v.valor || 0, cat: LINHA_VAR, desc: v.descricao || v.categoria, forn: v.categoria || '—', pago: true, pagoEm: v.data, origem: 'Custos do dia a dia' })),
  ];

  function saldo(c) {
    const ini = c.dataInicial || '0000';
    let s = +c.saldoInicial || 0;
    for (const m of movs()) {
      if (m.data < ini) continue;
      const v = +m.valor || 0;
      if (m.sentido === 'entrada' && m.conta === c.id) s += v;
      if (m.sentido === 'saida' && m.conta === c.id) s -= v;
      if (m.sentido === 'transf') { if (m.conta === c.id) s -= v; if (m.contaDestino === c.id) s += v; }
    }
    for (const v of vars()) if (v.conta === c.id && v.data >= ini) s -= +v.valor || 0;
    return Math.round(s * 100) / 100;
  }

  // ======================= CAIXA DA EMPRESA =======================
  VIEWS.caixa = () => {
    const per = S.f.periodo, C = contas(), fc = S.f.cxConta || 'todas';
    const M = movs().filter((m) => noPeriodo(m.data, per) && (fc === 'todas' || m.conta === fc || m.contaDestino === fc)).sort((a, b) => b.data.localeCompare(a.data) || String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')));
    const Vc = vars().filter((v) => v.conta && noPeriodo(v.data, per) && (fc === 'todas' || v.conta === fc));
    const total = C.reduce((t, c) => t + saldo(c), 0);
    const ent = M.filter((m) => m.sentido === 'entrada').reduce((t, m) => t + (+m.valor || 0), 0);
    const sai = M.filter((m) => m.sentido === 'saida').reduce((t, m) => t + (+m.valor || 0), 0) + Vc.reduce((t, v) => t + (+v.valor || 0), 0);
    const dre = M.filter(entraNaDRE).reduce((t, m) => t + (+m.valor || 0), 0) + Vc.reduce((t, v) => t + (+v.valor || 0), 0);
    const btns = pode() ? `<button class="btn" data-a="cxConta">${ico('plus')}Nova conta ou banco</button><button class="btn pri" data-a="cxMov" ${C.length ? '' : 'disabled title="Cadastre uma conta primeiro"'}>${ico('wallet')}Registrar movimentação</button>` : '';
    const cards = C.length ? `<div class="dhx-contas">${C.map((c) => { const s = saldo(c); return `<div class="dhx-conta">
        <div class="t"><div><b>${esc(c.nome)}</b><div class="m">${esc([c.banco, c.categoria].filter(Boolean).join(' · '))}</div></div>${pode() ? `<button class="icon-act" data-a="cxConta" data-id="${c.id}" title="Editar conta" aria-label="Editar ${esc(c.nome)}">${ico('edit')}</button>` : ''}</div>
        <span class="s" style="color:${s < 0 ? 'var(--bad)' : 'inherit'}">${fmt(s)}</span>
        <span class="m">Saldo inicial ${fmt(+c.saldoInicial || 0)} em ${fdate(c.dataInicial)}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button class="btn sm ghost" data-a="cxFiltra" data-id="${c.id}" aria-pressed="${fc === c.id}">${fc === c.id ? 'Mostrando esta conta' : 'Ver movimentações'}</button></div></div>`; }).join('')}</div>`
      : `<div class="empty">Nenhuma conta cadastrada ainda. ${pode() ? 'Cadastre cada lugar onde a empresa guarda dinheiro (ex.: “Conta PJ” no Itaú, “Caixa da loja” em dinheiro) com o saldo de hoje.' : ''}</div>`;
    const filtroConta = `<select data-dhcx="1" aria-label="Conta" style="width:auto;max-width:260px"><option value="todas">Todas as contas</option>${C.map((c) => `<option value="${c.id}" ${fc === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>`;
    const linhas = [
      ...M.map((m) => ({ data: m.data, id: m.id, tipo: 'mov', m })),
      ...Vc.map((v) => ({ data: v.data, id: v.id, tipo: 'var', v })),
    ].sort((a, b) => b.data.localeCompare(a.data));
    const tabela = linhas.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Data</th><th>Conta</th><th>Descrição</th><th>Para quê</th><th>DRE</th><th class="num">Valor</th><th></th></tr></thead><tbody>
      ${linhas.map((l) => { if (l.tipo === 'var') { const v = l.v; return `<tr><td class="mono">${fdate(v.data)}</td><td>${esc(curto(v.conta))}</td><td>${esc(v.descricao || '—')}</td><td><span class="tag">Dia a dia · ${esc(v.categoria || '')}</span></td><td>${chip('ok', 'Entra')}</td><td class="num val-menos" style="white-space:nowrap">− ${fmt(v.valor)}</td><td><button class="btn sm ghost" data-a="nav" data-v="variaveis">Ver</button></td></tr>`; }
        const m = l.m, sinal = m.sentido === 'entrada' ? '+' : m.sentido === 'saida' ? '−' : '⇄';
        const contaTxt = m.sentido === 'transf' ? `${esc(curto(m.conta))} → ${esc(curto(m.contaDestino))}` : esc(curto(m.conta));
        return `<tr><td class="mono">${fdate(m.data)}</td><td>${contaTxt}</td><td>${esc(m.descricao || '—')}</td><td><span class="tag">${esc(m.sentido === 'transf' ? 'Transferência' : m.categoria || '—')}</span></td>
          <td>${entraNaDRE(m) ? chip('ok', 'Entra') : '<span class="faint">Não</span>'}</td>
          <td class="num ${m.sentido === 'entrada' ? 'val-mais' : m.sentido === 'saida' ? 'val-menos' : ''}" style="white-space:nowrap">${sinal} ${fmt(m.valor)}</td>
          <td style="white-space:nowrap">${pode() ? `<button class="icon-act" data-a="cxMov" data-id="${m.id}" title="Editar" aria-label="Editar movimentação">${ico('edit')}</button><button class="icon-act del" data-a="cxApagar" data-id="${m.id}" title="Excluir" aria-label="Excluir movimentação">${ico('trash')}</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<div class="empty">Nenhuma movimentação neste período.</div>';
    const porCat = new Map();
    for (const m of M.filter((x) => x.sentido === 'saida')) porCat.set(m.categoria || 'Sem motivo', (porCat.get(m.categoria || 'Sem motivo') || 0) + (+m.valor || 0));
    if (Vc.length) porCat.set(LINHA_VAR, (porCat.get(LINHA_VAR) || 0) + Vc.reduce((t, v) => t + (+v.valor || 0), 0));
    const ordem = [...centrosDRE(), LINHA_VAR, ...FORA_DRE, 'Sem motivo'];
    const fatias = [...porCat].sort((a, b) => ordem.indexOf(a[0]) - ordem.indexOf(b[0])).map(([nome, valor]) => ({ nome, valor }));
    return head('Caixa da empresa', 'Quanto a empresa tem em cada conta e banco. Toda saída diz para que foi: as que têm centro de custo entram sozinhas na DRE.', btns) + `
    <div class="filters">${G.seletorPeriodo()}${filtroConta}</div>
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('wallet')}</i>Saldo total hoje</span><span class="v">${fmt(total)}</span><span class="d">${C.length} conta${C.length === 1 ? '' : 's'}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('down')}</i>Entradas</span><span class="v val-mais" style="color:var(--ok)">${fmt(ent)}</span><span class="d">${esc(nomePeriodo(per))}</span></div>
      <div class="kpi lost"><span class="k"><i class="ki">${ico('up')}</i>Saídas</span><span class="v">${fmt(sai)}</span><span class="d">${esc(nomePeriodo(per))}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('doc')}</i>Foi para a DRE</span><span class="v">${fmt(dre)}</span><span class="d">saídas com centro de custo e gastos do dia a dia</span></div>
    </div>
    <div class="grid g-side">
      <section class="card dhx"><div class="card-h"><h3>Contas e bancos</h3></div>${cards}</section>
      <section class="card dhx"><div class="card-h"><div><h3>Para onde foi o dinheiro</h3><span class="faint" style="font-size:12.5px">Saídas do período por motivo</span></div></div>${G.rosca(fatias, { titulo: 'Saídas', vazio: 'Nenhuma saída neste período.' })}</section>
    </div>
    <section class="card dhx"><div class="card-h"><div><h3>Movimentações</h3><span class="faint" style="font-size:12.5px">${esc(nomePeriodo(per))}${fc !== 'todas' ? ' · ' + esc(nomeConta(fc)) : ''}</span></div></div>${tabela}</section>`;
  };

  // ---------- conta / banco ----------
  ACT.cxConta = (a) => {
    const c = a && a.dataset.id ? { ...DHX.caixa[a.dataset.id], id: a.dataset.id } : { nome: '', banco: '', categoria: 'Conta PJ', saldoInicial: 0, dataInicial: HOJE };
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('wallet')}</span><div><span class="muted">${c.id ? 'Editar conta' : 'Nova conta ou banco'}</span><h2>${c.id ? esc(c.nome) : 'Onde a empresa guarda dinheiro'}</h2></div></div>
      <div class="fields">
        <div class="field"><label for="cx-n">Nome</label><input id="cx-n" value="${esc(c.nome)}" placeholder="Ex.: Conta PJ, Caixa da loja"></div>
        <div class="field"><label for="cx-b">Banco</label><input id="cx-b" list="cx-bl" value="${esc(c.banco || '')}" placeholder="Ex.: Itaú"><datalist id="cx-bl">${BANCOS.map((b) => `<option value="${esc(b)}">`).join('')}</datalist></div>
        <div class="field"><label for="cx-t">Tipo</label><select id="cx-t">${[...new Set([...TIPOS_CONTA, c.categoria].filter(Boolean))].map((t) => `<option ${t === c.categoria ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
        <div class="field"><label for="dh-r-saldo">Saldo nessa data (R$)</label><input id="dh-r-saldo" class="num" inputmode="decimal" value="${G.valorCampo(c.saldoInicial)}" placeholder="0,00"></div>
        <div class="field"><label for="cx-d">Data do saldo</label><input id="cx-d" type="date" value="${c.dataInicial || HOJE}"></div>
      </div>
      <p class="muted" style="margin:0;font-size:13px">O saldo de hoje é esse valor mais as entradas e menos as saídas registradas a partir dessa data.</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="cxContaSalvar" data-id="${c.id || ''}">Salvar</button></div>`);
    setTimeout(() => { const e = $('#cx-n'); if (e) e.focus(); }, 30);
  };
  ACT.cxContaSalvar = (a) => {
    const nome = $('#cx-n').value.trim();
    if (!nome) return toast('Dê um nome para a conta.', 'bad');
    const id = a.dataset.id || dhNovoId('K'), velho = DHX.caixa[id] || {};
    dhxSalvar('caixa', id, { ...velho, tipo: 'conta', nome, banco: $('#cx-b').value.trim(), categoria: $('#cx-t').value, saldoInicial: dhNum($('#dh-r-saldo').value), dataInicial: $('#cx-d').value || HOJE, criadoEm: velho.criadoEm || new Date().toISOString() });
    fecharDlg(); render(); toast(a.dataset.id ? 'Conta atualizada.' : 'Conta cadastrada.');
  };
  ACT.cxFiltra = (a) => { S.f.cxConta = S.f.cxConta === a.dataset.id ? 'todas' : a.dataset.id; render(); };
  document.addEventListener('change', (e) => { if (e.target.dataset && e.target.dataset.dhcx) { S.f.cxConta = e.target.value; render(); } });

  // ---------- movimentação ----------
  const opcoesCat = (sentido, sel) => sentido === 'entrada'
    ? `<optgroup label="Não entra na DRE (a receita vem das vendas)">${ENTRADAS.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`
    : `<optgroup label="Entra na DRE · centro de custo">${centrosDRE().map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup><optgroup label="Não entra na DRE">${FORA_DRE.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`;
  function camposMov(m) {
    const C = contas(), opc = (sel) => C.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}${c.banco ? ' · ' + esc(c.banco) : ''}</option>`).join('');
    return `<div class="field" style="grid-column:1/-1"><span class="flabel">Tipo</span>${G.seg(m.sentido, [['saida', 'Saída (tirei dinheiro)'], ['entrada', 'Entrada'], ['transf', 'Transferência entre contas']], 'cxSentido')}</div>
      <div class="field"><label for="cx-c">${m.sentido === 'transf' ? 'Sai da conta' : 'Conta'}</label><select id="cx-c">${opc(m.conta)}</select></div>
      ${m.sentido === 'transf' ? `<div class="field"><label for="cx-cd">Vai para a conta</label><select id="cx-cd">${opc(m.contaDestino || (C.find((c) => c.id !== m.conta) || {}).id)}</select></div>`
        : `<div class="field"><label for="cx-k">${m.sentido === 'saida' ? 'Foi para quê' : 'De onde veio'}</label><select id="cx-k">${opcoesCat(m.sentido, m.categoria)}</select></div>`}
      <div class="field"><label for="dh-r-valor">Valor (R$)</label><input id="dh-r-valor" class="num" inputmode="decimal" value="${G.valorCampo(m.valor)}" placeholder="0,00"></div>
      <div class="field"><label for="cx-dt">Data</label><input id="cx-dt" type="date" value="${m.data || HOJE}"></div>
      <div class="field" style="grid-column:1/-1"><label for="cx-ds">Descrição</label><input id="cx-ds" value="${esc(m.descricao || '')}" placeholder="${m.sentido === 'saida' ? 'Ex.: Entrada de um rolo de PPF' : m.sentido === 'entrada' ? 'Ex.: Aporte do sócio' : 'Ex.: Reforço do caixa da loja'}"></div>
      ${m.sentido === 'saida' && !m.id ? `<label style="grid-column:1/-1;display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="cx-est" ${m.estoque ? 'checked' : ''}> Comprei material: colocar também no Estoque</label>` : ''}`;
  }
  function dlgMov(m) {
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('wallet')}</span><div><span class="muted">${m.id ? 'Editar movimentação' : 'Registrar movimentação'}</span><h2>Caixa da empresa</h2></div></div>
      <div class="fields" id="cx-campos">${camposMov(m)}</div>
      <p class="muted" style="margin:0;font-size:13px" id="cx-dica">${m.sentido === 'saida' ? 'Escolha o centro de custo e a saída já aparece na DRE. Se for o pagamento de uma conta que já está em Contas a pagar, escolha “Conta já lançada” para não contar duas vezes.' : m.sentido === 'entrada' ? 'Entradas aumentam o saldo da conta. Elas não entram na DRE, porque a receita da DRE vem das vendas fechadas.' : 'Transferência só move o dinheiro de uma conta para outra: o total não muda e não entra na DRE.'}</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="cxMovSalvar" data-id="${m.id || ''}">Salvar</button></div>`);
    S.cxRasc = m;
  }
  ACT.cxMov = (a) => {
    if (!contas().length) { toast('Cadastre primeiro uma conta ou banco.', 'warn'); return ACT.cxConta(); }
    const id = a && a.dataset.id;
    dlgMov(id ? { ...DHX.caixa[id], id } : { sentido: 'saida', conta: (S.f.cxConta && S.f.cxConta !== 'todas' ? S.f.cxConta : contas()[0].id), data: HOJE, categoria: 'CMV' });
  };
  const lerMov = () => {
    const m = { ...(S.cxRasc || {}) };
    if ($('#cx-c')) m.conta = $('#cx-c').value;
    if ($('#cx-cd')) m.contaDestino = $('#cx-cd').value;
    if ($('#cx-k')) m.categoria = $('#cx-k').value;
    if ($('#dh-r-valor')) m.valor = dhNum($('#dh-r-valor').value);
    if ($('#cx-dt')) m.data = $('#cx-dt').value || HOJE;
    if ($('#cx-ds')) m.descricao = $('#cx-ds').value.trim();
    if ($('#cx-est')) m.estoque = $('#cx-est').checked;
    return m;
  };
  ACT.cxSentido = (a) => { const m = lerMov(); m.sentido = a.dataset.k; m.categoria = m.sentido === 'entrada' ? 'Venda recebida' : m.sentido === 'saida' ? 'CMV' : ''; dlgMov(m); };
  ACT.cxMovSalvar = (a) => {
    const m = lerMov();
    if (!(m.valor > 0)) return toast('Informe o valor.', 'bad');
    if (m.sentido === 'transf' && m.conta === m.contaDestino) return toast('Escolha duas contas diferentes.', 'bad');
    const id = a.dataset.id || dhNovoId('M'), velho = DHX.caixa[id] || {};
    const dados = { tipo: 'mov', sentido: m.sentido, conta: m.conta, valor: m.valor, data: m.data, descricao: m.descricao || '', categoria: m.sentido === 'transf' ? '' : m.categoria, por: (A || {}).nome || '', criadoEm: velho.criadoEm || new Date().toISOString() };
    if (m.sentido === 'transf') dados.contaDestino = m.contaDestino;
    dhxSalvar('caixa', id, dados);
    S.cxRasc = null; fecharDlg(); render();
    if (m.estoque && window.dhEstoqueNovo) { window.dhEstoqueNovo({ nome: m.descricao, custo: m.valor, dataCompra: m.data, origem: 'Caixa' }); return; }
    toast(entraNaDRE(dados) ? `Saída registrada e lançada na DRE em ${dados.categoria}.` : 'Movimentação registrada.');
  };
  ACT.cxApagar = (a) => {
    const m = DHX.caixa[a.dataset.id]; if (!m) return;
    dialogo(`<div class="dlg-h"><span class="dlg-ic del">${ico('trash')}</span><div><span class="muted">Excluir movimentação</span><h2>${fmt(m.valor)} · ${fdate(m.data)}</h2><p class="muted">${esc(m.descricao || m.categoria || '')}</p></div></div>
      <p class="muted" style="margin:0">Use só para corrigir um lançamento errado. ${entraNaDRE(m) ? 'Ela também sai da DRE.' : ''}</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Não, voltar</button><button class="btn danger" data-a="cxApagarSim" data-id="${a.dataset.id}">Sim, excluir</button></div>`);
  };
  ACT.cxApagarSim = (a) => { dhxApagar('caixa', a.dataset.id); fecharDlg(); render(); toast('Movimentação excluída.'); };
  if (!ACT.dlgFechar) ACT.dlgFechar = () => fecharDlg();

  // ======================= CUSTOS DO DIA A DIA =======================
  function projecaoVar() {
    const hoje = G.hojeReal(), ym = hoje.slice(0, 7), dia = +hoje.slice(8, 10), dm = G.diasNoMes(ym);
    const V = vars(), noMes = (m) => V.filter((v) => String(v.data).startsWith(m)).reduce((t, v) => t + (+v.valor || 0), 0);
    const ateHoje = V.filter((v) => String(v.data).startsWith(ym) && v.data <= hoje).reduce((t, v) => t + (+v.valor || 0), 0);
    const mediaDia = dia ? ateHoje / dia : 0, mesProj = Math.max(noMes(ym), mediaDia * dm);
    // ritmo mensal: média dos últimos 3 meses (o atual pela projeção), ignorando meses sem nada antes do primeiro lançamento
    const prim = V.reduce((m, v) => (!m || v.data < m ? v.data : m), '');
    const meses = [G.somaMes(ym, -2), G.somaMes(ym, -1)].filter((m) => prim && m >= prim.slice(0, 7));
    const ritmo = (meses.reduce((t, m) => t + noMes(m), 0) + mesProj) / (meses.length + 1);
    return { ym, dia, dm, ateHoje, mediaDia, mesProj, ritmo, noMes };
  }
  VIEWS.variaveis = () => {
    const per = S.f.periodo, V = vars().filter((v) => noPeriodo(v.data, per)).sort((a, b) => b.data.localeCompare(a.data) || String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')));
    const tot = V.reduce((t, v) => t + (+v.valor || 0), 0), P = projecaoVar(), C = contas();
    const porCat = CAT_VAR.map((c) => ({ nome: c, valor: V.filter((v) => (v.categoria || 'Outros') === c).reduce((t, v) => t + (+v.valor || 0), 0) }));
    for (const v of V) if (!CAT_VAR.includes(v.categoria)) { const f = porCat.find((x) => x.nome === 'Outros'); f.valor += +v.valor || 0; }
    const coresCat = Object.fromEntries(CAT_VAR.map((c, i) => [c, G.cor(i)]));
    // mês a mês: 5 meses antes, o atual (real + o que falta projetado) e 3 à frente
    const ms = []; for (let k = -5; k <= 3; k++) ms.push(G.somaMes(P.ym, k));
    const real = ms.map((m) => (m <= P.ym ? P.noMes(m) : 0)), proj = ms.map((m) => (m === P.ym ? Math.max(0, P.mesProj - P.noMes(m)) : m > P.ym ? P.ritmo : 0));
    const graficoMeses = G.barras({ rotulos: ms.map(mesCurto), pilha: true, series: [{ nome: 'Gasto', cor: 'var(--cc1)', valores: real }, { nome: 'Projeção', cor: 'var(--cc1)', valores: proj, tracejado: true }] });
    // dia a dia do mês escolhido (ou do mês atual)
    const mesDia = /^\d{4}-\d{2}$/.test(per) ? per : P.ym, nd = G.diasNoMes(mesDia), dias = Array.from({ length: nd }, (_, i) => mesDia + '-' + String(i + 1).padStart(2, '0'));
    const porDia = dias.map((d) => vars().filter((v) => v.data === d).reduce((t, v) => t + (+v.valor || 0), 0));
    const form = pode() ? `<section class="card"><h3>Lançar gasto do dia a dia</h3>
      <div class="fields">
        <div class="field"><label for="vr-d">Data</label><input id="vr-d" type="date" value="${HOJE}"></div>
        <div class="field"><label for="dh-r-var">Valor (R$)</label><input id="dh-r-var" class="num" inputmode="decimal" placeholder="0,00"></div>
        <div class="field"><label for="vr-s">Descrição</label><input id="vr-s" placeholder="Ex.: Café e copos, gasolina do carro da loja"></div>
        <div class="field"><label for="vr-c">Categoria</label><select id="vr-c">${CAT_VAR.map((c) => `<option ${c === S.vrUltCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="vr-f">Forma de pagamento</label><select id="vr-f">${FORMAS.map((f) => `<option ${f === S.vrUltForma ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        <div class="field"><label for="vr-k">Saiu de qual conta</label><select id="vr-k"><option value="">Não descontar do caixa</option>${C.map((c) => `<option value="${c.id}" ${c.id === S.vrUltConta ? 'selected' : ''}>${esc(c.nome)}${c.banco ? ' · ' + esc(c.banco) : ''}</option>`).join('')}</select></div>
      </div><div><button class="btn pri" data-a="vrLancar">${ico('plus')}Lançar gasto</button></div></section>` : '';
    return head('Custos do dia a dia', 'As compras pequenas que passam batido: café, limpeza, combustível, um material que faltou. Tudo entra na DRE na linha “Custos do dia a dia”.') + `
    <div class="filters">${G.seletorPeriodo()}</div>
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('coins')}</i>Gasto no período</span><span class="v">${fmt(tot)}</span><span class="d">${V.length} lançamento${V.length === 1 ? '' : 's'} · ${esc(nomePeriodo(per))}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('calendar')}</i>Média por dia</span><span class="v">${fmt(P.mediaDia)}</span><span class="d">neste mês, até hoje</span></div>
      <div class="kpi lost"><span class="k"><i class="ki">${ico('trend')}</i>Projeção do mês</span><span class="v">${fmt(P.mesProj)}</span><span class="d">se continuar nesse ritmo · já foram ${fmt(P.ateHoje)}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('chart')}</i>Em 12 meses</span><span class="v">${fmt(P.ritmo * 12)}</span><span class="d">${fmt(P.ritmo)} por mês no ritmo atual</span></div>
    </div>
    ${form}
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Em que está gastando</h3><span class="faint" style="font-size:12.5px">${esc(nomePeriodo(per))} · por categoria</span></div></div>${G.rosca(porCat.map((f) => ({ ...f, cor: coresCat[f.nome] })), { titulo: 'Gasto', vazio: 'Nenhum gasto do dia a dia neste período.' })}</section>
      <section class="card dhx"><div class="card-h"><div><h3>Quanto vai gastar se continuar assim</h3><span class="faint" style="font-size:12.5px">Meses anteriores, o mês atual e os próximos 3 meses no ritmo de hoje</span></div>
        ${G.legenda([['Gasto', 'var(--cc1)'], ['Projeção', 'var(--cc1)', 'tr']])}</div><div class="gx-scroll">${graficoMeses}</div></section>
    </div>
    <section class="card dhx"><div class="card-h"><div><h3>Dia a dia · ${esc(mesNome(mesDia))}</h3><span class="faint" style="font-size:12.5px">Quanto saiu em cada dia</span></div></div>
      <div class="gx-scroll">${G.barras({ rotulos: dias.map((d) => d.slice(8)), series: [{ nome: 'Gasto do dia', cor: 'var(--cc1)', valores: porDia }], rotuloA: (r) => r + '/' + mesDia.slice(5, 7) })}</div></section>
    <section class="card dhx"><div class="card-h"><h3>Lançamentos</h3></div>
      ${V.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Pagamento</th><th>Conta</th><th class="num">Valor</th><th></th></tr></thead><tbody>
      ${V.map((v) => `<tr><td class="mono">${fdate(v.data)}</td><td>${esc(v.descricao || '—')}</td><td><span class="tag" style="display:inline-flex;gap:6px;align-items:center"><i style="width:8px;height:8px;border-radius:2px;background:${coresCat[v.categoria] || 'var(--faint)'}"></i>${esc(v.categoria || 'Outros')}</span></td><td class="muted">${esc(v.forma || '—')}</td><td class="muted">${v.conta ? esc(nomeConta(v.conta)) : '—'}</td><td class="num">${fmt(v.valor)}</td>
        <td>${pode() ? `<button class="icon-act del" data-a="vrApagar" data-id="${v.id}" title="Excluir" aria-label="Excluir lançamento">${ico('trash')}</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Nenhum gasto do dia a dia neste período.</div>'}</section>`;
  };
  ACT.vrLancar = () => {
    const valor = dhNum($('#dh-r-var').value), descricao = $('#vr-s').value.trim();
    if (!(valor > 0)) return toast('Informe o valor do gasto.', 'bad');
    S.vrUltCat = $('#vr-c').value; S.vrUltForma = $('#vr-f').value; S.vrUltConta = $('#vr-k').value;
    dhxSalvar('variaveis', dhNovoId('V'), { data: $('#vr-d').value || HOJE, valor, descricao, categoria: S.vrUltCat, forma: S.vrUltForma, conta: S.vrUltConta || '', por: (A || {}).nome || '', criadoEm: new Date().toISOString() });
    render(); toast(`Gasto de ${fmt(valor)} lançado. Já está na DRE.`);
    setTimeout(() => { const e = $('#dh-r-var'); if (e) e.focus(); }, 30);
  };
  ACT.vrApagar = (a) => {
    const v = DHX.variaveis[a.dataset.id]; if (!v) return;
    dialogo(`<div class="dlg-h"><span class="dlg-ic del">${ico('trash')}</span><div><span class="muted">Excluir gasto</span><h2>${fmt(v.valor)} · ${fdate(v.data)}</h2><p class="muted">${esc(v.descricao || v.categoria || '')}</p></div></div>
      <p class="muted" style="margin:0">Use só para corrigir um lançamento errado. Ele também sai da DRE.</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Não, voltar</button><button class="btn danger" data-a="vrApagarSim" data-id="${a.dataset.id}">Sim, excluir</button></div>`);
  };
  ACT.vrApagarSim = (a) => { dhxApagar('variaveis', a.dataset.id); fecharDlg(); render(); toast('Gasto excluído.'); };
})();
