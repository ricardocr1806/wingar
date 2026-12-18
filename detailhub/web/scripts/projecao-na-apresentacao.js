// Relatório e DRE: "Projeção da empresa". Receita, gastos e resultado dos últimos 6 meses, o mês atual
// e os próximos 3 meses pela tendência, com os pontos positivos e negativos que puxam o lucro.
(function () {
  if (!VIEWS.dre) return;
  const G = window.dhG;
  const gastos = () => (typeof dhPG === 'function' ? dhPG() : PAGAR);

  // reta de tendência (mínimos quadrados) e o valor previsto k passos depois do último ponto
  function tendencia(v) {
    const n = v.length; if (!n) return { prox: () => 0, inc: 0, media: 0 };
    const media = v.reduce((t, x) => t + x, 0) / n;
    if (n < 3) return { prox: () => media, inc: 0, media };
    const mx = (n - 1) / 2; let num = 0, den = 0;
    v.forEach((y, x) => { num += (x - mx) * (y - media); den += (x - mx) ** 2; });
    const inc = den ? num / den : 0;
    return { prox: (k) => Math.max(0, media + inc * (n - 1 - mx + k)), inc, media };
  }
  const pctTxt = (v) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';

  function dados() {
    const un = S.f.dre || 'todas', hoje = G.hojeReal(), ym = hoje.slice(0, 7), dia = +hoje.slice(8, 10), dm = G.diasNoMes(ym);
    const rec = (m) => DB.filter((r) => r.status === 'Ganho' && daLinha(r, un) && String(r.data).startsWith(m)).reduce((t, r) => t + total(r), 0);
    const gas = (m) => gastos().filter((p) => String(p.venc).startsWith(m)).reduce((t, p) => t + (+p.valor || 0), 0);
    const pass = []; for (let k = -6; k <= -1; k++) pass.push(G.somaMes(ym, k));
    const R = pass.map(rec), Gs = pass.map(gas);
    // cada linha conta a partir do primeiro mês com dado: empresa nova, ou contas a pagar lançadas só
    // a partir de um mês, não puxam a tendência para baixo nem viram "lucro de 100%" nos meses sem gasto
    const iR = R.findIndex((v) => v), iG = Gs.findIndex((v) => v), i0 = iG < 0 ? -1 : Math.max(iR < 0 ? 0 : iR, iG);
    const tR = tendencia(iR < 0 ? [] : R.slice(iR)), tG = tendencia(iG < 0 ? [] : Gs.slice(iG));
    // mês atual: mistura o ritmo do mês (até hoje) com a tendência, pesando mais o ritmo conforme o mês avança
    const recAtual = rec(ym), f = dm ? dia / dm : 1, ritmo = dia ? recAtual / dia * dm : recAtual;
    const recProj = Math.max(recAtual, tR.media ? f * ritmo + (1 - f) * tR.prox(1) : ritmo);
    const fut = [1, 2, 3].map((k) => G.somaMes(ym, k));
    const meses = [...pass, ym, ...fut];
    const receita = [...R, recProj, ...fut.map((_, k) => tR.prox(k + 2))];
    const custo = [...Gs.map((v, i) => (iG >= 0 && i >= iG ? v : null)), Math.max(gas(ym), tG.prox(1)), ...fut.map((m, k) => Math.max(gas(m), tG.prox(k + 2)))];
    const resultado = receita.map((v, i) => (custo[i] == null ? null : v - custo[i]));
    return { un, ym, dia, dm, meses, receita, custo, resultado, proj: pass.length, tR, tG, R, Gs, i0, iR, iG, recAtual };
  }

  function pontos(d) {
    const pos = [], neg = [];
    const nR = d.iR < 0 ? 0 : d.R.length - d.iR, nG = d.iG < 0 ? 0 : d.Gs.length - d.iG;
    if (nR >= 3 && d.tR.media) {
      const cR = d.tR.inc / d.tR.media;
      (cR >= 0 ? pos : neg).push(`Receita ${cR >= 0 ? 'crescendo' : 'caindo'} cerca de ${pctTxt(cR).replace(/^[+−]/, '')} ao mês nos últimos ${nR} meses.`);
      if (nG >= 3 && d.tG.media) {
        const cG = d.tG.inc / d.tG.media;
        if (cG > cR + 0.02) neg.push(`Os gastos sobem mais rápido que a receita (${pctTxt(cG)} contra ${pctTxt(cR)} ao mês). Se continuar, a margem encolhe.`);
        else if (cG < cR - 0.02) pos.push(`Os gastos crescem menos que a receita (${pctTxt(cG)} contra ${pctTxt(cR)} ao mês): a margem tende a melhorar.`);
      }
    }
    if (d.iG < 0) neg.push('Nenhuma conta a pagar nos últimos 6 meses: lance os gastos para ver o resultado e a projeção do lucro.');
    else if (d.iG > Math.max(0, d.iR)) neg.push(`Os gastos aparecem só a partir de ${mesNome(d.meses[d.iG]).toLowerCase()}: a tendência dos gastos usa ${nG} mês${nG === 1 ? '' : 'es'} e fica mais precisa a cada mês lançado.`.replace('mêses', 'meses'));
    if (nR && nR < 3) neg.push('Ainda há poucos meses com vendas: a projeção fica mais precisa a cada mês.');
    const ult = d.i0 < 0 ? [] : d.R.slice(d.i0), ultG = d.i0 < 0 ? [] : d.Gs.slice(d.i0), n = ult.length;
    const res = ult.map((v, i) => v - ultG[i]);
    const preju = res.filter((v) => v < 0).length;
    if (n && preju) neg.push(n === 1 ? 'O último mês fechou no prejuízo.' : `${preju} de ${n} meses recentes fecharam no prejuízo.`);
    else if (n >= 2) pos.push(`Os últimos ${n} meses fecharam no lucro.`);
    else if (n === 1 && res[0] > 0) pos.push(`${mesNome(d.meses[d.i0])} fechou no lucro: ${fmt(res[0])}.`);
    if (n >= 2) { const iB = res.indexOf(Math.max(...res)); if (res[iB] > 0) pos.push(`Melhor mês recente: ${mesNome(d.meses[d.i0 + iB])}, com resultado de ${fmt(res[iB])}.`); }
    // margem: últimos 3 meses contra os 3 anteriores
    const mg = (a, b) => { const r = a.reduce((t, x) => t + x, 0), g = b.reduce((t, x) => t + x, 0); return r ? (r - g) / r : null; };
    const m1 = mg(d.R.slice(3), d.Gs.slice(3)), m0 = mg(d.R.slice(0, 3), d.Gs.slice(0, 3));
    if (m1 != null && m0 != null && d.i0 === 0 && d.iR === 0) (m1 >= m0 ? pos : neg).push(`Margem dos últimos 3 meses em ${G.pct(m1 * 100, 100)} (antes: ${G.pct(m0 * 100, 100)}).`);
    // maior centro de custo nos últimos meses fechados que têm gastos (até 3)
    if (d.iG >= 0) {
      const k0 = Math.max(3, d.iG), desde = d.meses[k0], P = gastos().filter((p) => p.venc >= desde && p.venc < d.ym);
      const porC = new Map(); P.forEach((p) => porC.set(p.cat, (porC.get(p.cat) || 0) + (+p.valor || 0)));
      const top = [...porC].sort((a, b) => b[1] - a[1])[0], recN = d.R.slice(k0).reduce((t, x) => t + x, 0), nm = 6 - k0;
      if (top && recN) neg.push(`Maior peso nos custos: ${top[0]}, ${G.pct(top[1], recN)} da receita ${nm === 1 ? 'do último mês' : `dos últimos ${nm} meses`} (${fmt(top[1])}).`);
    }
    // custos do dia a dia e desperdício
    const V = (typeof dhxLista === 'function' ? dhxLista('variaveis') : []);
    if (V.length) {
      const noM = (m) => V.filter((v) => String(v.data).startsWith(m)).reduce((t, v) => t + (+v.valor || 0), 0);
      const atual = d.dia ? noM(d.ym) / d.dia * d.dm : 0, antes = [1, 2, 3].map((k) => noM(G.somaMes(d.ym, -k))).filter((v) => v), med = antes.length ? antes.reduce((t, x) => t + x, 0) / antes.length : 0;
      if (med && atual > med * 1.15) neg.push(`Custos do dia a dia devem fechar o mês em ${fmt(atual)}, ${G.pct(atual - med, med)} acima da média.`);
      else if (med && atual < med * 0.9) pos.push(`Custos do dia a dia abaixo da média: ${fmt(atual)} projetados no mês (média ${fmt(med)}).`);
    }
    const E = (typeof dhxLista === 'function' ? dhxLista('estoque') : []);
    if (E.length) {
      const it = Object.fromEntries(E.filter((x) => x.tipo === 'item').map((x) => [x.id, x]));
      const perda = E.filter((u) => u.tipo === 'uso' && u.finalidade !== 'Aplicado em serviço' && String(u.data).startsWith(d.ym))
        .reduce((t, u) => { const i = it[u.item]; return t + (i && +i.qtd ? (+u.qtd || 0) * (+i.custo || 0) / +i.qtd : 0); }, 0);
      if (perda > 0) neg.push(`Desperdício de material neste mês: ${fmt(perda)}. Veja onde em Estoque.`);
    }
    const futRes = d.resultado.slice(d.proj + 1).reduce((t, x) => t + (x || 0), 0);
    if (d.tR.media && d.iG >= 0) (futRes >= 0 ? pos : neg).push(`Se o ritmo continuar, os próximos 3 meses somam ${fmt(futRes)} de resultado.`);
    return { pos, neg };
  }

  function secao() {
    const d = dados();
    if (!d.receita.some((v) => v) && !d.custo.some((v) => v)) return '';
    const { pos, neg } = pontos(d);
    const graf = G.linhas({ rotulos: d.meses.map(mesCurto), proj: d.proj, rotuloA: (r) => r,
      series: [{ nome: 'Receita', cor: 'var(--cc0)', valores: d.receita }, { nome: 'Gastos', cor: 'var(--cc7)', valores: d.custo }, { nome: 'Resultado', cor: 'var(--cc2)', valores: d.resultado }] });
    const li = (t, c) => `<li class="${c}"><span class="ic">${c === 'pos' ? '+' : '−'}</span><span>${esc(t)}</span></li>`;
    return `<section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><div><h3>Projeção da empresa</h3><span class="faint" style="font-size:12.5px">${esc(unNome(d.un))} · últimos 6 meses, ${esc(mesNome(d.ym).toLowerCase())} (projetado até o fim do mês) e os próximos 3 meses pela tendência</span></div>
        ${G.legenda([['Receita', 'var(--cc0)', 'ln'], ['Gastos', 'var(--cc7)', 'ln'], ['Resultado', 'var(--cc2)', 'ln']])}</div>
      <div class="gx-scroll">${graf}</div>
      <div class="dhx-pontos" style="margin-top:14px">
        <div><h4>Pontos positivos</h4><ul>${pos.map((t) => li(t, 'pos')).join('') || '<li class="faint" style="display:block">Nada a destacar ainda.</li>'}</ul></div>
        <div><h4>Pontos de atenção</h4><ul>${neg.map((t) => li(t, 'neg')).join('') || '<li class="faint" style="display:block">Nada preocupante agora.</li>'}</ul></div>
      </div>
      <p class="faint" style="margin:12px 0 0;font-size:12.5px">A projeção segue a linha de tendência dos meses fechados; é uma estimativa para planejar, não uma garantia.</p></section>`;
  }

  const original = VIEWS.dre;
  VIEWS.dre = () => {
    const html = original();
    try { return html + secao(); } catch (e) { console.error(e); return html; }
  };
})();
