// Projeção das vendas (Comercial > painel, logo abaixo do gráfico "Valor vendido por mês").
// Usa só os meses já fechados: o mês atual ainda tem negócios em aberto e sairia baixo demais.
// Tendência dos últimos 12 meses fechados, suavizada (o ritmo de crescimento ou queda vai perdendo força
// mês a mês), com uma faixa do que é normal variar. Mostra também o que está em negociação agora.
(function () {
  const G = window.dhG;
  const HORIZONTE = 6, AMORTECE = 0.85;
  const proxMes = (ym, k) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1)); return d.toISOString().slice(0, 7); };
  const nomeMes = (ym) => ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+ym.slice(5, 7) - 1];
  const curto = (ym) => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+ym.slice(5, 7) - 1] + '/' + ym.slice(2, 4);
  const pc = (v) => (v > 0 ? '+' : '') + (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%';

  function calcular(vals) {
    const atual = HOJE.slice(0, 7), mapa = new Map(vals.map((x) => [x.m, x.v]));
    const meses = []; let m = vals.length ? vals[0].m : atual;
    while (m < atual) { meses.push({ m, v: mapa.get(m) || 0 }); m = proxMes(m, 1); }
    while (meses.length && !meses[0].v) meses.shift(); // antes da primeira venda não conta
    const base = meses.slice(-12), n = base.length;
    if (n < 3) return null;
    const xs = base.map((_, i) => i), mx = (n - 1) / 2, my = base.reduce((t, x) => t + x.v, 0) / n;
    const b = xs.reduce((t, x, i) => t + (x - mx) * (base[i].v - my), 0) / xs.reduce((t, x) => t + (x - mx) ** 2, 0);
    const a = my - b * mx, resid = base.map((x, i) => x.v - (a + b * i));
    const sigma = Math.sqrt(resid.reduce((t, r) => t + r * r, 0) / Math.max(1, n - 2));
    const nivel = a + b * (n - 1);
    let acum = 0;
    const proj = Array.from({ length: HORIZONTE }, (_, k) => {
      acum += Math.pow(AMORTECE, k + 1);
      const v = Math.max(0, nivel + b * acum), larg = sigma * (1 + 0.12 * k);
      return { m: proxMes(base[n - 1].m, k + 1), v, lo: Math.max(0, v - larg), hi: v + larg };
    });
    return { base, proj, b, my, sigma, atual, parcial: mapa.get(atual) || 0 };
  }

  function grafico(P) {
    const cel = window.innerWidth < 640; // no celular: 6 meses reais + 6 de projeção, cabendo na tela
    if (cel && P.base.length > 6) P = { ...P, base: P.base.slice(-6) };
    const pts = [...P.base.map((x) => ({ m: x.m, v: x.v })), ...P.proj];
    const W = cel ? 400 : 640, H = 230, pl = 64, pr = 14, pt = 14, pb = 34, n = pts.length, k0 = P.base.length - 1;
    const mx = Math.max(1, ...pts.map((x) => x.hi || x.v));
    const passo = [5e3, 1e4, 25e3, 5e4, 1e5, 2.5e5, 5e5, 1e6, 2.5e6].find((s) => mx / s <= 4) || 5e6, top = Math.ceil(mx / passo) * passo;
    const x = (i) => pl + (W - pl - pr) * i / (n - 1), y = (v) => pt + (H - pt - pb) * (1 - v / top);
    const ticks = []; for (let t = 0; t <= top + 1; t += passo) ticks.push(t);
    const real = P.base.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d.v).toFixed(1)).join(' ');
    const fut = [{ v: P.base[k0].v }, ...P.proj].map((d, i) => (i ? 'L' : 'M') + x(k0 + i).toFixed(1) + ' ' + y(d.v).toFixed(1)).join(' ');
    const cima = [{ v: P.base[k0].v }, ...P.proj.map((d) => ({ v: d.hi }))].map((d, i) => `${x(k0 + i).toFixed(1)},${y(d.v).toFixed(1)}`);
    const baixo = [{ v: P.base[k0].v }, ...P.proj.map((d) => ({ v: d.lo }))].map((d, i) => `${x(k0 + i).toFixed(1)},${y(d.v).toFixed(1)}`).reverse();
    const each = Math.max(1, Math.ceil(n / 9));
    const rot = (i) => (i === n - 1 || (i % each === 0 && n - 1 - i >= Math.max(2, Math.ceil(each * 0.7))));
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" ${cel ? 'style="min-width:0"' : ''} role="img" aria-label="Projeção do valor vendido por mês">
      <rect x="${x(k0)}" y="${pt}" width="${W - pr - x(k0)}" height="${H - pt - pb}" fill="var(--surface-3)" opacity=".5"/>
      <text x="${W - pr - 4}" y="${pt + 12}" class="ax" text-anchor="end">projeção</text>
      ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${pl - 8}" y="${y(t) + 4}" class="ax" text-anchor="end">${t ? fk(t) : 'R$ 0'}</text>`).join('')}
      <polygon points="${[...cima, ...baixo].join(' ')}" fill="var(--acc)" opacity=".14"/>
      <path d="${real} L${x(k0)} ${y(0)} L${x(0)} ${y(0)} Z" class="ln-area"/>
      <path d="${real}" class="ln"/>
      <path d="${fut}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>
      ${P.base.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.v)}" r="3.2" class="ln-pt"><title>${mesNome(d.m)}: ${fmt(d.v)}</title></circle>`).join('')}
      ${P.proj.map((d, i) => `<circle cx="${x(k0 + 1 + i)}" cy="${y(d.v)}" r="3.6" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"><title>${mesNome(d.m)} (projeção): ${fmt(d.v)} · entre ${fmt(d.lo)} e ${fmt(d.hi)}</title></circle>`).join('')}
      ${pts.map((d, i) => rot(i) ? `<text x="${x(i)}" y="${H - 10}" class="ax mo" text-anchor="${i === n - 1 ? 'end' : 'middle'}">${mesCurto(d.m)}</text>` : '').join('')}
    </svg>`;
  }

  window.dhProjecaoVendas = function (vals, base) {
    try {
      const P = calcular(vals || []);
      const cab = `<div class="dhx" style="margin-top:22px;padding-top:18px;border-top:1px solid var(--line)"><div class="card-h" style="margin-bottom:6px"><div><h3>Projeção dos próximos meses</h3><span class="faint" style="font-size:12.5px">Se as vendas seguirem o ritmo dos últimos meses</span></div></div>`;
      if (!P) return cab + '<div class="empty">Com pelo menos 3 meses fechados de vendas, aparece aqui a projeção dos próximos meses.</div></div>';
      const soma = P.proj.reduce((t, x) => t + x.v, 0), lo = P.proj.reduce((t, x) => t + x.lo, 0), hi = P.proj.reduce((t, x) => t + x.hi, 0);
      const ult6 = P.base.slice(-6), med6 = ult6.reduce((t, x) => t + x.v, 0) / ult6.length, medP = soma / P.proj.length;
      const ritmo = P.my ? P.b / P.my : 0, prim = P.proj[0], ultimo = P.proj[P.proj.length - 1];
      // mesmo período do ano passado, para comparar (só quando há os 6 meses)
      const mapa = new Map((vals || []).map((x) => [x.m, x.v])), passado = P.proj.map((x) => mapa.get(proxMes(x.m, -12)));
      const anoPassado = passado.every((v) => v != null) ? passado.reduce((t, v) => t + v, 0) : null;
      // o que está em negociação agora e a taxa de fechamento dos últimos 12 meses
      const B = base || [], d12 = addMes(HOJE.slice(0, 7) + '-01', -12), d90 = new Date(Date.parse(HOJE + 'T12:00:00Z') - 90 * 864e5).toISOString().slice(0, 10);
      const dec = B.filter((r) => r.data >= d12 && (r.status === 'Ganho' || r.status === 'Perdido')), perd = dec.filter((r) => r.status === 'Perdido').length, taxa = dec.length >= 10 && perd >= 3 ? (dec.length - perd) / dec.length : 0; // sem perdas anotadas a taxa não diz nada
      const abertos = B.filter((r) => r.status !== 'Ganho' && r.status !== 'Perdido' && r.data >= d90), emAberto = abertos.reduce((t, r) => t + total(r), 0);
      const tend = Math.abs(ritmo) < 0.01 ? 'estável' : ritmo > 0 ? `crescendo cerca de ${pc(ritmo).slice(1)} ao mês` : `caindo cerca de ${pc(-ritmo).slice(1)} ao mês`;
      return cab + `
        <div class="ng-grid" style="margin-bottom:10px">
          <div class="ng-c ng-main"><span class="ng-l">Próximos ${P.proj.length} meses</span><b class="ng-big">${fmt(soma)}</b><span class="faint" style="font-size:12px">entre ${fmt(lo)} e ${fmt(hi)}</span></div>
          <div class="ng-c"><span class="ng-l">Média por mês</span><b class="ng-v">${fmt(medP)}</b><span class="faint" style="font-size:12px">${med6 ? `${pc(medP / med6 - 1)} sobre a média dos últimos 6 meses` : ''}</span></div>
          <div class="ng-c"><span class="ng-l">${nomeMes(prim.m).replace(/^./, (c) => c.toUpperCase())} deve fechar em</span><b class="ng-v">${fmt(prim.v)}</b><span class="faint" style="font-size:12px">${prim.m === P.atual ? `já ganhos até agora: ${fmt(P.parcial)}` : `entre ${fmt(prim.lo)} e ${fmt(prim.hi)}`}</span></div>
          <div class="ng-c"><span class="ng-l">Em negociação agora</span><b class="ng-v">${fmt(emAberto)}</b><span class="faint" style="font-size:12px">${abertos.length} negócio${abertos.length === 1 ? '' : 's'} dos últimos 90 dias${taxa ? ` · fechando ${Math.round(taxa * 100)}%, viram ~${fmt(emAberto * taxa)}` : ''}</span></div>
        </div>
        <div style="overflow-x:auto">${grafico(P)}</div>
        ${G ? G.legenda([['Vendido', 'var(--acc)', 'ln'], ['Projeção', 'var(--acc)', 'tr'], ['Faixa provável', 'color-mix(in srgb,var(--acc) 25%,transparent)']]) : ''}
        <p class="faint" style="font-size:12px;margin:8px 0 0;line-height:1.5">Nos últimos ${P.base.length} meses fechados as vendas estão ${tend}. A projeção segue essa tendência, que vai perdendo força a cada mês (ninguém cresce ou cai no mesmo ritmo para sempre). A faixa mostra quanto as vendas costumam variar de um mês para o outro${anoPassado != null ? `. No mesmo período do ano passado (${curto(proxMes(P.proj[0].m, -12))} a ${curto(proxMes(ultimo.m, -12))}) foram ${fmt(anoPassado)}` : ''}. ${P.proj[0].m === P.atual ? `O mês atual fica fora da conta: ainda tem negócios em aberto.` : ''}</p>
      </div>`;
    } catch (e) { return ''; }
  };
})();
