// Base das telas novas (Caixa da empresa, Custos do dia a dia, Estoque e projeção da DRE):
// - window.DHX guarda os lançamentos dessas telas (id -> dados). O sincronizador salva e traz do banco.
// - window.dhG desenha os gráficos (rosca, barras e linhas) com a mesma paleta dos centros de custo.
(function () {
  window.DHX = window.DHX || { caixa: {}, variaveis: {}, estoque: {}, inteligencia: {}, performance: {}, assistente: {} };
  const X = window.DHX;
  window.dhxLista = (col, filtro) => Object.entries(X[col] || {}).map(([id, d]) => ({ ...d, id })).filter((d) => !filtro || filtro(d));
  window.dhxSalvar = (col, id, dados) => { X[col][id] = dados; };
  window.dhxApagar = (col, id) => { delete X[col][id]; };

  const CORES_CLARO = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
  const CORES_ESCURO = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'];
  const css = document.createElement('style');
  css.textContent = `
    :root{--est:#7A4FE0} :root[data-theme="dark"]{--est:#A68BFF}
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--est:#A68BFF} }
    .app[data-dept="estoque"],.dlg[data-dept="estoque"]{--acc:var(--est)}
    .dept.d4{--dc:var(--est)}
    @media (max-width:900px){ .depts{grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)} }
    .dhx{--cc-surface:var(--surface)}
    ${CORES_CLARO.map((c, i) => `.dhx{--cc${i}:${c}}`).join('')}
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]) .dhx{${CORES_ESCURO.map((c, i) => `--cc${i}:${c};`).join('')}} }
    :root[data-theme="dark"] .dhx{${CORES_ESCURO.map((c, i) => `--cc${i}:${c};`).join('')}}
    .dhx .gx-pie{position:relative;width:220px;height:220px;flex:0 0 auto}
    .dhx .gx-pie svg{width:220px;height:220px;display:block}
    .dhx .gx-centro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;padding:0 40px}
    .dhx .gx-centro span{font-size:12px;color:var(--muted)}
    .dhx .gx-centro b{font-size:17px;color:var(--fg);margin-top:2px}
    .dhx .gx-rosca{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px 24px;align-items:center}
    .dhx .gx-rosca .gx-pie{justify-self:center}
    .dhx .gx-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
    .dhx .gx-it{display:grid;grid-template-columns:12px minmax(0,1fr) auto 46px;gap:4px 10px;align-items:center;padding:7px 8px;border-radius:10px}
    .dhx .gx-sw{width:12px;height:12px;border-radius:3px}
    .dhx .gx-nome{font-weight:600;color:var(--fg);overflow-wrap:anywhere;line-height:1.25}
    .dhx .gx-val{font-variant-numeric:tabular-nums;text-align:right;color:var(--fg)}
    .dhx .gx-pct{font-variant-numeric:tabular-nums;color:var(--muted);text-align:right;font-size:13px}
    .dhx .gx-barra{grid-column:2 / 5;height:4px;border-radius:4px;background:var(--surface-3);overflow:hidden}
    .dhx .gx-barra i{display:block;height:100%;border-radius:4px}
    .dhx .gx-vazio{padding:26px 8px;text-align:center;color:var(--muted)}
    .dhx .gx-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)}
    .dhx .gx-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
    .dhx .gx-leg i.tr{border:1.5px dashed currentColor;background:transparent}
    .dhx .gx-leg i.ln{height:3px;border-radius:2px;vertical-align:2px;width:16px}
    .dhx .gx-scroll{overflow-x:auto}
    .dhx .gx-scroll .chart{min-width:520px}
    .dhx-contas{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
    .dhx-conta{border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:6px;background:var(--surface)}
    .dhx-conta .t{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
    .dhx-conta b{font-size:15px}
    .dhx-conta .s{font:700 22px/1.1 var(--f-body);font-variant-numeric:tabular-nums}
    .dhx-conta .m{font-size:12.5px;color:var(--muted)}
    .dhx-prog{height:8px;border-radius:6px;background:var(--surface-3);overflow:hidden;min-width:80px}
    .dhx-prog i{display:block;height:100%;border-radius:6px;background:var(--ok)}
    .dhx-prog i.warn{background:var(--warn,#d89614)} .dhx-prog i.bad{background:var(--bad)}
    .dhx-pontos{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
    .dhx-pontos ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
    .dhx-pontos li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;align-items:start;font-size:14px;line-height:1.4}
    .dhx-pontos li .ic{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-weight:800;font-size:13px}
    .dhx-pontos .pos .ic{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}
    .dhx-pontos .neg .ic{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}
    .dhx-pontos h4{margin:0 0 8px;font-size:14px}
    .dhx-modo{display:flex;gap:6px}
    .dhx .val-mais{color:var(--ok)} .dhx .val-menos{color:var(--bad)}
    @media print{ .dhx .gx-it{break-inside:avoid} }`;
  document.head.appendChild(css);

  const cor = (i) => (i < 8 ? `var(--cc${i})` : 'var(--faint)');
  const pct = (v, t) => (t ? (v / t * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '—');
  function arco(cx, cy, r0, r1, a0, a1) {
    const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const g = a1 - a0 > Math.PI ? 1 : 0, [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
    return `M${x0},${y0} A${r1},${r1} 0 ${g} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${g} 0 ${x3},${y3} Z`;
  }
  // fatias: [{nome, valor, cor?}] — a cor acompanha a ordem fixa passada (não o ranking)
  function rosca(fatias, { titulo = 'Total', rotulo, fmtV = fmt, vazio = 'Nada lançado no período.' } = {}) {
    const F = fatias.filter((f) => f.valor > 0).map((f, i) => ({ ...f, cor: f.cor || cor(i) }));
    const total = F.reduce((t, f) => t + f.valor, 0);
    if (!total) return `<div class="gx-vazio">${vazio}</div>`;
    let a = 0;
    const svg = F.length === 1
      ? `<circle cx="110" cy="110" r="88" fill="none" stroke="${F[0].cor}" stroke-width="42"><title>${esc(F[0].nome)}: ${fmtV(F[0].valor)}</title></circle>`
      : F.map((f) => { const a1 = a + (f.valor / total) * Math.PI * 2, d = arco(110, 110, 67, 109, a, a1); a = a1; return `<path d="${d}" fill="${f.cor}" stroke="var(--cc-surface)" stroke-width="2" stroke-linejoin="round"><title>${esc(f.nome)}: ${fmtV(f.valor)} (${pct(f.valor, total)})</title></path>`; }).join('');
    const rank = [...F].sort((x, y) => y.valor - x.valor), maior = rank[0].valor;
    const lista = `<ol class="gx-lista">${rank.map((f) => `<li class="gx-it"><span class="gx-sw" style="background:${f.cor}"></span><span class="gx-nome" title="${esc(f.nome)}">${esc(f.nome)}</span><span class="gx-val">${fmtV(f.valor)}</span><span class="gx-pct">${pct(f.valor, total)}</span><span class="gx-barra"><i style="width:${(f.valor / maior * 100).toFixed(1)}%;background:${f.cor}"></i></span></li>`).join('')}</ol>`;
    return `<div class="gx-rosca"><div class="gx-pie"><svg viewBox="0 0 220 220" role="img" aria-label="${esc(titulo)}">${svg}</svg><div class="gx-centro"><span>${esc(titulo)}</span><b>${fmtV(total)}</b>${rotulo ? `<span>${rotulo}</span>` : ''}</div></div>${lista}</div>`;
  }

  // escala "redonda" do eixo
  function escala(min, max) {
    const amp = Math.max(1, max - min), bruto = amp / 4, ordem = Math.pow(10, Math.floor(Math.log10(bruto)));
    const passo = [1, 2, 2.5, 5, 10].map((m) => m * ordem).find((s) => amp / s <= 4.5) || 10 * ordem;
    const lo = Math.floor(min / passo) * passo, hi = Math.ceil(max / passo) * passo || passo;
    const ticks = []; for (let t = lo; t <= hi + passo / 2; t += passo) ticks.push(Math.round(t * 100) / 100);
    return { lo, hi, ticks };
  }
  const fy = (v) => (v === 0 ? 'R$ 0' : fk(v));

  // Barras agrupadas (ou empilhadas com pilha:true). series: [{nome, cor, valores:[], tracejado?}];
  // proj: índice a partir do qual a coluna inteira é projeção (traço pontilhado)
  function barras({ rotulos, series, proj = Infinity, pilha = false, alto = 230, fmtEixo = fy, fmtV = fmt, rotuloA = (r) => r }) {
    const n = rotulos.length; if (!n) return '<div class="gx-vazio">Sem dados.</div>';
    const nb = pilha ? 1 : series.length;
    const W = Math.max(560, n * (nb * 16 + 22) + 80), H = alto, pl = 64, pr = 10, pt = 12, pb = 32;
    const todos = pilha ? rotulos.map((_, i) => series.reduce((t, s) => t + Math.max(0, s.valores[i] || 0), 0)) : series.flatMap((s) => s.valores);
    const { lo, hi, ticks } = escala(Math.min(0, ...todos), Math.max(0, ...todos));
    const y = (v) => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo || 1));
    const gw = (W - pl - pr) / n, bw = Math.max(4, Math.min(pilha ? 30 : 22, (gw - 8) / nb - 2)), cada = Math.max(1, Math.ceil(n / 14));
    const ret = (x, v0, v1, s, ehP, r) => { const a = y(Math.max(v0, v1)), h = Math.abs(y(v1) - y(v0)); if (!h) return '';
      const tr = ehP || s.tracejado; return `<rect x="${x}" y="${a}" width="${bw}" height="${Math.max(1, h)}" rx="3" fill="${s.cor}" ${tr ? `fill-opacity=".25" stroke="${s.cor}" stroke-width="1.5" stroke-dasharray="4 3"` : ''}><title>${esc(rotuloA(r))} · ${esc(s.nome)}${ehP && !s.tracejado ? ' (projeção)' : ''}: ${fmtV(v1 - v0)}</title></rect>`; };
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((s) => s.nome).join(', '))}">
      ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${pl - 8}" y="${y(t) + 4}" class="ax" text-anchor="end">${fmtEixo(t)}</text>`).join('')}
      ${rotulos.map((r, i) => { const x0 = pl + gw * i + (gw - nb * (bw + 2)) / 2, ehP = i >= proj;
        let base = 0;
        const corpo = pilha
          ? series.map((s) => { const v = Math.max(0, s.valores[i] || 0), h = ret(x0, base, base + v, s, ehP, r); base += v; return h; }).join('')
          : series.map((s, j) => ret(x0 + j * (bw + 2), 0, s.valores[i] || 0, s, ehP, r)).join('');
        return corpo + (i % cada === 0 || i === n - 1 ? `<text x="${pl + gw * i + gw / 2}" y="${H - 10}" class="ax mo" text-anchor="middle">${esc(r)}</text>` : ''); }).join('')}
    </svg>`;
  }

  // Linhas. series: [{nome, cor, valores:[]}]; a partir de "proj" o traço fica tracejado
  function linhas({ rotulos, series, proj = Infinity, alto = 300, fmtEixo = fy, fmtV = fmt, rotuloA = (r) => r }) {
    const n = rotulos.length; if (!n) return '<div class="gx-vazio">Sem dados.</div>';
    const W = Math.max(980, n * 70 + 110), H = alto, pl = 70, pr = 36, pt = 16, pb = 32;
    // valor null = mês sem dado (a linha fica interrompida)
    const todos = series.flatMap((s) => s.valores).filter((v) => v != null), { lo, hi, ticks } = escala(Math.min(0, ...todos), Math.max(0, ...todos));
    const y = (v) => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo || 1)), x = (i) => pl + (n === 1 ? (W - pl - pr) / 2 : (W - pl - pr) * i / (n - 1));
    const caminho = (vals, a, b) => vals.slice(a, b + 1).map((v, k) => (v == null ? '' : `${k && vals[a + k - 1] != null ? 'L' : 'M'}${x(a + k).toFixed(1)},${y(v).toFixed(1)}`)).join('');
    const p0 = Math.min(proj, n);
    const faixa = proj < n ? `<rect x="${x(Math.max(0, proj - 1)) + (proj > 0 ? (x(proj) - x(proj - 1)) / 2 : 0)}" y="${pt}" width="${W - pr - (x(Math.max(0, proj - 1)) + (proj > 0 ? (x(proj) - x(proj - 1)) / 2 : 0))}" height="${H - pt - pb}" fill="var(--surface-3)" opacity=".55"/><text x="${W - pr - 4}" y="${pt + 12}" class="ax" text-anchor="end">projeção</text>` : '';
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((s) => s.nome).join(', '))}">
      ${faixa}
      ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="gl" ${t === 0 && lo < 0 ? 'style="stroke:var(--muted)"' : ''}/><text x="${pl - 8}" y="${y(t) + 4}" class="ax" text-anchor="end">${fmtEixo(t)}</text>`).join('')}
      ${series.map((s) => `<path d="${caminho(s.valores, 0, p0 - 1)}" fill="none" stroke="${s.cor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${proj < n ? `<path d="${caminho(s.valores, Math.max(0, p0 - 1), n - 1)}" fill="none" stroke="${s.cor}" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>` : ''}
        ${s.valores.map((v, i) => v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="${i >= proj ? 3.5 : 4}" fill="${i >= proj ? 'var(--surface)' : s.cor}" stroke="${s.cor}" stroke-width="2"><title>${esc(rotuloA(rotulos[i]))} · ${esc(s.nome)}${i >= proj ? ' (projeção)' : ''}: ${fmtV(v)}</title></circle>`).join('')}`).join('')}
      ${rotulos.map((r, i) => `<text x="${x(i)}" y="${H - 10}" class="ax mo" text-anchor="middle">${esc(r)}</text>`).join('')}
    </svg>`;
  }
  const legenda = (itens) => `<div class="gx-leg">${itens.map(([nome, c, tipo]) => `<span><i class="${tipo || ''}" style="${tipo === 'tr' ? `color:${c}` : `background:${c}`}"></i>${esc(nome)}</span>`).join('')}</div>`;

  // datas
  const hojeReal = () => window.DH_HOJE_REAL || HOJE;
  const diasNoMes = (ym) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const somaMes = (ym, k) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1)); return d.toISOString().slice(0, 7); };
  const seletorPeriodo = () => `<select data-f="periodo" data-rr="1" aria-label="Período" style="width:auto;max-width:260px">${periodoOpts().map(([v, n]) => `<option value="${esc(v)}" ${S.f.periodo === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  const num2 = (v, casas = 2) => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: casas });
  const valorCampo = (v) => (v ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
  const seg = (ativo, itens, acao) => `<div class="seg">${itens.map(([k, n]) => `<button type="button" data-a="${acao}" data-k="${k}" aria-pressed="${ativo === k}">${n}</button>`).join('')}</div>`;

  window.dhG = { rosca, barras, linhas, legenda, cor, pct, hojeReal, diasNoMes, somaMes, seletorPeriodo, num2, valorCampo, seg };
})();
