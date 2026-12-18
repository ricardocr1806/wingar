// 4º setor: Estoque. Cada compra de material vira um item (ex.: 1 bobina de 15 m). A equipe anota o que usou
// (em % do rolo ou na unidade) e para quê: aplicado no serviço ou perda (sobra, erro, defeito, teste).
// Mostra quanto sobra de cada item, quanto se gasta de material por dia e a pizza do desperdício.
// O custo entra na DRE pela compra (Contas a pagar ou Caixa, centro CMV); aqui é o controle do consumo.
(function () {
  const A = window.DH_ACESSO;
  if (A && !(A.modulos || []).includes('estoque')) return;
  const G = window.dhG;
  const pode = () => !A || dhPode('estoque');

  DEPTS.estoque = { n: 4, icon: 'layers', nome: 'Estoque', etapa: 'Etapa 4 · Materiais', user: (A || window.DH_VITRINE || {}).nome || 'Equipe', papel: 'Estoque',
    menu: [['estoque', 'Visão do estoque', 'chart'], ['estoqueUso', 'Registrar uso', 'clipboard'], ['estoqueItens', 'Itens e compras', 'receipt']] };

  const CATS = ['Bobina PPF', 'Película de vidro', 'Película residencial', 'Produto químico', 'Ferramenta e lâmina', 'Material de consumo', 'Outros'];
  const UNIDADES = [['m', 'metros'], ['rolo', 'rolos'], ['un', 'unidades'], ['L', 'litros'], ['ml', 'ml'], ['kg', 'kg'], ['m²', 'm²']];
  const APLICADO = 'Aplicado em serviço';
  const PERDAS = ['Sobra / retalho descartado', 'Erro de aplicação (refazer)', 'Defeito ou avaria do material', 'Teste ou treinamento', 'Outro desperdício'];
  const FINALIDADES = [APLICADO, ...PERDAS];
  const corPerda = Object.fromEntries(PERDAS.map((p, i) => [p, G.cor(i + 1)]));

  const itens = () => dhxLista('estoque', (d) => d.tipo === 'item');
  const usos = () => dhxLista('estoque', (d) => d.tipo === 'uso');
  const nUn = (u) => (UNIDADES.find((x) => x[0] === u) || [u, u])[0];
  const q = (v) => G.num2(v, 2);
  function info(it) {
    const U = usos().filter((u) => u.item === it.id), usado = U.reduce((t, u) => t + (+u.qtd || 0), 0), qtd = +it.qtd || 0;
    const resto = Math.max(0, Math.round((qtd - usado) * 1000) / 1000), unit = qtd ? (+it.custo || 0) / qtd : 0;
    return { usado, resto, pct: qtd ? resto / qtd : 0, unit, valorResto: resto * unit, U };
  }
  const custoUso = (u) => { const it = DHX.estoque[u.item]; return it && +it.qtd ? (+u.qtd || 0) * (+it.custo || 0) / +it.qtd : 0; };
  const nomeItem = (id) => (DHX.estoque[id] || {}).nome || 'Item removido';
  const barra = (p) => `<div class="dhx-prog" title="${Math.round(p * 100)}% restante"><i class="${p <= 0.15 ? 'bad' : p <= 0.35 ? 'warn' : ''}" style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></div>`;
  const ativos = () => itens().filter((it) => info(it).resto > 0 && !it.arquivado);

  // ======================= VISÃO =======================
  VIEWS.estoque = () => {
    const per = S.f.periodo, hoje = G.hojeReal(), I = itens(), U = usos();
    const Up = U.filter((u) => noPeriodo(u.data, per));
    const valorEstoque = I.reduce((t, it) => t + info(it).valorResto, 0);
    const hojeU = U.filter((u) => u.data === hoje), gHoje = hojeU.reduce((t, u) => t + custoUso(u), 0);
    const d30 = new Date(Date.parse(hoje + 'T12:00:00Z') - 29 * 864e5).toISOString().slice(0, 10);
    const U30 = U.filter((u) => u.data >= d30 && u.data <= hoje), media = U30.reduce((t, u) => t + custoUso(u), 0) / 30;
    const totP = Up.reduce((t, u) => t + custoUso(u), 0), perdas = Up.filter((u) => u.finalidade !== APLICADO), totPerda = perdas.reduce((t, u) => t + custoUso(u), 0);
    const acabando = I.filter((it) => { const x = info(it); return !it.arquivado && x.resto > 0 && x.pct * 100 <= (+it.minimo || 15); });
    const fatias = PERDAS.map((p) => ({ nome: p, valor: perdas.filter((u) => u.finalidade === p).reduce((t, u) => t + custoUso(u), 0), cor: corPerda[p] }));
    const porItem = new Map(); perdas.forEach((u) => porItem.set(u.item, (porItem.get(u.item) || 0) + custoUso(u)));
    const rankItem = [...porItem].sort((a, b) => b[1] - a[1]).slice(0, 6), maxI = rankItem.length ? rankItem[0][1] : 0;
    const dias = Array.from({ length: 30 }, (_, i) => new Date(Date.parse(d30 + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10));
    const ap = dias.map((d) => U.filter((u) => u.data === d && u.finalidade === APLICADO).reduce((t, u) => t + custoUso(u), 0));
    const pd = dias.map((d) => U.filter((u) => u.data === d && u.finalidade !== APLICADO).reduce((t, u) => t + custoUso(u), 0));
    const ym = hoje.slice(0, 7), diaN = +hoje.slice(8, 10), noMes = U.filter((u) => u.data.startsWith(ym) && u.data <= hoje).reduce((t, u) => t + custoUso(u), 0);
    const projMes = diaN ? noMes / diaN * G.diasNoMes(ym) : 0;
    const lista = ativos().sort((a, b) => info(a).pct - info(b).pct);
    return head('Visão do estoque', 'Quanto material a empresa tem, quanto usa por dia e onde está o desperdício. A equipe anota o uso em “Registrar uso”.',
      pode() ? `<button class="btn" data-a="nav" data-v="estoqueItens">${ico('plus')}Novo item</button><button class="btn pri" data-a="nav" data-v="estoqueUso">${ico('clipboard')}Registrar uso</button>` : '') + `
    <div class="filters">${G.seletorPeriodo()}</div>
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('layers')}</i>Valor em estoque</span><span class="v">${fmt(valorEstoque)}</span><span class="d">${ativos().length} ite${ativos().length === 1 ? 'm' : 'ns'} com saldo</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('calendar')}</i>Material usado hoje</span><span class="v">${fmt(gHoje)}</span><span class="d">${hojeU.length} anotaç${hojeU.length === 1 ? 'ão' : 'ões'} de uso</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('trend')}</i>Gasto de material por dia</span><span class="v">${fmt(media)}</span><span class="d">média dos últimos 30 dias · mês deve fechar em ${fmt(projMes)}</span></div>
      <div class="kpi lost"><span class="k"><i class="ki">${ico('alert')}</i>Desperdício</span><span class="v">${fmt(totPerda)}</span><span class="d">${totP ? G.pct(totPerda, totP) + ' do material usado' : 'nenhum uso anotado'} · ${esc(nomePeriodo(per))}</span></div>
    </div>
    ${acabando.length ? `<section class="card" style="border-color:color-mix(in srgb,var(--bad) 35%,var(--line))"><div class="card-h"><h3>${ico('alert')} Acabando</h3></div><div style="display:flex;gap:8px;flex-wrap:wrap">${acabando.map((it) => { const x = info(it); return chip('bad', `${esc(it.nome)}: sobra ${Math.round(x.pct * 100)}% (${q(x.resto)} ${esc(nUn(it.unidade))})`); }).join('')}</div></section>` : ''}
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Onde está o desperdício</h3><span class="faint" style="font-size:12.5px">${esc(nomePeriodo(per))} · material perdido por motivo, em reais</span></div></div>${G.rosca(fatias, { titulo: 'Desperdício', vazio: 'Nenhum desperdício anotado neste período. Quando sobrar retalho, errar uma aplicação ou o material vier com defeito, anote em “Registrar uso”.' })}</section>
      <section class="card dhx"><div class="card-h"><div><h3>Desperdício por material</h3><span class="faint" style="font-size:12.5px">${esc(nomePeriodo(per))}</span></div></div>
        ${rankItem.length ? `<ol class="gx-lista">${rankItem.map(([id, v]) => `<li class="gx-it"><span class="gx-sw" style="background:var(--bad)"></span><span class="gx-nome">${esc(nomeItem(id))}</span><span class="gx-val">${fmt(v)}</span><span class="gx-pct">${G.pct(v, totPerda)}</span><span class="gx-barra"><i style="width:${(v / maxI * 100).toFixed(1)}%;background:var(--bad)"></i></span></li>`).join('')}</ol>` : '<div class="gx-vazio">Sem desperdício anotado.</div>'}
        <p class="muted" style="margin:12px 0 0;font-size:13px">Material aplicado em serviço: ${fmt(totP - totPerda)} · perdido: ${fmt(totPerda)}.</p></section>
    </div>
    <section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><div><h3>Gasto de material por dia</h3><span class="faint" style="font-size:12.5px">Últimos 30 dias · valor do material usado</span></div>${G.legenda([['Aplicado em serviço', 'var(--cc0)'], ['Desperdício', 'var(--bad)']])}</div>
      <div class="gx-scroll">${G.barras({ rotulos: dias.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)), pilha: true, series: [{ nome: 'Aplicado', cor: 'var(--cc0)', valores: ap }, { nome: 'Desperdício', cor: 'var(--bad)', valores: pd }] })}</div></section>
    <section class="card dhx"><div class="card-h"><h3>Itens em estoque</h3><button class="btn sm ghost" data-a="nav" data-v="estoqueItens">Todos os itens ${ico('arrow')}</button></div>
      ${lista.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Item</th><th>Sobra</th><th style="min-width:120px"></th><th class="num">Valor restante</th><th>Acaba em</th><th></th></tr></thead><tbody>
      ${lista.map((it) => { const x = info(it), usoDia = x.U.filter((u) => u.data >= d30).reduce((t, u) => t + (+u.qtd || 0), 0) / 30, dias = usoDia ? Math.round(x.resto / usoDia) : null;
        return `<tr><td><b>${esc(it.nome)}</b><div class="faint" style="font-size:12.5px">${esc(it.categoria || '')}${it.fornecedor ? ' · ' + esc(it.fornecedor) : ''}</div></td>
          <td class="mono">${Math.round(x.pct * 100)}% · ${q(x.resto)} ${esc(nUn(it.unidade))}</td><td>${barra(x.pct)}</td><td class="num">${fmt(x.valorResto)}</td>
          <td class="muted">${dias == null ? 'sem uso recente' : dias <= 0 ? 'hoje' : `~${dias} dia${dias === 1 ? '' : 's'}`}</td>
          <td>${pode() ? `<button class="btn sm" data-a="estUsar" data-id="${it.id}">Registrar uso</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">Nenhum item com saldo. ${pode() ? 'Cadastre as compras em “Itens e compras”: dá para puxar direto das contas de material (CMV) já lançadas.' : ''}</div>`}</section>`;
  };

  // ======================= REGISTRAR USO =======================
  VIEWS.estoqueUso = () => {
    const per = S.f.periodo, L = ativos().sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    if (S.euItem && !L.some((it) => it.id === S.euItem)) S.euItem = null;
    const sel = S.euItem || (L[0] || {}).id, it = sel ? DHX.estoque[sel] : null, modo = S.euModo || 'pct';
    const U = usos().filter((u) => noPeriodo(u.data, per)).sort((a, b) => b.data.localeCompare(a.data) || String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')));
    const nomes = [...new Set([...(typeof EQUIPE !== 'undefined' ? EQUIPE.map((p) => p.nome) : []), (A || {}).nome].filter(Boolean))];
    const oss = [...new Set(DB.filter((r) => r.os && r.status !== 'Perdido').slice(0, 200).map((r) => String(r.os)))];
    const form = !pode() ? '' : !L.length ? `<section class="card"><div class="empty">Nenhum item com saldo no estoque. Cadastre primeiro em “Itens e compras”.</div><div><button class="btn pri" data-a="nav" data-v="estoqueItens">${ico('plus')}Cadastrar item</button></div></section>`
      : `<section class="card"><h3>O que foi usado</h3>
      <div class="fields">
        <div class="field" style="grid-column:1/-1"><label for="eu-i">Item</label><select id="eu-i" data-dheu="1">${L.map((x) => { const f = info(x); return `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.nome)} · sobra ${Math.round(f.pct * 100)}% (${q(f.resto)} ${esc(nUn(x.unidade))})</option>`; }).join('')}</select></div>
        <div class="field"><span class="flabel">Anotar em</span>${G.seg(modo, [['pct', '% do item'], ['un', it ? esc(UNIDADES.find((u) => u[0] === it.unidade) ? UNIDADES.find((u) => u[0] === it.unidade)[1] : it.unidade) : 'unidade']], 'euModo')}</div>
        <div class="field"><label for="eu-q">${modo === 'pct' ? 'Quanto usou (%)' : `Quanto usou (${esc(nUn(it && it.unidade))})`}</label><input id="eu-q" class="num" inputmode="decimal" placeholder="${modo === 'pct' ? 'Ex.: 10' : 'Ex.: 1,5'}"></div>
        <div class="field"><label for="eu-f">Para quê</label><select id="eu-f">${FINALIDADES.map((f) => `<option ${f === (S.euFin || APLICADO) ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></div>
        <div class="field"><label for="eu-d">Data</label><input id="eu-d" type="date" value="${HOJE}"></div>
        <div class="field"><label for="eu-o">OS (opcional)</label><input id="eu-o" list="eu-ol" placeholder="Nº da OS"><datalist id="eu-ol">${oss.map((o) => `<option value="${esc(o)}">`).join('')}</datalist></div>
        <div class="field"><label for="eu-p">Quem usou</label><input id="eu-p" list="eu-pl" value="${esc(S.euQuem || (A || {}).nome || '')}"><datalist id="eu-pl">${nomes.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></div>
        <div class="field" style="grid-column:1/-1"><label for="eu-ob">Observação</label><input id="eu-ob" placeholder="Ex.: capô e para-choque do Corolla"></div>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button class="btn pri" data-a="euSalvar">${ico('check')}Registrar uso</button><span class="muted" id="eu-prev" style="font-size:13.5px"></span></div></section>`;
    return head('Registrar uso', 'Anote o material que saiu do estoque: quanto (em % do rolo ou na unidade) e para quê. O que não foi aplicado no serviço conta como desperdício.') + form + `
    <section class="card dhx"><div class="card-h"><div><h3>Usos anotados</h3><span class="faint" style="font-size:12.5px">${esc(nomePeriodo(per))}</span></div></div><div class="filters" style="margin:0">${G.seletorPeriodo()}</div>
      ${U.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Data</th><th>Item</th><th class="num">Quantidade</th><th>Para quê</th><th>OS</th><th>Quem</th><th class="num">Custo</th><th></th></tr></thead><tbody>
      ${U.map((u) => { const x = DHX.estoque[u.item] || {}; return `<tr><td class="mono">${fdate(u.data)}</td><td>${esc(nomeItem(u.item))}${u.obs ? `<div class="faint" style="font-size:12.5px">${esc(u.obs)}</div>` : ''}</td>
        <td class="num">${q(u.qtd)} ${esc(nUn(x.unidade))}${+x.qtd ? ` <span class="faint">(${G.num2((+u.qtd || 0) / +x.qtd * 100, 1)}%)</span>` : ''}</td>
        <td>${u.finalidade === APLICADO ? chip('ok', 'Aplicado') : chip('bad', esc(u.finalidade))}</td><td class="mono">${esc(u.os || '—')}</td><td class="muted">${esc(u.quem || '—')}</td><td class="num">${fmt(custoUso(u))}</td>
        <td>${pode() ? `<button class="icon-act del" data-a="euApagar" data-id="${u.id}" title="Excluir" aria-label="Excluir uso">${ico('trash')}</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<div class="empty">Nenhum uso anotado neste período.</div>'}</section>`;
  };
  function previa() {
    const el = $('#eu-prev'), sel = $('#eu-i'); if (!el || !sel) return;
    const it = DHX.estoque[sel.value]; if (!it) return;
    const x = info({ ...it, id: sel.value }), v = dhNum(($('#eu-q') || {}).value), qtd = (S.euModo || 'pct') === 'pct' ? v / 100 * (+it.qtd || 0) : v;
    if (!(qtd > 0)) { el.textContent = `Sobra hoje: ${Math.round(x.pct * 100)}% (${q(x.resto)} ${nUn(it.unidade)}).`; return; }
    const r = x.resto - qtd;
    el.textContent = r < -0.0001 ? `Isso é mais do que sobra (${q(x.resto)} ${nUn(it.unidade)}).` : `Usando ${q(qtd)} ${nUn(it.unidade)} (${fmt(qtd * x.unit)}), sobra ${Math.round(r / (+it.qtd || 1) * 100)}% (${q(r)} ${nUn(it.unidade)}).`;
  }
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'eu-q') previa(); });
  document.addEventListener('change', (e) => { if (e.target && e.target.dataset && e.target.dataset.dheu) { S.euItem = e.target.value; render(); } });
  // mostra quanto sobra assim que a tela abre
  new MutationObserver(() => { const el = $('#eu-prev'); if (el && !el.textContent) previa(); }).observe(main, { childList: true });
  ACT.euModo = (a) => { const v = ($('#eu-q') || {}).value; S.euModo = a.dataset.k; render(); if (v && $('#eu-q')) { $('#eu-q').value = ''; } };
  ACT.estUsar = (a) => { S.euItem = a.dataset.id; go('estoque', 'estoqueUso'); };
  ACT.euSalvar = () => {
    const it = DHX.estoque[$('#eu-i').value]; if (!it) return;
    const id = $('#eu-i').value, x = info({ ...it, id }), v = dhNum($('#eu-q').value), modo = S.euModo || 'pct';
    const qtd = Math.round((modo === 'pct' ? v / 100 * (+it.qtd || 0) : v) * 1000) / 1000;
    if (!(qtd > 0)) return toast('Informe quanto foi usado.', 'bad');
    if (qtd > x.resto + 0.0001) return toast(`Só sobram ${q(x.resto)} ${nUn(it.unidade)} desse item. Confira a quantidade ou ajuste o item em “Itens e compras”.`, 'bad');
    S.euFin = $('#eu-f').value; S.euQuem = $('#eu-p').value.trim(); S.euItem = id;
    dhxSalvar('estoque', dhNovoId('U'), { tipo: 'uso', item: id, qtd, data: $('#eu-d').value || HOJE, finalidade: S.euFin, os: $('#eu-o').value.trim(), quem: S.euQuem, obs: $('#eu-ob').value.trim(), por: (A || {}).nome || '', criadoEm: new Date().toISOString() });
    const r = x.resto - qtd;
    render(); toast(`Uso anotado. ${it.nome}: sobra ${Math.round(r / (+it.qtd || 1) * 100)}% (${q(r)} ${nUn(it.unidade)}).`);
  };
  ACT.euApagar = (a) => {
    const u = DHX.estoque[a.dataset.id]; if (!u) return;
    dialogo(`<div class="dlg-h"><span class="dlg-ic del">${ico('trash')}</span><div><span class="muted">Excluir uso anotado</span><h2>${esc(nomeItem(u.item))}</h2><p class="muted">${fdate(u.data)} · ${q(u.qtd)} ${esc(nUn((DHX.estoque[u.item] || {}).unidade))}</p></div></div>
      <p class="muted" style="margin:0">A quantidade volta para o saldo do item. Use só para corrigir um lançamento errado.</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Não, voltar</button><button class="btn danger" data-a="euApagarSim" data-id="${a.dataset.id}">Sim, excluir</button></div>`);
  };
  ACT.euApagarSim = (a) => { dhxApagar('estoque', a.dataset.id); fecharDlg(); render(); toast('Uso excluído.'); };

  // ======================= ITENS E COMPRAS =======================
  const comprasCMV = () => {
    const ligadas = new Set(itens().map((it) => it.pagarId).filter(Boolean)), desde = new Date(Date.parse(G.hojeReal() + 'T12:00:00Z') - 75 * 864e5).toISOString().slice(0, 10);
    return (typeof PAGAR !== 'undefined' ? PAGAR : []).filter((p) => (p.cat === 'CMV' || p.cat === 'Materiais') && p.venc >= desde && p.id && !ligadas.has(p.id)).sort((a, b) => b.venc.localeCompare(a.venc));
  };
  VIEWS.estoqueItens = () => {
    const todos = S.f.estTodos, I = itens().filter((it) => todos || (info(it).resto > 0 && !it.arquivado)).sort((a, b) => String(b.dataCompra || '').localeCompare(String(a.dataCompra || '')));
    const P = comprasCMV();
    return head('Itens e compras', 'Cada compra de material entra aqui com a quantidade e o valor pago. O custo por metro (ou unidade) sai sozinho e é usado no desperdício e no gasto por dia.',
      pode() ? `<button class="btn pri" data-a="estItem">${ico('plus')}Novo item</button>` : '') + `
    ${pode() && P.length ? `<section class="card dhx"><div class="card-h"><div><h3>Compras de material já lançadas</h3><span class="faint" style="font-size:12.5px">Contas a pagar do centro CMV dos últimos 75 dias que ainda não estão no estoque</span></div></div>
      <div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Fornecedor</th><th class="num">Valor</th><th></th></tr></thead><tbody>
      ${P.slice(0, S.f.estCmvLim || 8).map((p) => `<tr><td class="mono">${fdate(p.venc)}</td><td>${esc(p.desc)}</td><td class="muted">${esc(p.forn)}</td><td class="num">${fmt(p.valor)}</td><td><button class="btn sm" data-a="estDaConta" data-id="${esc(p.id)}">${ico('plus')}Colocar no estoque</button></td></tr>`).join('')}
      </tbody></table></div>${P.length > (S.f.estCmvLim || 8) ? `<div style="padding:10px;text-align:center"><button class="btn sm ghost" data-a="estCmvMais">Mostrar mais (${P.length - (S.f.estCmvLim || 8)})</button></div>` : ''}</section>` : ''}
    <section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><h3>Itens</h3>${G.seg(todos ? 'todos' : 'saldo', [['saldo', 'Com saldo'], ['todos', 'Todos, inclusive os que acabaram']], 'estTodos')}</div>
      ${I.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Item</th><th>Compra</th><th class="num">Quantidade</th><th class="num">Custo</th><th>Sobra</th><th style="min-width:110px"></th><th></th></tr></thead><tbody>
      ${I.map((it) => { const x = info(it); return `<tr><td><b>${esc(it.nome)}</b><div class="faint" style="font-size:12.5px">${esc(it.categoria || '')}${it.fornecedor ? ' · ' + esc(it.fornecedor) : ''}</div></td>
        <td class="mono">${fdate(it.dataCompra)}</td><td class="num">${q(it.qtd)} ${esc(nUn(it.unidade))}</td>
        <td class="num">${fmt(it.custo)}<div class="faint" style="font-size:12px">${fmt(x.unit)}/${esc(nUn(it.unidade))}</div></td>
        <td class="mono">${x.resto > 0 ? `${Math.round(x.pct * 100)}% · ${q(x.resto)} ${esc(nUn(it.unidade))}` : chip('info', 'Acabou')}</td><td>${barra(x.pct)}</td>
        <td style="white-space:nowrap">${pode() ? `${x.resto > 0 ? `<button class="btn sm" data-a="estUsar" data-id="${it.id}">Registrar uso</button> ` : ''}<button class="icon-act" data-a="estItem" data-id="${it.id}" title="Editar" aria-label="Editar ${esc(it.nome)}">${ico('edit')}</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">Nenhum item ${todos ? 'cadastrado' : 'com saldo'}.</div>`}</section>`;
  };
  ACT.estTodos = (a) => { S.f.estTodos = a.dataset.k === 'todos'; render(); };
  ACT.estCmvMais = () => { S.f.estCmvLim = (S.f.estCmvLim || 8) + 20; render(); };
  function dlgItem(it) {
    const sug = [...new Set([...itens().map((x) => x.nome), ...(typeof CATALOGO !== 'undefined' ? CATALOGO.filter((c) => c.linha === 'bobina' || c.linha === 'home').map((c) => c.desc) : []),
      ...(typeof PAGAR !== 'undefined' ? PAGAR.filter((p) => p.cat === 'CMV').map((p) => p.desc) : [])].filter(Boolean))].slice(0, 300);
    const forn = [...new Set([...itens().map((x) => x.fornecedor), ...(typeof PAGAR !== 'undefined' ? PAGAR.filter((p) => p.cat === 'CMV').map((p) => p.forn) : [])].filter((f) => f && f !== '—'))].slice(0, 200);
    const usado = it.id ? info(it).usado : 0;
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('layers')}</span><div><span class="muted">${it.id ? 'Editar item' : 'Novo item no estoque'}</span><h2>${it.id ? esc(it.nome) : 'O que foi comprado'}</h2></div></div>
      <div class="fields">
        <div class="field" style="grid-column:1/-1"><label for="ei-n">Nome do item</label><input id="ei-n" list="ei-nl" value="${esc(it.nome || '')}" placeholder="Ex.: Bobina PPF Gloss 1,52 x 15 m"><datalist id="ei-nl">${sug.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <div class="field"><label for="ei-c">Categoria</label><select id="ei-c">${[...new Set([...CATS, it.categoria].filter(Boolean))].map((c) => `<option ${c === (it.categoria || 'Bobina PPF') ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="ei-f">Fornecedor</label><input id="ei-f" list="ei-fl" value="${esc(it.fornecedor || '')}"><datalist id="ei-fl">${forn.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <div class="field"><label for="ei-q">Quantidade comprada</label><input id="ei-q" class="num" inputmode="decimal" value="${it.qtd ? q(it.qtd) : ''}" placeholder="Ex.: 15"></div>
        <div class="field"><label for="ei-u">Unidade</label><select id="ei-u">${UNIDADES.map(([u, n]) => `<option value="${esc(u)}" ${u === (it.unidade || 'm') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div class="field"><label for="dh-r-custo">Valor pago (R$)</label><input id="dh-r-custo" class="num" inputmode="decimal" value="${G.valorCampo(it.custo)}" placeholder="0,00"></div>
        <div class="field"><label for="ei-d">Data da compra</label><input id="ei-d" type="date" value="${it.dataCompra || HOJE}"></div>
        <div class="field"><label for="ei-m">Avisar quando sobrar (%)</label><input id="ei-m" class="num" inputmode="decimal" value="${it.minimo != null ? q(it.minimo) : '15'}"></div>
        ${it.id ? `<label style="grid-column:1/-1;display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="ei-arq" ${it.arquivado ? 'checked' : ''}> Tirar do estoque (acabou ou não se usa mais)</label>` : ''}
      </div>
      ${usado ? `<p class="muted" style="margin:0;font-size:13px">Já foram usados ${q(usado)} ${esc(nUn(it.unidade))} deste item.</p>` : ''}
      <p class="muted" style="margin:0;font-size:13px">Dica: para bobina, cadastre em metros (ex.: 15 m) e anote o uso em % do rolo ou em metros. O custo já entra na DRE pela conta a pagar ou pela saída do caixa.</p>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="estItemSalvar" data-id="${it.id || ''}" data-pg="${esc(it.pagarId || '')}">Salvar</button></div>`);
    setTimeout(() => { const e = $(it.nome ? '#ei-q' : '#ei-n'); if (e) e.focus(); }, 30);
  }
  ACT.estItem = (a) => { const id = a && a.dataset.id; dlgItem(id ? { ...DHX.estoque[id], id } : {}); };
  window.dhEstoqueNovo = (pref) => { if (!pode()) return; dlgItem({ ...pref }); toast('Saída registrada. Agora informe a quantidade que entrou no estoque.'); };
  ACT.estDaConta = (a) => { const p = PAGAR.find((x) => String(x.id) === a.dataset.id); if (!p) return; dlgItem({ nome: p.desc, fornecedor: p.forn === '—' ? '' : p.forn, custo: p.valor, dataCompra: p.venc, pagarId: p.id, categoria: /vidro/i.test(p.desc) ? 'Película de vidro' : /pel[íi]cula|ppf/i.test(p.desc) ? 'Bobina PPF' : 'Material de consumo' }); };
  ACT.estItemSalvar = (a) => {
    const nome = $('#ei-n').value.trim(), qtd = dhNum($('#ei-q').value);
    if (!nome) return toast('Dê um nome para o item.', 'bad');
    if (!(qtd > 0)) return toast('Informe a quantidade comprada.', 'bad');
    const id = a.dataset.id || dhNovoId('E'), velho = DHX.estoque[id] || {};
    if (a.dataset.id) { const usado = info({ ...velho, id }).usado; if (qtd + 0.0001 < usado) return toast(`Já foram usados ${q(usado)} deste item: a quantidade não pode ser menor que isso.`, 'bad'); }
    const dados = { ...velho, tipo: 'item', nome, categoria: $('#ei-c').value, fornecedor: $('#ei-f').value.trim(), qtd, unidade: $('#ei-u').value, custo: dhNum($('#dh-r-custo').value), dataCompra: $('#ei-d').value || HOJE, minimo: dhNum($('#ei-m').value) || 0, criadoEm: velho.criadoEm || new Date().toISOString() };
    if (a.dataset.pg) dados.pagarId = a.dataset.pg;
    if ($('#ei-arq')) dados.arquivado = $('#ei-arq').checked; else delete dados.arquivado;
    dhxSalvar('estoque', id, dados);
    fecharDlg(); render(); toast(a.dataset.id ? 'Item atualizado.' : `${nome} entrou no estoque.`);
  };
})();
