// 6º setor: Performance do digital (em teste, só para as empresas listadas em src/lib/pagina-empresa.ts).
// Lê a planilha exportada do Gerenciador de Anúncios (por dia e por anúncio), os leads com o anúncio de onde vieram
// e as vendas do próprio sistema (cruzadas pelo telefone). Mostra:
//  - as métricas da conta contra o período anterior, o funil e a análise 80/20;
//  - a atribuição por anúncio: o que trouxe a pessoa (primeiro contato) e o que fechou (último contato),
//    para não pausar anúncio que abre a porta das vendas;
//  - gancho, corpo e CTA em porcentagem, com faixa de confiança, e o "Frankenstein" (o melhor de cada parte);
//  - três achados, plano de 7 dias e o que vigiar, no formato do analista de performance.
// O que é importado fica na coleção "performance" (só administrador). Os dados de exemplo ficam só na memória.
(function () {
  const A = window.DH_ACESSO;
  if (A && !A.admin) return;
  if (!window.dhG || typeof DEPTS === 'undefined') return;
  window.DHX = window.DHX || {};
  if (!DHX.performance) DHX.performance = {};
  const pode = () => !A || !!A.admin;

  const css = document.createElement('style');
  css.textContent = `
    :root{--perf:#C2410C} :root[data-theme="dark"]{--perf:#FB8A4C}
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--perf:#FB8A4C} }
    .app[data-dept="performance"],.dlg[data-dept="performance"]{--acc:var(--perf)}
    .dept.d6{--dc:var(--perf)}
    .pf-demo{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px dashed color-mix(in srgb,var(--acc) 55%,transparent);background:color-mix(in srgb,var(--acc) 8%,transparent);border-radius:14px;padding:10px 14px;font-size:13.5px;margin-bottom:14px}
    .pf-veredito{font-size:15px;line-height:1.55;margin:0}
    .pf-veredito b{font-variant-numeric:tabular-nums}
    .pf-tab td,.pf-tab th{white-space:nowrap}
    .pf-tab td.n,.pf-tab th.n{text-align:right;font-variant-numeric:tabular-nums}
    .pf-tab .nome{white-space:normal;min-width:190px;max-width:250px}
    .pf-tab.larga{min-width:900px}
    .pf-cod{display:inline-block;font:700 11px/1 var(--f-body);padding:4px 6px;border-radius:6px;background:var(--surface-3);color:var(--muted);margin:3px 4px 0 0}
    .pf-funil{display:flex;flex-direction:column;gap:8px}
    .pf-funil .l{display:grid;grid-template-columns:150px minmax(0,1fr) 120px;gap:12px;align-items:center;font-size:13.5px}
    .pf-funil .bar{height:26px;border-radius:8px;background:var(--surface-3);position:relative;overflow:hidden}
    .pf-funil .bar i{position:absolute;inset:0 auto 0 0;border-radius:8px;background:color-mix(in srgb,var(--acc) 70%,transparent)}
    .pf-funil .bar span{position:absolute;left:10px;top:50%;transform:translateY(-50%);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg)}
    .pf-funil .tx{font-size:12.5px;color:var(--muted);text-align:right}
    .pf-funil .tx.vaza{color:var(--bad);font-weight:700}
    @media (max-width:700px){ .pf-funil .l{grid-template-columns:96px minmax(0,1fr);} .pf-funil .tx{grid-column:2;text-align:left;margin-top:-4px} }
    .pf-achados{display:flex;flex-direction:column;gap:12px}
    .pf-achado{border:1px solid var(--line);border-radius:16px;padding:14px 16px;background:var(--surface);display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px}
    .pf-achado .nn{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font:800 15px var(--f-body);background:color-mix(in srgb,var(--acc) 15%,transparent);color:var(--acc)}
    .pf-achado h4{margin:2px 0 8px;font-size:15.5px;line-height:1.35}
    .pf-achado dl{margin:0;display:grid;grid-template-columns:120px minmax(0,1fr);gap:4px 12px;font-size:13.5px;line-height:1.45}
    .pf-achado dt{color:var(--muted);font-weight:600}
    .pf-achado dd{margin:0}
    @media (max-width:700px){ .pf-achado dl{grid-template-columns:minmax(0,1fr)} .pf-achado dt{margin-top:6px} }
    .pf-partes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
    @media (max-width:1100px){ .pf-partes{grid-template-columns:minmax(0,1fr)} }
    .pf-parte{border:1px solid var(--line);border-radius:16px;padding:14px;background:var(--surface);display:flex;flex-direction:column;gap:10px;min-width:0}
    .pf-parte h4{margin:0;font-size:15px}
    .pf-parte .sub{font-size:12.5px;color:var(--muted);line-height:1.4}
    .pf-item{display:flex;flex-direction:column;gap:5px;padding:8px 0;border-top:1px solid var(--line)}
    .pf-item .top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
    .pf-item .top b{font-size:13.5px}
    .pf-item .top .v{font:700 16px var(--f-body);font-variant-numeric:tabular-nums}
    .pf-item .tx{font-size:12.5px;color:var(--muted);line-height:1.4;overflow-wrap:anywhere}
    .pf-item .tx button{border:0;background:none;padding:0;color:var(--acc);font:inherit;font-weight:600;cursor:pointer}
    .pf-ic{position:relative;height:10px;border-radius:6px;background:var(--surface-3)}
    .pf-ic i{position:absolute;top:0;bottom:0;border-radius:6px;background:color-mix(in srgb,var(--acc) 30%,transparent)}
    .pf-ic b{position:absolute;top:-3px;width:4px;height:16px;border-radius:3px;background:var(--acc);transform:translateX(-2px)}
    .pf-ic s{position:absolute;top:-3px;width:2px;height:16px;background:var(--faint);transform:translateX(-1px)}
    .pf-frank{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    @media (max-width:900px){ .pf-frank{grid-template-columns:minmax(0,1fr)} }
    .pf-frank > div{border-radius:14px;padding:12px 14px;background:color-mix(in srgb,var(--acc) 8%,transparent);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent);display:flex;flex-direction:column;gap:4px}
    .pf-frank .k{font-size:12px;color:var(--muted);font-weight:700;letter-spacing:.03em;text-transform:uppercase}
    .pf-frank .c{font:800 18px var(--f-body)}
    .pf-frank .t{font-size:13.5px;line-height:1.4}
    .pf-frank .m{font-size:12.5px;color:var(--muted)}
    .pf-nomeado{font:700 15px ui-monospace,Menlo,Consolas,monospace;background:var(--surface-3);border-radius:10px;padding:10px 12px;overflow-wrap:anywhere}
    .pf-passos{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:12px;font-size:14px;line-height:1.55}
    .pf-passos li b{display:block;margin-bottom:2px}
    .pf-passos code,.pf-guia code{font:600 12.5px ui-monospace,Menlo,Consolas,monospace;background:var(--surface-3);padding:2px 6px;border-radius:6px;overflow-wrap:anywhere}
    .pf-ciclo{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;counter-reset:c}
    @media (max-width:900px){ .pf-ciclo{grid-template-columns:repeat(2,minmax(0,1fr))} }
    .pf-ciclo div{border:1px solid var(--line);border-radius:14px;padding:12px;font-size:13px;line-height:1.45;background:var(--surface)}
    .pf-ciclo div b{display:block;font-size:14px;margin-bottom:4px;color:var(--acc)}
    .pf-pre{width:100%;min-height:300px;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace}
    .pf-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:12px;margin-bottom:18px}
    .pf-k{border:1px solid var(--line);border-radius:16px;padding:14px 14px 10px;background:var(--surface);display:flex;flex-direction:column;gap:4px;min-width:0}
    .pf-k .k{font-size:12.5px;color:var(--muted);font-weight:600}
    .pf-k .v{font:800 25px/1.15 var(--f-body);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
    .pf-k .d{font-size:12px;color:var(--muted);display:flex;gap:4px;align-items:center;font-variant-numeric:tabular-nums}
    .pf-k .d b{font-weight:700}
    .pf-k .d.bom b{color:var(--ok)} .pf-k .d.ruim b{color:var(--bad)}
    .pf-k svg{width:100%;height:38px;display:block;margin-top:4px;overflow:visible}
    .pf-k svg path.l{fill:none;stroke:var(--acc);stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
    .pf-k svg path.a{fill:color-mix(in srgb,var(--acc) 14%,transparent);stroke:none}
    .pf-k svg rect{fill:transparent}
    .pf-k svg rect:hover{fill:color-mix(in srgb,var(--fg) 8%,transparent)}
    @media (max-width:640px){ .pf-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px} .pf-k{padding:11px 11px 8px} .pf-k .v{font-size:19px} .pf-k .d{font-size:11px;flex-wrap:wrap} .pf-k svg{height:30px} }
    .pf-mov{display:flex;flex-direction:column;gap:2px}
    .pf-mov > div{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:13.5px}
    .pf-mov .ic{width:28px;height:28px;border-radius:8px;display:grid;place-items:center}
    .pf-mov .ic svg{width:15px;height:15px}
    .pf-mov .sobe .ic{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}
    .pf-mov .desce .ic{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}
    .pf-mov .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pf-mov .nm span{display:block;font-size:12px;color:var(--muted)}
    .pf-mov .pc{font-weight:800;font-variant-numeric:tabular-nums}
    .pf-mov .sobe .pc{color:var(--ok)} .pf-mov .desce .pc{color:var(--bad)}
    .pf-conv{display:flex;flex-direction:column;gap:10px}
    .pf-conv > div{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 62px;gap:10px;align-items:center;font-size:13.5px}
    .pf-conv .nm{display:flex;gap:8px;align-items:center;min-width:0}
    .pf-conv .nm i{width:10px;height:10px;border-radius:3px;flex:0 0 auto}
    .pf-conv .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pf-conv .br{height:10px;border-radius:5px;background:var(--surface-3);overflow:hidden}
    .pf-conv .br b{display:block;height:100%;border-radius:5px;background:var(--acc)}
    .pf-conv .vl{text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
    .pf-rosca .gx-rosca{grid-template-columns:minmax(0,1fr);gap:16px}
    .pf-rosca .gx-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    .pf-prio{display:inline-block;margin-left:6px;vertical-align:2px}
    .pf-cam{display:flex;flex-direction:column;gap:8px}
    .pf-cam div{display:flex;justify-content:space-between;gap:12px;font-size:13.5px;border-bottom:1px solid var(--line);padding-bottom:8px;flex-wrap:wrap}
    .pf-cam .seta{color:var(--acc);font-weight:800;margin:0 4px}
  `;
  document.head.appendChild(css);

  DEPTS.performance = { n: 6, icon: 'trend', nome: 'Performance', etapa: 'Etapa 6 · Digital', user: (A || window.DH_VITRINE || {}).nome || 'Diretoria', papel: 'Diretoria',
    menu: [['pfVisao', 'Visão geral', 'chart'], ['pfAnuncios', 'Anúncios e atribuição', 'target'], ['pfCriativos', 'Gancho, corpo e CTA', 'layers'], ['pfRelatorios', 'Relatórios', 'clipboard'],
      ['pfDados', 'Importar dados', 'upload'], ['pfGuia', 'Como montar', 'doc']] };

  // ======================= utilidades =======================
  const n0 = (v) => Math.round(v || 0).toLocaleString('pt-BR');
  const pc = (v, d = 1) => (isFinite(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: v * 100 < 10 && d ? 1 : 0 }) : '0') + '%';
  const var_ = (v) => (v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%');
  const x2 = (v) => (isFinite(v) ? v.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) : '—');
  const div = (a, b) => (b ? a / b : 0);
  const dia = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10);
  const ddmm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const hoje = () => (window.DH_HOJE_REAL || HOJE).slice(0, 10);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const chaveTel = (tel, nome) => { const d = String(tel || '').replace(/\D/g, ''); return d.length >= 8 ? d.slice(-11).replace(/^0+/, '') : (nome ? 'n:' + String(nome).trim().toLowerCase() : ''); };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const wilson = (k, n) => { if (!n) return [0, 0]; const z = 1.96, p = Math.min(1, k / n), d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)]; };

  // Códigos no nome do anúncio: G = gancho, C = corpo, A (ou CTA) = chamada para ação. Ex.: "G03_C01_A02 · Antes e depois".
  const RX = /(?:^|[^a-z0-9])(cta|g|h|c|a)-?0*(\d{1,3})(?![0-9])/gi;
  function codigos(nome) {
    const r = {}; let m; RX.lastIndex = 0; const s = String(nome || '');
    while ((m = RX.exec(s))) {
      const t = m[1].toLowerCase(), parte = t === 'g' || t === 'h' ? 'gancho' : t === 'c' ? 'corpo' : 'cta';
      if (!r[parte]) r[parte] = (parte === 'gancho' ? 'G' : parte === 'corpo' ? 'C' : 'A') + String(+m[2]).padStart(2, '0');
    }
    return r;
  }

  // ======================= dados de exemplo (só na memória) =======================
  let demoCache = null;
  function demo() {
    if (demoCache && demoCache.fim === dia(hoje(), -1)) return demoCache;
    let seed = 20261226; const r = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const fim = dia(hoje(), -1), ini = dia(fim, -89);
    const PECAS = { G01: 'Olha o antes e depois desse capô', G02: 'O sol do meio-dia está tirando o valor do seu carro', G03: '3 erros que estragam a pintura no lava-rápido', G04: 'Quanto custa proteger um SUV de verdade?',
      C01: 'Serviço sendo feito, do começo ao fim', C02: 'Depoimento do cliente ao lado do carro', C03: 'Especialista explicando a técnica',
      A01: 'Chama no WhatsApp e pede seu orçamento', A02: 'Agende uma avaliação grátis ainda hoje' };
    const HOOK = { G01: 0.24, G02: 0.36, G03: 0.29, G04: 0.17 }, RET = { C01: 0.30, C02: 0.44, C03: 0.26 }, CLK = { A01: 0.026, A02: 0.034 }, LPC = { A01: 0.15, A02: 0.18 };
    const ADS = [
      ['G01_C01_A01 · Antes e depois PPF', 'Topo | Proteção', 32, 0, 'topo'], ['G02_C01_A01 · Sol e pintura', 'Topo | Proteção', 34, 0, 'topo'],
      ['G02_C02_A02 · Remarketing depoimento', 'Remarketing', 18, 0, 'rmk'], ['G03_C03_A01 · Educativo lava-rápido', 'Topo | Educativo', 30, 0, 'edu'],
      ['G03_C02_A01 · Erros + depoimento', 'Topo | Educativo', 26, 30, 'topo'], ['G04_C03_A02 · Preço SUV', 'Topo | Oferta', 28, 0, 'topo'],
      ['G01_C02_A02 · Antes e depois + depoimento', 'Topo | Proteção', 25, 70, 'topo'], ['G04_C01_A01 · Preço SUV serviço', 'Topo | Oferta', 27, 0, 'fraco']];
    const linhas = {}, toques = [], vendas = [], crm = []; let pessoa = 0;
    for (let d = 0; d < 90; d++) {
      const data = dia(ini, d), fds = [0, 6].includes(new Date(data + 'T12:00:00Z').getUTCDay()) ? 0.85 : 1;
      ADS.forEach(([nome, camp, verba, comeca, papel], ai) => {
        if (d < comeca) return;
        const c = codigos(nome), cansa = ai === 1 && d > 74 ? 1 - 0.45 * (d - 74) / 15 : 1;
        const gasto = Math.round(verba * (0.8 + 0.4 * r()) * fds * 100) / 100, cpm = papel === 'rmk' ? 34 + 8 * r() : 18 + 9 * r();
        const imp = Math.round(gasto / cpm * 1000), freq = papel === 'rmk' ? 1.9 + 0.9 * d / 90 : ai === 1 ? 1.1 + 0.5 * Math.max(0, d - 60) / 30 : 1.08 + 0.15 * r();
        const v3s = Math.round(imp * HOOK[c.gancho] * cansa * (0.88 + 0.24 * r())), thru = Math.round(v3s * RET[c.corpo] * (0.9 + 0.2 * r()));
        const cli = Math.round(v3s * CLK[c.cta] * (papel === 'rmk' ? 2.2 : 1) * (0.8 + 0.4 * r())), leads = Math.round(cli * LPC[c.cta] * (papel === 'rmk' ? 1.5 : 1) * (0.75 + 0.5 * r()));
        linhas['pm-' + data + '-' + hash(nome)] = { tipo: 'metrica', data, anuncio: nome, campanha: camp, gasto, imp, alc: Math.round(imp / freq), cli, v3s, thru, leads };
        for (let k = 0; k < leads; k++) {
          if (r() > 0.86) continue; // nem todo lead fica registrado com o anúncio
          const tel = '119' + String(70000000 + ++pessoa).slice(-8), nomeP = 'Cliente ' + pessoa;
          toques.push({ tipo: 'toque', data, tel, nome: nomeP, anuncio: nome });
          if (r() < 0.82) crm.push({ chave: chaveTel(tel), data, etapa: r() < (papel === 'fraco' ? 0.2 : papel === 'edu' ? 0.45 : 0.6) ? 'Tratativa' : '1º Contato', status: 'Andamento', valor: r() < 0.5 ? 2400 : 0 });
          let ultimo = data; const volta = papel !== 'rmk' && r() < (papel === 'edu' ? 0.65 : papel === 'fraco' ? 0.08 : 0.3);
          if (volta) { const d2 = dia(data, 2 + Math.floor(r() * 12)); if (d2 <= fim) { toques.push({ tipo: 'toque', data: d2, tel, nome: nomeP, anuncio: ADS[2][0] }); ultimo = d2; } }
          const pCompra = papel === 'edu' ? (ultimo !== data ? 0.15 : 0.004) : papel === 'rmk' ? 0.05 : papel === 'fraco' ? 0.003 : (ultimo !== data ? 0.05 : 0.018);
          if (r() < pCompra) { const dv = dia(ultimo, 1 + Math.floor(r() * 9)); if (dv <= fim) { const valor = Math.round((900 + r() * 4300) / 10) * 10; vendas.push({ chave: chaveTel(tel), nome: nomeP, data: dv, valor }); crm.push({ chave: chaveTel(tel), data: dv, etapa: 'Fechamento', status: 'Ganho', valor }); } }
        }
      });
    }
    const dados = { ...linhas };
    toques.forEach((t) => { dados['pt-' + hash(t.tel + '|' + t.anuncio + '|' + t.data)] = t; });
    Object.entries(PECAS).forEach(([codigo, texto]) => { dados['pp-' + codigo] = { tipo: 'peca', codigo, texto }; });
    // quebras por posicionamento e por região (por dia, somando todos os anúncios)
    const porDia = {}; Object.values(linhas).forEach((x) => { const t = (porDia[x.data] = porDia[x.data] || { gasto: 0, imp: 0, cli: 0, leads: 0 }); t.gasto += x.gasto; t.imp += x.imp; t.cli += x.cli; t.leads += x.leads; });
    const POS = [['Instagram · Feed', 0.34, 1, 1.05], ['Instagram · Reels', 0.3, 1.1, 1.15], ['Instagram · Stories', 0.18, 0.8, 0.8], ['Facebook · Feed', 0.12, 0.9, 0.85], ['Audience Network', 0.06, 3.2, 0]];
    const REG = [['São Paulo (capital)', 0.55, 1, 1.1], ['Grande São Paulo', 0.3, 0.95, 0.95], ['Interior de SP', 0.15, 0.9, 0.6]];
    Object.entries(porDia).forEach(([data, t]) => [['posicionamento', POS], ['regiao', REG]].forEach(([dim, L]) => L.forEach(([valor, part, fCli, fLead]) => {
      const imp = Math.round(t.imp * part), cli = Math.round(t.cli * part * fCli);
      dados['pq-' + dim + '-' + data + '-' + hash(valor)] = { tipo: 'quebra', dim, valor, data, anuncio: '', gasto: Math.round(t.gasto * part * 100) / 100, imp, cli, leads: Math.round(t.leads * part * fLead * (0.85 + 0.3 * r())) };
    })));
    demoCache = { fim, dados, vendas, crm };
    return demoCache;
  }

  // ======================= leitura dos dados =======================
  const temReal = () => Object.values(DHX.performance || {}).some((x) => x && x.tipo === 'metrica');
  // Sem dados próprios, a tela abre com o exemplo (com a faixa avisando). Quem clicar em "Voltar aos meus dados" decide.
  const auto = () => { if (S.pfEscolha == null) S.pfDemo = !temReal(); };
  const fonte = () => (S.pfDemo ? demo().dados : DHX.performance);
  // Anúncios marcados como teste interno ficam fora de todas as contas (limpar antes de calcular).
  const ignorados = () => new Set((((S.pfDemo ? demo().dados : DHX.performance).cfg || {}).ignorar) || []);
  const lista = (tipo) => { const ig = ignorados(); return Object.values(fonte()).filter((x) => x && x.tipo === tipo && !(ig.size && x.anuncio && ig.has(x.anuncio))); };
  function crm() {
    if (S.pfDemo) return demo().crm;
    return DB.filter((r) => r.data).map((r) => ({ chave: chaveTel((r.cliente || {}).tel, (r.cliente || {}).nome), data: r.data.slice(0, 10), etapa: r.etapa || '', status: r.status, valor: total(r) })).filter((x) => x.chave);
  }
  // O que foi pago de anúncio no Contas a pagar, para conferir com o gasto do Gerenciador.
  function pagoAnuncios(ini, fim) {
    if (S.pfDemo) return null;
    const L = typeof dhPG === 'function' ? dhPG() : (typeof PAGAR !== 'undefined' ? PAGAR : []);
    const it = (L || []).filter((c) => c && c.venc >= ini && c.venc <= fim && /an[uú]nc|tr[aá]fego|meta ads|facebook|instagram|google ads|impulsion/i.test((c.desc || '') + ' ' + (c.forn || '') + ' ' + (c.cat || '')));
    return it.length ? it.reduce((t, c) => t + (+c.valor || 0), 0) : null;
  }
  const pecaTxt = (cod) => { const p = fonte()['pp-' + cod]; return p && p.texto ? p.texto : ''; };
  function vendasCRM() {
    if (S.pfDemo) return demo().vendas;
    return DB.filter((r) => r.status === 'Ganho' && r.data).map((r) => ({ chave: chaveTel((r.cliente || {}).tel, (r.cliente || {}).nome), nome: (r.cliente || {}).nome || '', data: r.data.slice(0, 10), valor: total(r) })).filter((v) => v.chave);
  }

  const soma = (rows) => {
    const t = { gasto: 0, imp: 0, alc: 0, cli: 0, v3s: 0, thru: 0, leads: 0, dias: new Set() };
    rows.forEach((x) => { t.gasto += +x.gasto || 0; t.imp += +x.imp || 0; t.alc += +x.alc || 0; t.cli += +x.cli || 0; t.v3s += +x.v3s || 0; t.thru += +x.thru || 0; t.leads += +x.leads || 0; t.dias.add(x.data); });
    t.cpm = div(t.gasto, t.imp) * 1000; t.ctr = div(t.cli, t.imp); t.cpc = div(t.gasto, t.cli); t.cpl = div(t.gasto, t.leads); t.freq = div(t.imp, t.alc);
    t.hook = div(t.v3s, t.imp); t.ret = div(t.thru, t.v3s); t.lpc = div(t.leads, t.cli); t.nd = t.dias.size;
    return t;
  };

  // Atribuição: para cada venda do período, os anúncios por onde a pessoa passou nos 180 dias antes de comprar.
  function atribuir(ini, fim) {
    const porPessoa = new Map();
    lista('toque').forEach((t) => { const k = chaveTel(t.tel, t.nome); if (!k || !t.data) return; if (!porPessoa.has(k)) porPessoa.set(k, []); porPessoa.get(k).push(t); });
    porPessoa.forEach((l) => l.sort((a, b) => (a.data < b.data ? -1 : 1)));
    const ad = {}, caminhos = {}, porDia = {}; let vendas = 0, receita = 0;
    const de = (nome) => (ad[nome] = ad[nome] || { v1: 0, r1: 0, vU: 0, rU: 0, vL: 0, rL: 0, ps: new Set() });
    porPessoa.forEach((l, k) => l.forEach((t) => { if (t.data >= ini && t.data <= fim) de(t.anuncio).ps.add(k); }));
    vendasCRM().forEach((v) => {
      if (v.data < ini || v.data > fim) return;
      const l = (porPessoa.get(v.chave) || []).filter((t) => t.data <= v.data && t.data >= dia(v.data, -180));
      if (!l.length) return;
      vendas++; receita += v.valor; const pd = (porDia[v.data] = porDia[v.data] || { n: 0, r: 0 }); pd.n++; pd.r += v.valor;
      const p = de(l[0].anuncio), u = de(l[l.length - 1].anuncio), dist = [...new Set(l.map((t) => t.anuncio))];
      p.v1++; p.r1 += v.valor; u.vU++; u.rU += v.valor;
      dist.forEach((n) => { const x = de(n); x.vL += 1 / dist.length; x.rL += v.valor / dist.length; });
      const cam = dist.slice(0, 3).join('  →  ');
      caminhos[cam] = caminhos[cam] || { cam: dist.slice(0, 3), n: 0, r: 0 }; caminhos[cam].n++; caminhos[cam].r += v.valor;
    });
    return { ad, vendas, receita, porDia, caminhos: Object.values(caminhos).sort((a, b) => b.n - a.n), pessoas: porPessoa.size };
  }

  function periodo() {
    const n = +(S.f.pfJan || 30), fim = dia(hoje(), -1), ini = dia(fim, -(n - 1)); // o dia de hoje nunca entra: ainda não fechou
    return { n, ini, fim, aIni: dia(ini, -n), aFim: dia(ini, -1) };
  }

  function analisar() {
    const P = periodo(), todas = lista('metrica');
    const rows = todas.filter((x) => x.data >= P.ini && x.data <= P.fim), ant = todas.filter((x) => x.data >= P.aIni && x.data <= P.aFim);
    const T = soma(rows), Ta = soma(ant), at = atribuir(P.ini, P.fim), atA = atribuir(P.aIni, P.aFim);
    const g = {}; rows.forEach((x) => (g[x.anuncio] = g[x.anuncio] || []).push(x));
    const nomes = new Set([...Object.keys(g), ...Object.keys(at.ad)]);
    const ads = [...nomes].map((nome) => {
      const s = soma(g[nome] || []), a = at.ad[nome] || { v1: 0, r1: 0, vU: 0, rU: 0, vL: 0, rL: 0, ps: new Set() };
      const ult7 = soma((g[nome] || []).filter((x) => x.data > dia(P.fim, -7))), ant7 = soma(todas.filter((x) => x.anuncio === nome && x.data <= dia(P.fim, -7) && x.data > dia(P.fim, -14)));
      return { nome, cod: codigos(nome), campanha: ((g[nome] || [])[0] || {}).campanha || '', ...s, ...a, nLeadsR: a.ps.size, ult7, ant7 };
    });
    const fc = funilCRM(P.ini, P.fim);
    ads.forEach((a) => { const q = fc.porAd[a.nome]; a.crmN = q ? q.n : 0; a.crmQ = q ? q.q : 0; });
    return { P, rows, T, Ta, at, atA, ads, temDados: todas.length > 0, todas, fc, fcA: funilCRM(P.aIni, P.aFim), pago: pagoAnuncios(P.ini, P.fim) };
  }

  // Abre a porta: muitas vendas começam nele, poucas fecham nele, e pelo último clique ele pareceria fraco.
  const abrePorta = (a, roasConta) => a.v1 >= 2 && a.v1 >= 2 * Math.max(1, a.vU) && a.gasto > 0 && div(a.rU, a.gasto) < roasConta * 0.7 && div(a.r1, a.gasto) >= roasConta * 0.7;
  const receitaModelo = (a, m) => (m === 'ultimo' ? a.rU : m === 'dividido' ? a.rL : a.r1);
  const vendasModelo = (a, m) => (m === 'ultimo' ? a.vU : m === 'dividido' ? a.vL : a.v1);

  // ======================= 80/20, achados, plano =======================
  function oitentaVinte(Z) {
    const ads = Z.ads.filter((a) => a.gasto > 0);
    if (ads.length < 3) return null;
    const k = Math.max(1, Math.ceil(ads.length * 0.2)), totL = ads.reduce((t, a) => t + a.leads, 0), totG = ads.reduce((t, a) => t + a.gasto, 0);
    const topo = [...ads].sort((a, b) => b.leads - a.leads).slice(0, k);
    const fundo = [...ads].sort((a, b) => (b.leads ? b.cpl : Infinity) - (a.leads ? a.cpl : Infinity) || b.gasto - a.gasto).slice(0, k);
    const gF = fundo.reduce((t, a) => t + a.gasto, 0), lF = fundo.reduce((t, a) => t + a.leads, 0);
    return { k, n: ads.length, topo, fundo, partL: div(topo.reduce((t, a) => t + a.leads, 0), totL), partG: div(topo.reduce((t, a) => t + a.gasto, 0), totG),
      gF, lF, cplAntes: div(totG, totL), cplDepois: div(totG - gF, totL - lF), vendasFundo: fundo.reduce((t, a) => t + a.v1 + a.vU, 0) };
  }

  // Remarketing fala com quem já conhece a empresa: as taxas saem sempre mais altas e distorcem a comparação das peças.
  const quente = (x) => /remarketing|retarget|rmk|p[uú]blico quente/i.test((x.campanha || '') + ' ' + (x.conjunto || '') + ' ' + (x.anuncio || x.nome || ''));
  function partes(Z) {
    const R = { gancho: {}, corpo: {}, cta: {} };
    Z.rows.filter((x) => !quente(x)).forEach((x) => { const c = codigos(x.anuncio); ['gancho', 'corpo', 'cta'].forEach((p) => { if (c[p]) (R[p][c[p]] = R[p][c[p]] || []).push(x); }); });
    const T = soma(Z.rows.filter((x) => !quente(x))), video = T.v3s > 0;
    const def = {
      gancho: { k: (s) => (video ? s.v3s : s.cli), n: (s) => s.imp, min: 1000, media: video ? T.hook : T.ctr, nome: video ? 'prendem nos 3 primeiros segundos' : 'clicam (sem dado de vídeo)', amostra: (s) => `${n0(s.imp)} impressões` },
      corpo: { k: (s) => s.thru, n: (s) => s.v3s, min: 300, media: T.ret, nome: 'dos que ficaram 3s assistem até o fim (ThruPlay)', amostra: (s) => `${n0(s.v3s)} views de 3s` },
      cta: { k: (s) => s.cli, n: (s) => (video ? s.v3s : s.imp), min: 50, media: video ? div(T.cli, T.v3s) : T.ctr, nome: video ? 'dos que assistiram clicam' : 'clicam', amostra: (s) => `${n0(s.cli)} cliques · CPL ${s.leads ? fmt(s.cpl) : '—'}`, minK: true },
    };
    const out = {};
    ['gancho', 'corpo', 'cta'].forEach((p) => {
      const d = def[p];
      const it = Object.entries(R[p]).map(([cod, rows]) => {
        const s = soma(rows), k = d.k(s), n = d.n(s), [lo, hi] = wilson(k, n);
        const ok = d.minK ? s.cli >= d.min && s.nd >= 3 : n >= d.min && s.nd >= 3;
        return { cod, s, k, n, p: div(k, n), lo, hi, ok, ads: new Set(rows.map((x) => x.anuncio)).size, amostra: d.amostra(s) };
      }).filter((x) => x.n > 0).sort((a, b) => b.ok - a.ok || b.p - a.p);
      const v = it.filter((x) => x.ok);
      if (v[0]) v[0].estado = v[1] ? (v[0].lo > v[1].hi ? 'vence' : 'empate') : 'unico';
      out[p] = { itens: it, def: d, melhor: v[0] || null, segundo: v[1] || null };
    });
    out.video = video; out.fora = new Set(Z.rows.filter(quente).map((x) => x.anuncio)).size;
    return out;
  }

  function achados(Z, oit, pt) {
    const L = [], T = Z.T, Ta = Z.Ta, cplM = T.cpl;
    if (!Z.rows.length) return L;
    if (T.nd < 7) L.push({ s: 100, t: 'Ainda é pouco dado para decidir', o: `Só ${T.nd} dia${T.nd === 1 ? '' : 's'} com dados neste período.`, p: 'Janela curta é ruído: um dia bom ou ruim muda tudo.', a: 'Importar pelo menos 7 dias fechados antes de pausar ou escalar qualquer coisa.', ok: false });
    if (T.leads > 0 && Z.at.pessoas === 0) L.push({ s: 88, t: 'Não dá para saber qual anúncio vende', o: `A plataforma contou ${n0(T.leads)} leads, mas nenhum foi registrado com o anúncio de onde veio.`, p: 'Sem isso, o anúncio que traz a pessoa e o que fecha a venda parecem iguais, e dá para pausar o anúncio errado.', a: 'Registrar o anúncio de cada lead (código na mensagem do WhatsApp ou utm_content). Veja "Como montar", passo 3.', ok: false });
    else if (T.leads > 0 && Z.at.ad && div(T.leads, Object.values(Z.at.ad).reduce((t, a) => t + a.ps.size, 0)) > 3.5) L.push({ s: 86, t: 'A plataforma conta muito mais leads do que chegam', o: `Gerenciador: ${n0(T.leads)} leads. Registrados aqui: ${n0(Object.values(Z.at.ad).reduce((t, a) => t + a.ps.size, 0))}.`, p: 'Acima de 3,5 vezes é rastreio quebrado: nenhum corte deve ser feito com esse número.', a: 'Conferir o pixel ou a mensagem do WhatsApp antes de mexer em verba.', ok: false });
    if (Z.pago != null && T.gasto > 0 && Math.abs(T.gasto / Z.pago - 1) > 0.15) L.push({ s: 78, t: 'O gasto do Gerenciador não bate com o que foi pago', o: `Gerenciador: ${fmt(T.gasto)}. Contas a pagar (anúncios, mesmo período): ${fmt(Z.pago)}.`, p: 'Resultado fechado com o gasto errado engana o CPL e o ROAS.', a: 'Reconciliar o gasto do Gerenciador com a fatura antes de fechar o resultado.', ok: false });
    const qM = div(Z.fc.qual, Z.fc.chegou), ruim = Z.ads.filter((a) => a.crmN >= 10 && qM && div(a.crmQ, a.crmN) < qM * 0.6).sort((a, b) => div(a.crmQ, a.crmN) - div(b.crmQ, b.crmN))[0];
    if (ruim) L.push({ s: 58, t: `“${ruim.nome}” traz lead, mas lead ruim`, o: `Só ${pc(div(ruim.crmQ, ruim.crmN), 0)} dos leads dele passaram do primeiro contato no CRM, contra ${pc(qM, 0)} na média.`, p: 'CPL baixo com lead ruim é dinheiro gasto em conversa que não vira orçamento.', a: 'Filtrar o público: deixar claro no anúncio o serviço e a faixa de preço.', ok: false });
    const roasConta = div(Z.at.receita, T.gasto), abre = Z.ads.filter((a) => abrePorta(a, roasConta)).sort((a, b) => (b.r1 - b.rU) - (a.r1 - a.rU))[0];
    if (abre) L.push({ s: 80 + abre.v1, t: `“${abre.nome}” abre a porta das vendas`, o: `${n0(abre.v1)} vendas (${fmt(abre.r1)}) começaram neste anúncio, mas só ${n0(abre.vU)} fecharam nele. As outras fecharam em outro anúncio.`, p: `Pelo último clique o retorno dele é ${x2(div(abre.rU, abre.gasto))} (a conta faz ${x2(roasConta)}) e ele seria pausado. Pelo primeiro contato é ${x2(div(abre.r1, abre.gasto))}: cortar fecha a porta de quem depois compra.`, a: 'Não pausar. Medir este anúncio pelo primeiro contato e manter a verba.', ok: false });
    if (oit && oit.gF >= T.gasto * 0.08 && oit.vendasFundo === 0 && oit.lF < T.leads * 0.12) L.push({ s: 70, t: `${oit.k} anúncio${oit.k > 1 ? 's' : ''} puxa${oit.k > 1 ? 'm' : ''} a média para baixo`, o: `${oit.fundo.map((a) => '“' + a.nome + '”').join(', ')}: ${fmt(oit.gF)} gastos, ${n0(oit.lF)} leads${oit.lF ? ' a ' + fmt(div(oit.gF, oit.lF)) + ' cada' : ''} e nenhuma venda rastreada.`, p: `Cortando, o CPL da conta vai de ${fmt(oit.cplAntes)} para cerca de ${fmt(oit.cplDepois)} e sobram ${fmt(oit.gF / Z.P.n * 30)} por mês para os que funcionam.`, a: 'Pausar e passar a verba para o melhor anúncio (precisa do seu OK).', ok: true });
    const cans = Z.ads.filter((a) => a.ult7.imp >= 1500 && a.ant7.imp >= 1500).map((a) => ({ a, q: Math.min(div(a.ult7.ctr, a.ant7.ctr), a.ult7.v3s && a.ant7.v3s ? div(a.ult7.hook, a.ant7.hook) : 9) - 1 })).filter((x) => x.q <= -0.2).sort((x, y) => x.q - y.q)[0];
    if (cans) L.push({ s: 60 - cans.q * 40, t: `“${cans.a.nome}” está cansando`, o: `Nos últimos 7 dias ${cans.a.ult7.v3s ? `o gancho prendeu ${pc(cans.a.ult7.hook)} (eram ${pc(cans.a.ant7.hook)})` : `o CTR foi ${pc(cans.a.ult7.ctr, 2)} (era ${pc(cans.a.ant7.ctr, 2)})`}: ${var_(cans.q)}.${cans.a.ult7.freq > cans.a.ant7.freq * 1.1 ? ` A frequência subiu para ${x2(cans.a.ult7.freq)}.` : ''}`, p: 'Criativo cansado encarece o lead semana a semana, mesmo sem mudar nada na conta.', a: 'Trocar só o gancho (mesmo corpo e CTA) por um novo no mesmo ângulo. Não mexer no conjunto.', ok: false });
    const sat = Z.ads.filter((a) => a.freq > 2.5 && a.imp > 1000).sort((a, b) => b.freq - a.freq)[0];
    if (sat) L.push({ s: 55, t: `Público cansado em “${sat.nome}”`, o: `Frequência ${x2(sat.freq)}: cada pessoa viu o anúncio mais de 2,5 vezes${Z.rows.length > Z.ads.length ? ' por dia' : ''}.`, p: 'Acima de 2,5 o público satura: o custo sobe e o resultado cai.', a: 'Ampliar o público ou renovar o criativo deste conjunto.', ok: false });
    const dCpl = Ta.cpl && T.cpl ? T.cpl / Ta.cpl - 1 : null;
    if (dCpl != null && dCpl >= 0.15 && T.leads >= 20) L.push({ s: 50, t: 'O lead ficou mais caro', o: `CPL ${fmt(T.cpl)}, contra ${fmt(Ta.cpl)} no período anterior (${var_(dCpl)}).`, p: `No ritmo de gasto atual, são ${n0(Math.max(0, div(T.gasto, Ta.cpl) - T.leads))} leads a menos no período.`, a: 'Abrir por posicionamento e por anúncio para achar onde subiu; trocar o que cansou.', ok: false });
    if (dCpl != null && dCpl <= -0.15 && T.leads >= 20) L.push({ s: 35, t: 'O lead ficou mais barato', o: `CPL ${fmt(T.cpl)}, contra ${fmt(Ta.cpl)} no período anterior (${var_(dCpl)}).`, p: 'É hora de colocar mais verba no que está funcionando, sem quebrar o aprendizado.', a: 'Escalar devagar: +20% de verba a cada 3 dias no anúncio campeão (precisa do seu OK).', ok: true });
    if (pt.gancho.melhor && pt.gancho.melhor.estado === 'vence' && pt.gancho.melhor.p > pt.gancho.def.media * 1.15) {
      const g = pt.gancho.melhor, c = pt.corpo.melhor, a = pt.cta.melhor;
      L.push({ s: 45, t: `O gancho ${g.cod} é o que mais prende`, o: `${pc(g.p)} das pessoas ${pt.gancho.def.nome}, contra ${pc(pt.gancho.def.media)} na média da conta.`, p: 'O gancho decide quem fica para ver o resto. Juntar o melhor gancho com o melhor corpo e CTA tende a baixar o custo por lead.', a: `Subir o Frankenstein ${[g.cod, c && c.cod, a && a.cod].filter(Boolean).join('_')} e comparar com o campeão atual.`, ok: false });
    }
    return L.sort((a, b) => b.s - a.s).slice(0, 3);
  }

  function plano(Z, ach, pt) {
    const fr = [pt.gancho.melhor, pt.corpo.melhor, pt.cta.melhor].filter(Boolean).map((x) => x.cod).join('_');
    const a = (i) => (ach[i] ? ach[i].a : '');
    return [
      ['Dia 1', 'Conferir os dados: gasto do Gerenciador contra a fatura, tirar testes internos e leads sem contato.' + (a(0) ? ' ' + a(0) : ''), 'Decidir com número certo'],
      ['Dia 2', a(1) || 'Abrir os resultados por posicionamento e por região para ver onde o dinheiro rende.', ach[1] ? 'Corrige o 2º achado' : 'Acha onde cortar'],
      ['Dia 3', fr ? `Subir o Frankenstein ${fr} e mais 2 variações de gancho, com verba igual.` : 'Nomear todos os anúncios no padrão G##_C##_A## para medir cada parte.', fr ? 'Novo campeão em teste' : 'Habilita a análise de criativos'],
      ['Dia 4 e 5', (a(2) && !/Frankenstein/.test(a(2)) ? a(2) + ' ' : '') + 'Não mexer nos conjuntos novos (fase de aprendizado). Só acompanhar o gasto do dia.', 'Evita reiniciar o aprendizado'],
      ['Dia 6', 'Ler as peças novas: só comparar com 3 dias ou 50 cliques. Faixas encostadas = empate técnico, segue rodando.', 'Decisão sem ruído'],
      ['Dia 7', 'Importar a semana aqui e decidir: matar, guardar ou escalar. Anúncio que abre a porta não se mata.', 'Fecha o ciclo da semana'],
    ];
  }

  // Do anúncio à venda: quem entrou por anúncio no período, quantos chegaram ao CRM, viraram lead qualificado,
  // receberam orçamento e compraram (cruzado pelo telefone). É o que fica ao lado do CPL.
  function funilCRM(ini, fim) {
    const pessoas = new Map();
    lista('toque').forEach((t) => { if (t.data < ini || t.data > fim) return; const k = chaveTel(t.tel, t.nome); if (!k) return; const v = pessoas.get(k); if (!v || t.data < v.d) pessoas.set(k, { d: t.data, ad: t.anuncio }); });
    const porK = new Map(); crm().forEach((c) => { if (!porK.has(c.chave)) porK.set(c.chave, []); porK.get(c.chave).push(c); });
    const r = { pessoas: pessoas.size, chegou: 0, qual: 0, orc: 0, venda: 0, porAd: {}, porDia: {} };
    pessoas.forEach((v, k) => {
      const a = (r.porAd[v.ad] = r.porAd[v.ad] || { n: 0, q: 0 }); a.n++;
      const l = (porK.get(k) || []).filter((c) => c.data >= dia(v.d, -3)); if (!l.length) return;
      r.chegou++; r.porDia[v.d] = (r.porDia[v.d] || 0) + 1;
      const q = l.some((c) => c.status === 'Ganho' || (c.etapa && !['1º Contato', 'Sem veículo'].includes(c.etapa)));
      if (q) { r.qual++; a.q++; }
      if (l.some((c) => c.valor > 0)) r.orc++;
      if (l.some((c) => c.status === 'Ganho')) r.venda++;
    });
    return r;
  }

  // Tendência semana a semana (12 semanas fechadas), pontos de virada e para onde vai em 14 e 30 dias.
  function tendencia(Z) {
    const W = [];
    for (let w = 11; w >= 0; w--) { const f = dia(Z.P.fim, -7 * w), i = dia(f, -6); W.push({ i, f, ...soma(Z.todas.filter((x) => x.data >= i && x.data <= f)) }); }
    while (W.length && !W[0].gasto) W.shift();
    const ok = W.filter((x) => x.leads > 0);
    const viradas = [];
    W.forEach((x, k) => { if (k < 2 || !x.leads) return; const base = [W[k - 1], W[k - 2]].filter((y) => y.leads); if (base.length < 2) return; const m = div(base.reduce((t, y) => t + y.cpl, 0), base.length), ch = div(x.cpl, m) - 1; if (Math.abs(ch) >= 0.25) viradas.push({ w: x, ch }); });
    let proj = null;
    const ult = ok.slice(-8);
    if (ult.length >= 4) {
      const reg = (ys) => { const n = ys.length, mx = (n - 1) / 2, my = ys.reduce((t, v) => t + v, 0) / n; const b = ys.reduce((t, v, i) => t + (i - mx) * (v - my), 0) / ys.reduce((t, v, i) => t + (i - mx) ** 2, 0); return (h) => Math.max(0, my + b * (n - 1 - mx + h)); };
      const fc = reg(ult.map((x) => x.cpl)), fl = reg(ult.map((x) => x.leads));
      proj = { cpl14: fc(2), cpl30: fc(4.3), leads30: fl(1) + fl(2) + fl(3) + fl(4) * 1.3, cplAgora: ult[ult.length - 1].cpl };
    }
    return { W, viradas, proj };
  }

  // Média por dia da semana no período.
  function diasSemana(Z) {
    const N = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], g = N.map(() => ({ g: 0, l: 0, d: new Set() }));
    Z.rows.forEach((x) => { const k = new Date(x.data + 'T12:00:00Z').getUTCDay(); g[k].g += +x.gasto || 0; g[k].l += +x.leads || 0; g[k].d.add(x.data); });
    return [1, 2, 3, 4, 5, 6, 0].map((k) => ({ n: N[k], leads: div(g[k].l, g[k].d.size), cpl: div(g[k].g, g[k].l), dias: g[k].d.size }));
  }

  // Quebras por posicionamento e por região (planilha exportada com o detalhamento).
  function quebras(P, dim) {
    const g = {};
    Object.values(fonte()).forEach((x) => { if (x && x.tipo === 'quebra' && x.dim === dim && x.data >= P.ini && x.data <= P.fim) (g[x.valor] = g[x.valor] || []).push(x); });
    const L = Object.entries(g).map(([valor, rows]) => ({ valor, ...soma(rows) })).sort((a, b) => b.gasto - a.gasto);
    const T = soma(L.map((x) => ({ gasto: x.gasto, imp: x.imp, cli: x.cli, leads: x.leads, data: '' })));
    return { L, T };
  }

  // Leitura de cada anúncio pela combinação dos números (método da casa).
  function diagnostico(a, M) {
    if (a.imp < 1000 || a.nd < 3) return ['neu', 'Amostra pequena: não mexer ainda (menos de 1.000 impressões ou 3 dias)'];
    const temV = a.v3s > 0 && M.hook > 0;
    if (temV && a.hook < M.hook * 0.85) return ['bad', 'Gancho baixo: troque a abertura (os 3 primeiros segundos)'];
    if (temV && a.hook >= M.hook * 1.1 && M.ret && a.ret < M.ret * 0.85) return ['warn', 'Gancho alto e retenção baixa: antecipe o problema ou o resultado logo depois da abertura'];
    if ((!temV || a.ret >= M.ret * 0.95) && a.ctr < M.ctr * 0.85) return ['warn', 'Retenção boa e CTR baixo: falta prova ou o CTA está fraco'];
    if (a.ctr >= M.ctr && a.leads && a.cpl > M.cpl * 1.2) return ['warn', 'CTR bom e CPL ruim: o problema é depois do clique (página ou atendimento no WhatsApp)'];
    if (a.crmN >= 10 && M.qual && div(a.crmQ, a.crmN) < M.qual * 0.7) return ['warn', 'Traz lead, mas lead ruim: filtre o público (deixe claro serviço e faixa de preço)'];
    return ['ok', 'Sem problema claro: manter'];
  }

  // O que não deu para ler vira achado (ponto cego), nunca "nada mudou".
  function pontosCegos(Z) {
    const L = [];
    if (Z.T.leads > 0 && Z.at.pessoas === 0) L.push('Leads sem o anúncio de origem: não dá para saber qual anúncio vende.');
    if (Z.at.pessoas > 0 && Z.fc.chegou === 0) L.push('Leads do anúncio não foram encontrados no CRM pelo telefone: confira se o WhatsApp é o mesmo.');
    if (!quebras(Z.P, 'posicionamento').L.length) L.push('Sem quebra por posicionamento: Audience Network e Stories podem estar gastando sem trazer lead.');
    if (!quebras(Z.P, 'regiao').L.length) L.push('Sem quebra por região: não dá para ver qual praça rende mais.');
    if (Z.rows.length && !Z.T.v3s) L.push('Sem dado de vídeo (views de 3s e ThruPlay): gancho e corpo não foram lidos.');
    if (!S.pfDemo && Z.pago == null) L.push('Gasto do Gerenciador não conferido com a fatura (nenhum pagamento de anúncio no Contas a pagar do período).');
    return L;
  }

  function montarRelatorio() {
    const Z = analisar(), T = Z.T, Ta = Z.Ta, oit = oitentaVinte(Z), pt = partes(Z), ach = achados(Z, oit, pt), cegos = pontosCegos(Z);
    const roas = div(Z.at.receita, T.gasto), dCpl = Ta.cpl && T.cpl ? T.cpl / Ta.cpl - 1 : null, cplQ = div(T.gasto, Z.fc.qual);
    const roasA = div(Z.atA.receita, Ta.gasto), dRoas = roasA && roas ? roas / roasA - 1 : null;
    const mov = (d, sobe, desce) => (d == null ? 'sem base para comparar' : Math.abs(d) < 0.1 ? 'estável' : (d > 0 ? sobe : desce) + ' ' + var_(Math.abs(d)).replace('+', ''));
    const veredito = `${T.leads ? `Lead a ${fmt(T.cpl)} (${mov(dCpl, 'mais caro', 'mais barato')})` : 'Sem leads no período'}${Z.at.vendas ? ` e retorno de ${x2(roas)} por real investido (${mov(dRoas, 'subiu', 'caiu')})` : ''}.${ach[0] ? ' O principal: ' + ach[0].t.replace(/[“”]/g, '"') + '.' : ''}`;
    const numeros = [
      ['Custo por lead', T.leads ? fmt(T.cpl) : '—', dCpl == null ? '' : var_(dCpl)],
      Z.fc.qual ? ['Custo por lead qualificado', fmt(cplQ), Z.fcA.qual && Ta.gasto ? var_(cplQ / div(Ta.gasto, Z.fcA.qual) - 1) : ''] : ['Investimento', fmt(T.gasto), Ta.gasto ? var_(T.gasto / Ta.gasto - 1) : ''],
      Z.at.vendas ? ['ROAS', x2(roas), Z.atA.vendas && Ta.gasto ? var_(roas / div(Z.atA.receita, Ta.gasto) - 1) : ''] : ['Leads', n0(T.leads), Ta.leads ? var_(T.leads / Ta.leads - 1) : ''],
    ];
    return { tipo: 'relatorio', data: hoje(), janela: Z.P.n, de: Z.P.ini, ate: Z.P.fim, veredito, numeros, acoes: ach.map((x) => ({ t: x.a, ok: !!x.ok })), cego: cegos[0] || 'Nenhum: tudo o que a tela mede foi lido.', naoLido: cegos.slice(1),
      kpi: { gasto: T.gasto, leads: T.leads, cpl: T.cpl, vendas: Z.at.vendas, roas, qual: Z.fc.qual } };
  }

  // ======================= gráficos simples =======================
  const passoBonito = (mx) => { const b = mx / 4, p = Math.pow(10, Math.floor(Math.log10(b || 1))), f = b / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  function grafico(tipo, rot, vals, fx, nomeAria) {
    const W = 640, H = 210, pl = 62, pr = 12, pt = 12, pb = 30, n = vals.length;
    const mx = Math.max(0, ...vals.filter((v) => v != null)), st = passoBonito(mx || 1), top = Math.max(st, Math.ceil(mx / st) * st);
    const bw = (W - pl - pr) / Math.max(1, n), x = (i) => (tipo === 'b' ? pl + bw * (i + 0.5) : pl + (W - pl - pr) * (n <= 1 ? 0.5 : i / (n - 1))), y = (v) => pt + (H - pt - pb) * (1 - v / top);
    const ticks = []; for (let t = 0; t <= top + st / 2; t += st) ticks.push(t);
    const each = Math.max(1, Math.ceil(n / 8));
    let corpo = '';
    if (tipo === 'b') corpo = vals.map((v, i) => (v ? `<rect x="${(x(i) - bw * 0.36).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(bw * 0.72).toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" rx="2" fill="var(--acc)" opacity=".75"><title>${rot[i]}: ${fx(v)}</title></rect>` : '')).join('');
    else { let d = '', ab = false; vals.forEach((v, i) => { if (v == null) { ab = false; return; } d += (ab ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; ab = true; }); corpo = `<path d="${d}" class="ln"/>` + vals.map((v, i) => (v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="7" fill="transparent"><title>${rot[i]}: ${fx(v)}</title></circle>`)).join(''); }
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(nomeAria)}">
      ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${pl - 8}" y="${y(t) + 4}" class="ax" text-anchor="end">${fx(t, true)}</text>`).join('')}
      ${corpo}
      ${rot.map((r, i) => ((i % each === 0 && n - 1 - i >= Math.ceil(each * 0.7)) || i === n - 1 ? `<text x="${x(i)}" y="${H - 9}" class="ax mo" text-anchor="${i === n - 1 && n > 1 ? 'end' : 'middle'}">${r}</text>` : '')).join('')}
    </svg>`;
  }

  // Cor de cada anúncio: segue o anúncio (ordem fixa pelo gasto em todo o histórico), não o ranking do período.
  function coresAds() {
    const g = {}; lista('metrica').forEach((x) => { g[x.anuncio] = (g[x.anuncio] || 0) + (+x.gasto || 0); });
    const ordem = Object.keys(g).sort((a, b) => g[b] - g[a] || (a < b ? -1 : 1)), m = {};
    ordem.forEach((n, i) => { m[n] = i < 6 ? dhG.cor(i) : null; });
    return m;
  }
  const curto = (nome) => { const t = String(nome || '').split(' · '); return t.length > 1 ? t.slice(1).join(' · ') : String(nome || ''); };
  // Minigráfico do cartão: linha de 2px com área clara; passar o mouse mostra o dia.
  function spark(vals, rot, fx) {
    const ok = vals.map((v) => (v == null || !isFinite(v) ? null : v)), xs = ok.filter((v) => v != null);
    if (xs.length < 2) return '<svg viewBox="0 0 200 40" aria-hidden="true"></svg>';
    const mn = Math.min(...xs), mx = Math.max(...xs), n = ok.length, X = (i) => (n === 1 ? 100 : (i / (n - 1)) * 200), Y = (v) => 36 - (mx === mn ? 16 : ((v - mn) / (mx - mn)) * 32);
    let d = '', ab = false, a0 = null, ult = 0; ok.forEach((v, i) => { if (v == null) { ab = false; return; } d += (ab ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1) + ' '; if (a0 == null) a0 = i; ult = i; ab = true; });
    const area = `M${X(a0).toFixed(1)} 40 ` + ok.map((v, i) => (v == null ? '' : `L${X(i).toFixed(1)} ${Y(v).toFixed(1)} `)).join('') + `L${X(ult).toFixed(1)} 40 Z`;
    const w = 200 / n;
    return `<svg viewBox="0 0 200 40" preserveAspectRatio="none" role="img" aria-label="Por dia"><path class="a" d="${area}"/><path class="l" d="${d}"/>${ok.map((v, i) => `<rect x="${(X(i) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="40"><title>${rot[i]}: ${v == null ? '—' : fx(v)}</title></rect>`).join('')}</svg>`;
  }
  const kpiCard = (k, v, a, b, bom, vals, rot, fx) => {
    const ch = b ? a / b - 1 : null, cls = ch == null || Math.abs(ch) < 0.005 || !bom ? '' : ch * bom > 0 ? 'bom' : 'ruim';
    return `<div class="pf-k"><span class="k">${k}</span><span class="v">${v}</span><span class="d ${cls}">${ch == null ? 'sem período anterior' : `<b>${ch >= 0 ? '↑' : '↓'} ${var_(Math.abs(ch)).replace('+', '')}</b> vs ${S.f.pfJan || 30} dias antes`}</span>${spark(vals, rot, fx)}</div>`;
  };

  // ======================= partes comuns da tela =======================
  const topo = () => `<div class="filters" style="margin-bottom:14px;gap:10px;flex-wrap:wrap;align-items:center">
      ${dhG.seg(String(S.f.pfJan || 30), [['7', '7 dias'], ['14', '14 dias'], ['30', '30 dias'], ['90', '90 dias']], 'pfJan')}
      <span class="faint" style="font-size:12.5px">${(() => { const P = periodo(); return `${fdate(P.ini)} a ${fdate(P.fim)} · comparado com ${fdate(P.aIni)} a ${fdate(P.aFim)} · hoje fica fora (o dia ainda não fechou)`; })()}</span>
    </div>`;
  const cedo = () => (new Date().getHours() < 6 ? `<div class="it-aviso" style="margin-bottom:12px">Antes das 6h: o dia de ontem ainda está fechando (vendas e leads entram com atraso). Leia como aviso, não como decisão.</div>` : '');
  const faixaDemo = () => (S.pfDemo ? `<div class="pf-demo"><span><b>Você está vendo dados de exemplo.</b> São inventados, só para mostrar como a tela fica. Nada foi salvo.</span><button class="btn sm" data-a="pfDemo" data-k="0">Voltar aos meus dados</button></div>` : '');
  const vazio = (oque) => `<section class="card dhx"><div class="empty" style="padding:28px 12px;line-height:1.55">
      <b style="display:block;font-size:15px;margin-bottom:6px">Ainda não há dados de anúncios.</b>
      ${oque}<br>Importe a planilha do Gerenciador de Anúncios ou veja como a tela fica com dados de exemplo.
      <div style="display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap">
        ${pode() ? `<button class="btn pri" data-a="pfIr" data-v="pfDados">${ico('upload')}Importar dados</button>` : ''}
        <button class="btn" data-a="pfDemo" data-k="1">Ver com dados de exemplo</button>
        <button class="btn ghost" data-a="pfIr" data-v="pfGuia">Como montar</button></div></div></section>`;
  ACT.pfIr = (x) => go('performance', x.dataset.v);
  const dir = () => (pode() ? `<button class="btn sm ghost" data-a="pfDemo" data-k="${S.pfDemo ? 0 : 1}">${S.pfDemo ? 'Sair do exemplo' : 'Ver com dados de exemplo'}</button>` : '');
  ACT.pfDemo = (x) => { S.pfDemo = x.dataset.k === '1'; S.pfEscolha = true; render(); };
  ACT.pfMed = (x) => { S.f.pfMed = x.dataset.k; render(); };
  ACT.pfJan = (x) => { S.f.pfJan = x.dataset.k; render(); };
  ACT.pfModelo = (x) => { S.f.pfModelo = x.dataset.k; render(); };

  function situacao(a, b, bom) {
    if (!b || !isFinite(a / b) || bom === 0) return ['neu', '—'];
    const ch = a / b - 1, ruim = bom * ch < 0, m = Math.abs(ch);
    if (!ruim || m < 0.1) return ['ok', 'OK'];
    return m >= 0.2 ? ['bad', 'Alerta'] : ['warn', 'Atenção'];
  }

  // ======================= VISÃO GERAL =======================
  VIEWS.pfVisao = () => {
    auto();
    const Z = analisar();
    const cab = head('Performance do digital', 'Tudo o que vem dos anúncios: quanto custou, quem trouxe, o que vendeu. O dia de hoje nunca entra na conta.', dir());
    if (!Z.temDados) return cab + faixaDemo() + vazio('Aqui aparecem o investimento, o custo por lead, as vendas que vieram dos anúncios e o retorno (ROAS).');
    const T = Z.T, Ta = Z.Ta, rec = Z.at.receita, recA = Z.atA.receita, roas = div(rec, T.gasto), roasA = div(recA, Ta.gasto);
    const cpa = div(T.gasto, Z.at.vendas), cpaA = div(Ta.gasto, Z.atA.vendas), oit = oitentaVinte(Z), pt = partes(Z), ach = achados(Z, oit, pt);
    const dCpl = Ta.cpl ? T.cpl / Ta.cpl - 1 : null;
    const tend = dCpl == null ? 'sem período anterior para comparar' : Math.abs(dCpl) < 0.1 ? 'estável' : dCpl < 0 ? 'melhorando' : 'piorando';
    const M = [
      ['Investimento', fmt(T.gasto), fmt(Ta.gasto), T.gasto, Ta.gasto, 0],
      ['Receita rastreada', fmt(rec), fmt(recA), rec, recA, 1],
      ['ROAS (receita ÷ investimento)', roas ? x2(roas) + ' : 1' : '—', roasA ? x2(roasA) + ' : 1' : '—', roas, roasA, 1],
      ['Vendas rastreadas', n0(Z.at.vendas), n0(Z.atA.vendas), Z.at.vendas, Z.atA.vendas, 1],
      ['Custo por venda (CPA)', Z.at.vendas ? fmt(cpa) : '—', Z.atA.vendas ? fmt(cpaA) : '—', cpa, cpaA, -1],
      ['Leads (Gerenciador)', n0(T.leads), n0(Ta.leads), T.leads, Ta.leads, 1],
      ['Custo por lead (CPL)', T.leads ? fmt(T.cpl) : '—', Ta.leads ? fmt(Ta.cpl) : '—', T.cpl, Ta.cpl, -1],
      ['Impressões', n0(T.imp), n0(Ta.imp), T.imp, Ta.imp, 0],
      ['CPM (custo por mil)', fmt(T.cpm), Ta.imp ? fmt(Ta.cpm) : '—', T.cpm, Ta.cpm, -1],
      ['Taxa de gancho (3s ÷ impressões)', T.v3s ? pc(T.hook) : '—', Ta.v3s ? pc(Ta.hook) : '—', T.hook, Ta.hook, 1],
      ['CTR (cliques no link)', pc(T.ctr, 2), Ta.imp ? pc(Ta.ctr, 2) : '—', T.ctr, Ta.ctr, 1],
      ['CPC (custo por clique)', T.cli ? fmt(T.cpc) : '—', Ta.cli ? fmt(Ta.cpc) : '—', T.cpc, Ta.cpc, -1],
      ['Lead por clique (CVR)', pc(T.lpc), Ta.cli ? pc(Ta.lpc) : '—', T.lpc, Ta.lpc, 1],
      ['Frequência' + (Z.rows.length > Z.ads.length ? ' (média por dia)' : ''), x2(T.freq), Ta.alc ? x2(Ta.freq) : '—', T.freq, Ta.freq, -1],
    ];
    // série por dia
    const dias = []; for (let d = Z.P.ini; d <= Z.P.fim; d = dia(d, 1)) dias.push(d);
    const porDia = {}; Z.rows.forEach((x) => { const t = (porDia[x.data] = porDia[x.data] || { g: 0, l: 0 }); t.g += +x.gasto || 0; t.l += +x.leads || 0; });
    const cpl7 = dias.map((d, i) => { let g = 0, l = 0; for (let k = Math.max(0, i - 6); k <= i; k++) { const t = porDia[dias[k]]; if (t) { g += t.g; l += t.l; } } return l ? g / l : null; });
    const fun = [['Impressões', T.imp], ['Assistiram 3s', T.v3s], ['Clicaram', T.cli], ['Viraram lead', T.leads], ['Compraram', Z.at.vendas]].filter((x, i) => i !== 1 || T.v3s);
    const taxas = fun.map((x, i) => (i ? div(x[1], fun[i - 1][1]) : 1));
    const piorEtapa = (() => { const ref = { 'Assistiram 3s': T.hook && 0.25, Clicaram: null }; let pior = -1, pv = Infinity; taxas.forEach((t, i) => { if (!i || fun[i][0] === 'Compraram' && !Z.at.pessoas) return; const r = ref[fun[i][0]] ? t / ref[fun[i][0]] : null; if (r != null && r < pv) { pv = r; pior = i; } }); return pv < 0.8 ? pior : -1; })();
    const crm = S.pfDemo ? null : DB.filter((r) => r.data >= Z.P.ini && r.data <= Z.P.fim && ['Instagram', 'Google', 'Lead'].includes(r.origem)).length;
    const leadsR = Object.values(Z.at.ad).reduce((t, a) => t + a.ps.size, 0);
    const vig = [
      ['Custo por lead', `Passar de ${T.leads ? fmt(T.cpl * 1.2) : '—'}`, '20% acima do CPL atual'],
      ['Frequência', 'Passar de 2,5', 'Público saturando'],
      ['Taxa de gancho', T.v3s ? `Cair abaixo de ${pc(T.hook * 0.8)}` : 'Sem dado de vídeo', 'Criativo cansando'],
      ['CTR em 7 dias', 'Queda de 20% ou mais', 'Fadiga do anúncio'],
      ['Leads do Gerenciador ÷ registrados', leadsR ? `Passar de 1,5 (hoje ${x2(div(T.leads, leadsR))})` : 'Começar a registrar', 'Rastreio quebrado'],
    ];
    const fc = Z.fc, tr = tendencia(Z), ds = diasSemana(Z), G = dhG, CA = coresAds();
    const rot = dias.map(ddmm), dd = (k) => dias.map((d) => (porDia[d] || {})[k] || 0);
    Z.rows.forEach((x) => { const t = porDia[x.data]; t.imp = (t.imp || 0) + (+x.imp || 0); t.cli = (t.cli || 0) + (+x.cli || 0); });
    const roas7 = dias.map((d, i) => { let g = 0, r = 0; for (let k = Math.max(0, i - 6); k <= i; k++) { g += (porDia[dias[k]] || {}).g || 0; r += (Z.at.porDia[dias[k]] || {}).r || 0; } return g ? r / g : null; });
    const kpis = [
      kpiCard('Investimento', fmt(T.gasto), T.gasto, Ta.gasto, 0, dd('g'), rot, fmt),
      kpiCard('Impressões', n0(T.imp), T.imp, Ta.imp, 1, dd('imp'), rot, n0),
      kpiCard('Cliques no link', n0(T.cli), T.cli, Ta.cli, 1, dd('cli'), rot, n0),
      kpiCard('Leads', n0(T.leads), T.leads, Ta.leads, 1, dd('l'), rot, n0),
      kpiCard('Leads no CRM', n0(fc.chegou), fc.chegou, Z.fcA.chegou, 1, dias.map((d) => fc.porDia[d] || 0), rot, n0),
      kpiCard('Vendas rastreadas', n0(Z.at.vendas), Z.at.vendas, Z.atA.vendas, 1, dias.map((d) => (Z.at.porDia[d] || {}).n || 0), rot, n0),
      kpiCard('Custo por lead', T.leads ? fmt(T.cpl) : '—', T.cpl, Ta.cpl, -1, cpl7, rot, fmt),
      kpiCard('ROAS', roas ? x2(roas) : '—', roas, roasA, 1, roas7, rot, x2),
    ].join('');
    // Por dia, empilhado por anúncio (os 6 de sempre com cor própria; o resto em "Outros")
    const med = S.f.pfMed || 'leads', campo = { leads: 'leads', gasto: 'gasto', cli: 'cli' }[med] || 'leads';
    const noPer = [...new Set(Z.rows.map((x) => x.anuncio))], comCor = Object.keys(CA).filter((n) => CA[n] && noPer.includes(n));
    const serie = (filtro) => dias.map((d) => Z.rows.filter((x) => x.data === d && filtro(x.anuncio)).reduce((t, x) => t + (+x[campo] || 0), 0));
    const series = comCor.map((n) => ({ nome: curto(n), cor: CA[n], valores: serie((a) => a === n) }));
    if (noPer.some((n) => !CA[n])) series.push({ nome: 'Outros', cor: 'var(--faint)', valores: serie((a) => !CA[a]) });
    const fV = med === 'gasto' ? fmt : n0, fE = med === 'gasto' ? undefined : (v) => n0(v);
    const fat = (k) => { const L = Z.ads.filter((a) => a[k] > 0), F = L.filter((a) => CA[a.nome]).sort((a, b) => (Object.keys(CA).indexOf(a.nome) - Object.keys(CA).indexOf(b.nome))).map((a) => ({ nome: curto(a.nome), valor: a[k], cor: CA[a.nome] })), o = L.filter((a) => !CA[a.nome]).reduce((t, a) => t + a[k], 0); if (o > 0) F.push({ nome: 'Outros', valor: o, cor: 'var(--faint)' }); return F; };
    const cres = Z.ads.filter((a) => a.ult7.leads + a.ant7.leads >= 4).map((a) => ({ a, de: a.ant7.leads, para: a.ult7.leads, ch: a.ant7.leads ? a.ult7.leads / a.ant7.leads - 1 : 1 }));
    const sobem = cres.filter((x) => x.ch >= 0.1).sort((x, y) => y.ch - x.ch).slice(0, 3), descem = cres.filter((x) => x.ch <= -0.1).sort((x, y) => x.ch - y.ch).slice(0, 3);
    const conv = Z.ads.filter((a) => a.cli >= 50).sort((a, b) => b.lpc - a.lpc).slice(0, 6), maxC = Math.max(0.0001, ...conv.map((a) => a.lpc));
    const cvrDia = dias.map((d) => { const t = porDia[d]; return t && t.cli ? t.l / t.cli : null; });
    return cab + faixaDemo() + topo() + cedo() + `
    <div class="pf-kpis dhx">${kpis}</div>
    <section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><div><h3>Por dia, por anúncio</h3><span class="faint" style="font-size:12.5px">Cada cor é sempre o mesmo anúncio, em todos os gráficos</span></div>
      ${G.seg(med, [['leads', 'Leads'], ['gasto', 'Investimento'], ['cli', 'Cliques']], 'pfMed')}</div>
      ${G.legenda(series.map((x) => [x.nome, x.cor]))}
      <div class="gx-scroll" style="margin-top:10px">${G.barras({ rotulos: rot, series, pilha: true, fmtEixo: fE, fmtV: fV })}</div></section>
    <section class="card dhx"><div class="card-h"><div><h3>Maiores oportunidades</h3><span class="faint" style="font-size:12.5px">O que houve, por que importa e o que fazer</span></div></div>
      ${ach.length ? `<div class="pf-achados">${ach.map((x, i) => `<div class="pf-achado"><span class="nn">${i + 1}</span><div><h4>${esc(x.t)}<span class="pf-prio">${chip(x.s >= 70 ? 'bad' : 'warn', x.s >= 70 ? 'Prioridade alta' : 'Prioridade média')}</span></h4><dl><dt>O que houve</dt><dd>${esc(x.o)}</dd><dt>Por que importa</dt><dd>${esc(x.p)}</dd><dt>O que fazer</dt><dd><b>${esc(x.a)}</b>${x.ok ? ' ' + chip('warn', 'precisa do seu OK') : ''}</dd></dl></div></div>`).join('')}</div>` : '<div class="empty">Nada fora do normal neste período. Siga o plano de 7 dias.</div>'}
    </section>
    <div class="grid g2">
      <section class="card dhx pf-rosca"><div class="card-h"><div><h3>Investimento por anúncio</h3></div></div>${G.rosca(fat('gasto'), { titulo: 'Investido', fmtV: fmt })}</section>
      <section class="card dhx pf-rosca"><div class="card-h"><div><h3>Leads por anúncio</h3></div></div>${G.rosca(fat('leads'), { titulo: 'Leads', fmtV: n0, vazio: 'Sem leads no período.' })}</section>
    </div>
    <div class="grid g2">
      <section class="card dhx pf-rosca"><div class="card-h"><div><h3>Vendas pelo anúncio de entrada</h3><span class="faint" style="font-size:12.5px">O anúncio que trouxe a pessoa pela primeira vez</span></div></div>${G.rosca(fat('r1'), { titulo: 'Receita', fmtV: fmt, vazio: 'Nenhuma venda rastreada no período.' })}</section>
      <section class="card dhx pf-rosca"><div class="card-h"><div><h3>Vendas pelo último anúncio</h3><span class="faint" style="font-size:12.5px">O que a plataforma mostra. Compare com o lado: quem some aqui e aparece lá abre a porta</span></div></div>${G.rosca(fat('rU'), { titulo: 'Receita', fmtV: fmt, vazio: 'Nenhuma venda rastreada no período.' })}</section>
    </div>
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Quem cresceu e quem caiu</h3><span class="faint" style="font-size:12.5px">Leads dos últimos 7 dias contra os 7 anteriores</span></div></div>
        ${sobem.length || descem.length ? `<div class="pf-mov">${[...sobem.map((x) => ['sobe', x]), ...descem.map((x) => ['desce', x])].map(([c, x]) => `<div class="${c}"><span class="ic">${ico(c === 'sobe' ? 'up' : 'down')}</span><span class="nm">${esc(curto(x.a.nome))}<span>${n0(x.de)} → ${n0(x.para)} leads</span></span><span class="pc">${x.ch >= 0 ? '+' : '−'}${pc(Math.abs(x.ch), 0)}</span></div>`).join('')}</div>` : '<div class="empty">Ninguém mudou mais de 10% na semana.</div>'}</section>
      <section class="card dhx"><div class="card-h"><div><h3>Quem mais converte</h3><span class="faint" style="font-size:12.5px">De cada 100 cliques, quantos viram lead (mínimo de 50 cliques)</span></div></div>
        ${conv.length ? `<div class="pf-conv">${conv.map((a) => `<div title="${esc(a.nome)}: ${pc(a.lpc, 1)} dos cliques viram lead · CPL ${a.leads ? fmt(a.cpl) : '—'}"><span class="nm"><i style="background:${CA[a.nome] || 'var(--faint)'}"></i><span>${esc(curto(a.nome))}</span></span><span class="br"><b style="width:${(a.lpc / maxC * 100).toFixed(1)}%"></b></span><span class="vl">${pc(a.lpc, 1)}</span></div>`).join('')}</div>` : '<div class="empty">Ainda poucos cliques por anúncio.</div>'}</section>
    </div>
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Conversão por dia</h3><span class="faint" style="font-size:12.5px">Cliques que viraram lead</span></div></div><div style="overflow-x:auto">${grafico('l', rot, cvrDia, (v, eixo) => (eixo ? n0(v * 100) + '%' : pc(v, 1)), 'Conversão por dia')}</div></section>
      <section class="card dhx"><div class="card-h"><div><h3>Custo por lead</h3><span class="faint" style="font-size:12.5px">Média dos últimos 7 dias, para tirar o sobe e desce diário</span></div></div><div style="overflow-x:auto">${grafico('l', rot, cpl7, (v, eixo) => (eixo ? 'R$ ' + n0(v) : fmt(v)), 'Custo por lead')}</div></section>
    </div>
    <section class="card dhx"><div class="card-h"><div><h3>Resumo do período</h3><span class="faint" style="font-size:12.5px">Tendência: <b>${tend}</b></span></div></div>
      <p class="pf-veredito">Nos últimos ${Z.P.n} dias, <b>${fmt(T.gasto)}</b> em anúncios trouxeram <b>${n0(T.leads)} leads</b>${T.leads ? ` a <b>${fmt(T.cpl)}</b> cada` : ''}${dCpl != null && T.leads ? ` (${dCpl < 0 ? 'mais barato' : 'mais caro'} ${var_(Math.abs(dCpl)).replace('+', '')} que no período anterior)` : ''}${Z.at.vendas ? ` e <b>${n0(Z.at.vendas)} vendas rastreadas</b> que somam <b>${fmt(rec)}</b>: cada R$ 1 investido voltou <b>R$ ${x2(roas)}</b>` : Z.at.pessoas ? ', ainda sem venda rastreada no período' : ''}.</p>
      ${T.nd < 7 ? `<div class="it-aviso" style="margin-top:10px">Só ${T.nd} dia(s) com dados: menos de 7 dias é ruído. Use para acompanhar, não para decidir.</div>` : ''}
    </section>
    <section class="card dhx"><div class="card-h"><div><h3>Todas as métricas</h3><span class="faint" style="font-size:12.5px">Comparadas com o período anterior, do mesmo tamanho. A régua é o histórico da própria conta.</span></div></div>
      <div class="tbl-wrap"><table class="tbl pf-tab"><thead><tr><th>Métrica</th><th class="n">Atual</th><th class="n">Anterior</th><th class="n">Variação</th><th>Situação</th></tr></thead><tbody>
      ${M.map(([n, a, b, va, vb, bom]) => { const [k, t] = situacao(va, vb, bom); return `<tr><td>${n}</td><td class="n"><b>${a}</b></td><td class="n">${b}</td><td class="n">${vb ? var_(va / vb - 1) : '—'}</td><td>${chip(k, t)}</td></tr>`; }).join('')}
      </tbody></table></div>
      ${Z.pago != null ? `<div class="it-aviso" style="margin:10px 0">Conferência com a fatura: Gerenciador ${fmt(T.gasto)} · Contas a pagar (anúncios) ${fmt(Z.pago)} · diferença ${var_(div(T.gasto, Z.pago) - 1)}${Math.abs(div(T.gasto, Z.pago) - 1) > 0.15 ? ' <b style="color:var(--bad)">— não bate, conferir</b>' : ' — ok'}.</div>` : ''}
      <span class="faint" style="font-size:12px">Vendas e receita rastreadas: vendas ganhas no sistema de pessoas que passaram por algum anúncio nos 180 dias antes de comprar (cruzado pelo telefone).${crm != null ? ` No CRM, ${n0(crm)} atendimento(s) do período têm origem Instagram, Google ou Lead.` : ''}</span>
    </section>
    <section class="card dhx"><div class="card-h"><div><h3>Do anúncio à venda</h3><span class="faint" style="font-size:12.5px">O CPL nunca aparece sozinho: ao lado vai o custo de cada etapa do CRM (cruzado pelo telefone)</span></div></div>
      ${fc.pessoas ? `<div class="tbl-wrap"><table class="tbl pf-tab"><thead><tr><th>Etapa</th><th class="n">Pessoas</th><th class="n">Passam</th><th class="n">Custo por pessoa</th><th class="n">Anterior</th></tr></thead><tbody>
        ${[['Leads (Gerenciador)', T.leads, null, Ta.gasto && Ta.leads ? div(Ta.gasto, Ta.leads) : 0], ['Registrados com o anúncio', fc.pessoas, div(fc.pessoas, T.leads), div(Ta.gasto, Z.fcA.pessoas)], ['Chegaram ao CRM', fc.chegou, div(fc.chegou, fc.pessoas), div(Ta.gasto, Z.fcA.chegou)], ['Lead qualificado (passou do 1º contato)', fc.qual, div(fc.qual, fc.chegou), div(Ta.gasto, Z.fcA.qual)], ['Receberam orçamento', fc.orc, div(fc.orc, fc.chegou), div(Ta.gasto, Z.fcA.orc)], ['Compraram (até hoje)', fc.venda, div(fc.venda, fc.chegou), div(Ta.gasto, Z.fcA.venda)]]
          .map(([n, v, t, a]) => `<tr><td>${n}</td><td class="n"><b>${n0(v)}</b></td><td class="n">${t == null ? '' : pc(t, 0)}</td><td class="n"><b>${v ? fmt(div(T.gasto, v)) : '—'}</b></td><td class="n">${a ? fmt(a) : '—'}</td></tr>`).join('')}
      </tbody></table></div><span class="faint" style="font-size:12px">Quem entrou nos últimos dias ainda está em negociação: a etapa de compra amadurece com o tempo, por isso o período anterior costuma parecer melhor. Com poucos leads quentes, nenhuma métrica isolada decide.</span>` : `<div class="empty">Registre os leads com o anúncio de origem (Importar dados) para ver custo por lead qualificado, por orçamento e por venda.</div>`}
    </section>
    <section class="card dhx"><div class="card-h"><div><h3>Funil: onde vaza</h3><span class="faint" style="font-size:12.5px">Quantos passam de uma etapa para a próxima</span></div></div>
      <div class="pf-funil">${fun.map(([n, v], i) => `<div class="l"><span>${n}</span><div class="bar"><i style="width:${Math.max(2, Math.round(100 * Math.pow(div(v, fun[0][1]), 0.25)))}%"></i><span>${n0(v)}</span></div><span class="tx ${i === piorEtapa ? 'vaza' : ''}">${i ? pc(taxas[i], 2) + ' da etapa anterior' : ''}</span></div>`).join('')}</div>
      ${piorEtapa > 0 ? `<div class="it-aviso" style="margin-top:12px">A maior perda está em <b>${fun[piorEtapa][0].toLowerCase()}</b>: só ${pc(taxas[piorEtapa])} passam. Referência de terceiros para o gancho: cerca de 25% (ordem de grandeza, não é régua).</div>` : ''}
    </section>
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Tendência e projeção</h3><span class="faint" style="font-size:12.5px">Custo por lead semana a semana. Tendência vale mais que retrato.</span></div></div>
        ${tr.W.filter((x) => x.leads).length >= 3 ? `<div style="overflow-x:auto">${grafico('l', tr.W.map((x) => ddmm(x.f)), tr.W.map((x) => (x.leads ? x.cpl : null)), (v, eixo) => (eixo ? 'R$ ' + n0(v) : fmt(v)), 'Custo por lead por semana')}</div>
          <ul class="it-lista" style="margin-top:8px">
            ${tr.proj ? `<li><span class="ic">${ico('trend')}</span><span><b>Se nada mudar</b>CPL perto de ${fmt(tr.proj.cpl14)} em 14 dias e ${fmt(tr.proj.cpl30)} em 30 dias (hoje ${fmt(tr.proj.cplAgora)}), com cerca de ${n0(tr.proj.leads30)} leads no mês.</span></li>` : ''}
            ${tr.viradas.slice(-3).map((v) => `<li><span class="ic">${ico(v.ch > 0 ? 'up' : 'down')}</span><span><b>Ponto de virada: semana até ${fdate(v.w.f)}</b>CPL ${v.ch > 0 ? 'subiu' : 'caiu'} ${var_(Math.abs(v.ch)).replace('+', '')} contra as 2 semanas anteriores. Veja o que mudou nessa semana (criativo novo, verba, público, feriado).</span></li>`).join('')}
            ${!tr.viradas.length ? `<li><span class="ic">${ico('check')}</span><span><b>Sem ponto de virada</b>Nenhuma semana mudou mais de 25% contra as anteriores.</span></li>` : ''}
          </ul>` : '<div class="empty">Precisa de pelo menos 3 semanas com leads para mostrar a tendência.</div>'}
      </section>
      <section class="card dhx"><div class="card-h"><div><h3>Por dia da semana</h3><span class="faint" style="font-size:12.5px">Leads por dia, em média, no período</span></div></div>
        <div style="overflow-x:auto">${grafico('b', ds.map((d) => d.n), ds.map((d) => d.leads), (v) => x2(v).replace(',00', ''), 'Leads por dia da semana')}</div>
        ${(() => { const c = ds.filter((d) => d.dias && d.cpl); if (c.length < 3) return ''; const b = [...c].sort((x, y) => x.cpl - y.cpl), mel = b[0], pio = b[b.length - 1]; return `<p style="font-size:13.5px;margin:8px 0 0">Lead mais barato na <b>${mel.n}</b> (${fmt(mel.cpl)}) e mais caro na <b>${pio.n}</b> (${fmt(pio.cpl)}).${pio.cpl > mel.cpl * 1.4 ? ' Vale testar reduzir a verba nos dias mais caros.' : ''}</p>`; })()}
      </section>
    </div>
    ${oit ? `<section class="card dhx"><div class="card-h"><div><h3>80/20: os poucos que trazem quase tudo</h3></div></div>
      <div class="grid g2">
        <div><b style="font-size:13.5px">Os ${oit.k} melhores (${pc(oit.k / oit.n, 0)} dos anúncios)</b><p style="margin:4px 0 8px;font-size:13.5px">trazem <b>${pc(oit.partL, 0)}</b> dos leads com <b>${pc(oit.partG, 0)}</b> da verba.</p>
          <ul class="it-lista">${oit.topo.map((a) => `<li><span class="ic">${ico('up')}</span><span><b>${esc(a.nome)}</b><span class="faint" style="font-size:12.5px">${n0(a.leads)} leads · CPL ${a.leads ? fmt(a.cpl) : '—'} · ${fmt(a.gasto)}</span></span></li>`).join('')}</ul></div>
        <div><b style="font-size:13.5px">Os ${oit.k} que puxam para baixo</b><p style="margin:4px 0 8px;font-size:13.5px">gastaram <b>${fmt(oit.gF)}</b> para <b>${n0(oit.lF)}</b> leads. Sem eles, o CPL iria de ${fmt(oit.cplAntes)} para <b>${fmt(oit.cplDepois)}</b>.</p>
          <ul class="it-lista">${oit.fundo.map((a) => `<li><span class="ic" style="background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)">${ico('down')}</span><span><b>${esc(a.nome)}</b><span class="faint" style="font-size:12.5px">${n0(a.leads)} leads · CPL ${a.leads ? fmt(a.cpl) : '—'} · ${fmt(a.gasto)}${a.v1 ? ` · <b style="color:var(--ok)">${n0(a.v1)} venda(s) começaram nele: não cortar</b>` : ''}</span></span></li>`).join('')}</ul></div>
      </div></section>` : ''}
    <div class="grid g2">
      <section class="card dhx"><div class="card-h"><div><h3>Plano dos próximos 7 dias</h3></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quando</th><th>O que fazer</th><th>Para quê</th></tr></thead><tbody>${plano(Z, ach, pt).map(([d, a, i]) => `<tr><td style="white-space:nowrap"><b>${d}</b></td><td>${esc(a)}</td><td class="faint">${esc(i)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="card dhx"><div class="card-h"><div><h3>O que vigiar na próxima leitura</h3></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Métrica</th><th>Sinal de alerta</th><th>Por quê</th></tr></thead><tbody>${vig.map(([m, s, p]) => `<tr><td><b>${m}</b></td><td>${s}</td><td class="faint">${p}</td></tr>`).join('')}</tbody></table></div></section>
    </div>`;
  };

  // ======================= ANÚNCIOS E ATRIBUIÇÃO =======================
  VIEWS.pfAnuncios = () => {
    auto();
    const Z = analisar(), m = S.f.pfModelo || 'primeiro';
    const cab = head('Anúncios e atribuição', 'Qual anúncio trouxe a pessoa e qual fechou a venda. Um anúncio pode trazer o cliente e outro levar o crédito: aqui os dois aparecem.', dir());
    if (!Z.temDados) return cab + faixaDemo() + vazio('Aqui aparece, anúncio por anúncio, quantas vendas começaram nele e quantas fecharam nele.');
    const T = Z.T, roasConta = div(Z.at.receita, T.gasto);
    const papel = (a) => {
      if ((a.nd < 3 || a.cli < 50) && a.v1 + a.vU === 0) return chip('neu', 'Amostra pequena');
      if (abrePorta(a, roasConta)) return chip('info', 'Abre a porta');
      if (a.vU >= 2 && a.vU >= 2 * Math.max(1, a.v1) && div(a.r1, a.gasto) < roasConta * 0.7) return chip('info', 'Fecha a venda');
      if (a.v1 + a.vU === 0 && a.gasto > 0 && (!a.leads || a.cpl > T.cpl * 1.5)) return chip('bad', 'Pausar? (seu OK)');
      if (a.v1 + a.vU > 0 && div(receitaModelo(a, m), a.gasto) >= roasConta) return chip('ok', 'Guardar ou escalar');
      return chip('warn', 'Observar');
    };
    const ads = [...Z.ads].sort((a, b) => b.gasto - a.gasto || b.r1 - a.r1);
    const nomeMod = { primeiro: 'primeiro contato', ultimo: 'último contato', dividido: 'dividido entre todos' }[m];
    const semRastreio = Z.at.pessoas === 0;
    return cab + faixaDemo() + topo() + `
    ${semRastreio ? `<div class="it-aviso" style="margin-bottom:14px"><b>Falta o rastreio dos leads.</b> Sem saber de qual anúncio veio cada pessoa, as colunas de vendas ficam zeradas. Registre em <button type="button" data-a="pfIr" data-v="pfDados" style="border:0;background:none;padding:0;color:var(--acc);font:inherit;font-weight:600;cursor:pointer">Importar dados</button> (planilha de leads com o anúncio, ou um a um).</div>` : ''}
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('users')}</i>Pessoas rastreadas</span><span class="v">${n0(Object.values(Z.at.ad).reduce((t, a) => t + a.ps.size, 0))}</span><span class="d">entraram por um anúncio no período</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('check')}</i>Vendas rastreadas</span><span class="v">${n0(Z.at.vendas)}</span><span class="d">${fmt(Z.at.receita)}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('layers')}</i>Compraram por outro anúncio</span><span class="v">${n0(Z.at.caminhos.filter((c) => c.cam.length > 1).reduce((t, c) => t + c.n, 0))}</span><span class="d">entraram por um, fecharam em outro</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('coins')}</i>ROAS da conta</span><span class="v">${roasConta ? x2(roasConta) : '—'}</span><span class="d">receita rastreada ÷ investimento</span></div>
    </div>
    <section class="card dhx"><div class="card-h"><div><h3>Anúncio por anúncio</h3><span class="faint" style="font-size:12.5px">Receita e ROAS pelo modelo: <b>${nomeMod}</b></span></div>
      ${dhG.seg(m, [['primeiro', 'Primeiro contato'], ['ultimo', 'Último contato'], ['dividido', 'Dividido']], 'pfModelo')}</div>
      <div class="tbl-wrap"><table class="tbl pf-tab larga"><thead><tr><th>Anúncio</th><th class="n">Gasto</th><th class="n">Leads</th><th class="n">CPL</th><th class="n">Vendas<br>1º contato</th><th class="n">Vendas<br>último contato</th><th class="n">Receita</th><th class="n">ROAS</th><th>Leitura</th></tr></thead><tbody>
      ${ads.map((a) => { const rM = receitaModelo(a, m); return `<tr><td class="nome"><b>${esc(a.nome)}</b><div>${['gancho', 'corpo', 'cta'].map((p) => (a.cod[p] ? `<span class="pf-cod">${a.cod[p]}</span>` : '')).join('')}${a.campanha ? `<span class="faint" style="font-size:12px">${esc(a.campanha)}</span>` : ''}</div></td>
        <td class="n">${fmt(a.gasto)}</td><td class="n">${n0(a.leads)}</td><td class="n">${a.leads ? fmt(a.cpl) : '—'}</td>
        <td class="n"><b>${n0(a.v1)}</b></td><td class="n"><b>${n0(a.vU)}</b></td><td class="n">${fmt(rM)}</td><td class="n">${a.gasto ? x2(div(rM, a.gasto)) : '—'}</td><td>${papel(a)}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="it-aviso" style="margin:12px 0 8px;font-size:12.5px;line-height:1.6"><b>Leitura:</b> ${chip('info', 'Abre a porta')} muitas vendas começam nele e fecham em outro; pelo último clique pareceria fraco, então <b>não pause</b>. ${chip('info', 'Fecha a venda')} quase só fecha quem outro anúncio trouxe (remarketing). ${chip('bad', 'Pausar? (seu OK)')} gastou, nenhuma venda e lead 50% mais caro que a média. ${chip('ok', 'Guardar ou escalar')} retorno igual ou acima da conta. ${chip('neu', 'Amostra pequena')} menos de 3 dias ou 50 cliques: espere.</div>
      <span class="faint" style="font-size:12px">Primeiro contato: o anúncio que trouxe a pessoa. Último contato: o último anúncio antes da compra (o que a plataforma costuma mostrar). Dividido: o crédito vai em partes iguais para todos os anúncios do caminho.</span>
    </section>
    <div style="display:grid;gap:18px">${[['posicionamento', 'Por posicionamento', 'Detalhamento > Por entrega > Plataforma e posicionamento'], ['regiao', 'Por região (praça)', 'Detalhamento > Por entrega > Região']].map(([dim, tit, como]) => { const Q = quebras(Z.P, dim); return `<section class="card dhx"><div class="card-h"><div><h3>${tit}</h3><span class="faint" style="font-size:12.5px">Abra logo no 2º dia de campanha</span></div></div>
      ${Q.L.length ? `<div class="tbl-wrap"><table class="tbl pf-tab"><thead><tr><th>${dim === 'regiao' ? 'Região' : 'Onde aparece'}</th><th class="n">Verba</th><th class="n">CTR</th><th class="n">Leads</th><th class="n">CPL</th><th>Leitura</th></tr></thead><tbody>
        ${Q.L.map((x) => { const arm = x.ctr >= Q.T.ctr * 1.8 && x.cli >= 30 && x.leads <= Math.max(1, x.cli * 0.01); const lei = arm ? chip('bad', 'Armadilha de clique: tirar') : !x.leads ? chip(x.gasto > Q.T.cpl ? 'bad' : 'neu', x.gasto > Q.T.cpl ? 'Gasta sem lead' : 'Pouco dado') : x.cpl <= Q.T.cpl * 0.8 ? chip('ok', 'Rende mais') : x.cpl >= Q.T.cpl * 1.4 ? chip('warn', 'Caro') : chip('neu', 'Na média'); return `<tr><td>${esc(x.valor)}</td><td class="n">${fmt(x.gasto)} <span class="faint">(${pc(div(x.gasto, Q.T.gasto), 0)})</span></td><td class="n">${pc(x.ctr, 2)}</td><td class="n">${n0(x.leads)}</td><td class="n">${x.leads ? fmt(x.cpl) : '—'}</td><td>${lei}</td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">Ainda não importado. No Gerenciador: ${como}, exporte e suba em Importar dados.</div>`}</section>`; }).join('')}</div>
    <section class="card dhx"><div class="card-h"><div><h3>Caminho de quem comprou</h3><span class="faint" style="font-size:12.5px">Por quais anúncios os compradores passaram, na ordem</span></div></div>
      ${Z.at.caminhos.length ? `<div class="pf-cam">${Z.at.caminhos.slice(0, 8).map((c) => `<div><span>${c.cam.map((n) => `<b>${esc(n)}</b>`).join('<span class="seta">→</span>')}</span><span class="faint">${n0(c.n)} venda${c.n === 1 ? '' : 's'} · ${fmt(c.r)}</span></div>`).join('')}</div>` : '<div class="empty">Nenhuma venda rastreada no período.</div>'}
    </section>`;
  };

  // ======================= GANCHO, CORPO E CTA =======================
  VIEWS.pfCriativos = () => {
    auto();
    const Z = analisar();
    const cab = head('Gancho, corpo e CTA', 'Cada parte do anúncio medida em porcentagem, para montar o Frankenstein: o melhor gancho com o melhor corpo e a melhor chamada.', dir() + ` <button class="btn sm" data-a="pfBriefing">${ico('doc')}Briefing para o Claude</button>`);
    if (!Z.temDados) return cab + faixaDemo() + vazio('Com os anúncios nomeados no padrão G##_C##_A##, aqui aparece qual gancho, corpo e CTA funcionam melhor.');
    const pt = partes(Z), semCod = Z.ads.filter((a) => a.gasto > 0 && !a.cod.gancho && !a.cod.corpo && !a.cod.cta);
    const NOMES = { gancho: ['Gancho', 'Os 3 primeiros segundos'], corpo: ['Corpo', 'O meio do vídeo: prova, demonstração, história'], cta: ['CTA', 'A chamada para ação no fim'] };
    const bloco = (p) => {
      const B = pt[p], mx0 = Math.max(0.0001, ...B.itens.map((x) => x.hi), B.def.media), mn = Math.max(0, Math.min(...B.itens.map((x) => x.lo), B.def.media) * 0.8), mx = mx0 * 1.04 - mn, X = (v) => (100 * (v - mn) / mx).toFixed(1);
      return `<div class="pf-parte"><div><h4>${NOMES[p][0]}</h4><span class="sub">${NOMES[p][1]}. % que ${B.def.nome}. Média${pt.fora ? ' sem remarketing' : ' da conta'}: <b>${pc(B.def.media)}</b></span></div>
        ${B.itens.length ? B.itens.map((x) => `<div class="pf-item"><div class="top"><b>${x.cod}${x === B.melhor ? ' ' + chip(x.estado === 'empate' ? 'warn' : 'ok', x.estado === 'empate' ? 'empate técnico' : 'melhor') : ''}${!x.ok ? ' ' + chip('neu', 'amostra pequena') : ''}</b><span class="v">${pc(x.p)}</span></div>
          <div class="pf-ic" title="Faixa provável de ${pc(x.lo)} a ${pc(x.hi)}"><i style="left:${X(x.lo)}%;width:${Math.max(1.5, 100 * (x.hi - x.lo) / mx).toFixed(1)}%"></i><s style="left:${X(B.def.media)}%"></s><b style="left:${X(x.p)}%"></b></div>
          <span class="tx">${pecaTxt(x.cod) ? esc(pecaTxt(x.cod)) : '<i>sem descrição</i>'}${pode() && !S.pfDemo ? ` · <button data-a="pfPeca" data-k="${x.cod}">${pecaTxt(x.cod) ? 'editar' : 'descrever'}</button>` : ''}<br>${x.ads} anúncio${x.ads === 1 ? '' : 's'} · ${x.amostra} · ${B.def.media ? var_(x.p / B.def.media - 1) + ' sobre a média' : ''}</span></div>`).join('') : '<div class="empty">Nenhum anúncio com este código no nome.</div>'}</div>`;
    };
    const g = pt.gancho.melhor, c = pt.corpo.melhor, a = pt.cta.melhor, fr = [g, c, a].filter(Boolean);
    const nomeFr = fr.map((x) => x.cod).join('_');
    const existe = fr.length === 3 && Z.ads.find((x) => !quente(x) && x.cod.gancho === g.cod && x.cod.corpo === c.cod && x.cod.cta === a.cod);
    const T = Z.T, cplEst = fr.length === 3 && pt.video ? div(T.cpm / 1000, g.p * a.p * (a.s.lpc || T.lpc)) : 0;
    const campeao = Z.ads.filter((x) => !quente(x) && x.leads >= 10 && x.cli >= 50).sort((x, y) => x.cpl - y.cpl)[0];
    const testes = fr.length === 3 ? [
      [nomeFr, 'Frankenstein: o melhor de cada parte'],
      pt.gancho.segundo ? [[pt.gancho.segundo.cod, c.cod, a.cod].join('_'), 'Mesmo corpo e CTA com o 2º melhor gancho'] : null,
      ['G' + String(1 + Math.max(0, ...pt.gancho.itens.map((x) => +x.cod.slice(1)))).padStart(2, '0') + '_' + c.cod + '_' + a.cod, `Gancho novo no mesmo ângulo do ${g.cod}`],
    ].filter(Boolean) : [];
    return cab + faixaDemo() + topo() + `
    ${semCod.length ? `<div class="it-aviso" style="margin-bottom:14px">${semCod.length} anúncio(s) com gasto estão sem código no nome (ex.: ${esc(semCod[0].nome)}) e ficam fora desta análise. Veja o padrão em <button type="button" data-a="pfIr" data-v="pfGuia" style="border:0;background:none;padding:0;color:var(--acc);font:inherit;font-weight:600;cursor:pointer">Como montar</button>.</div>` : ''}
    <section class="card dhx"><div class="card-h"><div><h3>Frankenstein sugerido</h3><span class="faint" style="font-size:12.5px">O melhor de cada parte, com amostra suficiente (3 dias e 1.000 impressões, 300 views ou 50 cliques)</span></div></div>
      ${fr.length === 3 ? `<div class="pf-frank">${[['Gancho', g, 'prendem'], ['Corpo', c, 'assistem até o fim'], ['CTA', a, 'clicam']].map(([k, x, v]) => `<div><span class="k">${k}</span><span class="c">${x.cod}</span><span class="t">${pecaTxt(x.cod) ? esc(pecaTxt(x.cod)) : '<i class="faint">sem descrição</i>'}</span><span class="m">${pc(x.p)} ${v}${x.estado === 'empate' ? ' · empate técnico, confirme no teste' : ''}</span></div>`).join('')}</div>
        <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">
          <span style="font-size:13.5px">Nome para subir no Gerenciador:</span><div class="pf-nomeado">${nomeFr} · Frankenstein</div>
          <span style="font-size:13.5px;line-height:1.5">${existe ? `Esta combinação já roda em <b>${esc(existe.nome)}</b>: CPL ${existe.leads ? fmt(existe.cpl) : '—'}, ${n0(existe.leads)} leads. Dê mais verba a ela e teste os próximos ganchos.` : `Esta combinação <b>ainda não foi testada</b>. ${cplEst ? `Pela soma das partes, o custo por lead estimado fica perto de <b>${fmt(cplEst)}</b> (conta hoje: ${fmt(T.cpl)}). É estimativa: só o teste confirma.` : ''}`}</span>
        </div>` : `<div class="empty">Falta amostra suficiente em ${['gancho', 'corpo', 'cta'].filter((p) => !pt[p].melhor).map((p) => NOMES[p][0].toLowerCase()).join(', ')}. ${pt.video ? '' : 'Para medir gancho e corpo, a planilha precisa das colunas de vídeo (3 segundos e ThruPlay).'}</div>`}
    </section>
    <div class="pf-partes">${bloco('gancho')}${bloco('corpo')}${bloco('cta')}</div>
    <span class="faint" style="font-size:12px;display:block;margin:8px 2px 16px">A barra mostra a faixa provável (95% de confiança); o traço fino é a média da conta. Faixas que se encostam = empate técnico: continue rodando antes de decidir.${pt.fora ? ` ${pt.fora} anúncio(s) de remarketing ficaram fora: quem já conhece a empresa responde melhor a qualquer peça e distorce a comparação.` : ''}</span>
    ${testes.length ? `<section class="card dhx"><div class="card-h"><div><h3>Próxima rodada de teste</h3><span class="faint" style="font-size:12.5px">Mesma verba para cada um, mesmo público, contra o campeão atual${campeao ? ` (${esc(campeao.nome)}, CPL ${fmt(campeao.cpl)})` : ''}</span></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nome do anúncio</th><th>O que testa</th></tr></thead><tbody>${testes.map(([n, t]) => `<tr><td><code class="pf-nomeado" style="display:inline-block;padding:4px 8px;font-size:13px">${n}</code></td><td>${t}</td></tr>`).join('')}</tbody></table></div>
      <span class="faint" style="font-size:12px">Leia depois de 3 dias ou 50 cliques por anúncio, o que vier depois. Não mexa nos 3 a 4 primeiros dias nem com menos de 1.000 impressões.</span></section>` : ''}
    <section class="card dhx"><div class="card-h"><div><h3>Leitura de cada anúncio</h3><span class="faint" style="font-size:12.5px">Gancho baixo troca a abertura; gancho alto e retenção baixa antecipa o problema; retenção boa e CTR baixo pede prova ou CTA; CTR bom e CPL ruim é a página; lead ruim é filtro de público</span></div></div>
      <div class="tbl-wrap"><table class="tbl pf-tab"><thead><tr><th>Anúncio</th><th>Gancho</th><th>Corpo</th><th>CTA</th><th class="n">Prendem 3s</th><th class="n">Assistem até o fim</th><th class="n">Clicam</th><th class="n">Leads</th><th class="n">CPL</th><th>Leitura da peça</th></tr></thead><tbody>
      ${Z.ads.filter((x) => x.imp).sort((x, y) => (x.leads ? x.cpl : 1e9) - (y.leads ? y.cpl : 1e9)).map((x) => `<tr><td class="nome">${esc(x.nome)}</td><td>${x.cod.gancho || '—'}</td><td>${x.cod.corpo || '—'}</td><td>${x.cod.cta || '—'}</td><td class="n">${x.v3s ? pc(x.hook) : '—'}</td><td class="n">${x.v3s ? pc(x.ret) : '—'}</td><td class="n">${pc(x.v3s ? div(x.cli, x.v3s) : x.ctr, 2)}</td><td class="n">${n0(x.leads)}</td><td class="n">${x.leads ? fmt(x.cpl) : '—'}</td><td style="white-space:normal;min-width:240px;font-size:13px">${(() => { const [k, t] = diagnostico(x, { ...Z.T, qual: div(Z.fc.qual, Z.fc.chegou) }); return `<span style="color:var(--${k === 'neu' ? 'muted' : k})">●</span> ${esc(t)}`; })()}</td></tr>`).join('')}
      </tbody></table></div></section>`;
  };

  ACT.pfPeca = (x) => {
    const cod = x.dataset.k, parte = { G: 'gancho', C: 'corpo', A: 'CTA' }[cod[0]];
    dialogo(`<div class="dlg-h"><h3>${cod}: descrever o ${parte}</h3></div>
      <div class="fields" style="grid-template-columns:1fr"><div class="field"><label for="pf-pt">O que diz ou mostra</label><textarea id="pf-pt" rows="3" placeholder="${parte === 'gancho' ? 'Ex.: O sol do meio-dia está tirando o valor do seu carro' : parte === 'corpo' ? 'Ex.: Depoimento do cliente ao lado do carro' : 'Ex.: Chama no WhatsApp e pede seu orçamento'}">${esc(pecaTxt(cod))}</textarea></div></div>
      <div class="dlg-acts"><button class="btn ghost" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="pfPecaSalvar" data-k="${cod}">Salvar</button></div>`);
  };
  ACT.pfPecaSalvar = (x) => { if (!pode()) return; dhxSalvar('performance', 'pp-' + x.dataset.k, { tipo: 'peca', codigo: x.dataset.k, texto: $('#pf-pt').value.trim() }); fecharDlg(); render(); toast('Descrição salva.'); };
  if (!ACT.dlgFechar) ACT.dlgFechar = () => fecharDlg();

  function briefing() {
    const Z = analisar(), pt = partes(Z), T = Z.T, emp = document.title.split('·')[0].replace(/^Sistema\s+/i, '').trim() || 'a empresa';
    const linha = (p, nome) => { const B = pt[p]; return B.itens.filter((x) => x.ok).slice(0, 4).map((x, i) => `  ${i + 1}. ${x.cod}${pecaTxt(x.cod) ? ' "' + pecaTxt(x.cod) + '"' : ''}: ${pc(x.p)} ${B.def.nome} (média ${pc(B.def.media)}; ${x.amostra})${x === B.melhor && x.estado === 'empate' ? ' [empate técnico]' : ''}`).join('\n') || `  (sem amostra suficiente de ${nome})`; };
    const fr = [pt.gancho.melhor, pt.corpo.melhor, pt.cta.melhor].filter(Boolean).map((x) => x.cod).join('_');
    return `BRIEFING DE CRIATIVOS · ${emp} · estética automotiva
Período: ${fdate(Z.P.ini)} a ${fdate(Z.P.fim)} (${Z.P.n} dias fechados)
Conta: ${fmt(T.gasto)} investidos, ${n0(T.leads)} leads, CPL ${T.leads ? fmt(T.cpl) : '—'}, CTR ${pc(T.ctr, 2)}${T.v3s ? `, gancho ${pc(T.hook)}, retenção ${pc(T.ret)}` : ''}.
Vendas rastreadas: ${n0(Z.at.vendas)} (${fmt(Z.at.receita)}).

GANCHOS (3 primeiros segundos), do melhor para o pior:
${linha('gancho', 'gancho')}

CORPOS (meio do vídeo):
${linha('corpo', 'corpo')}

CTAs (chamada final):
${linha('cta', 'CTA')}

Frankenstein sugerido: ${fr || '(falta amostra)'}

O QUE PRECISO QUE VOCÊ FAÇA:
1. Roteiro do Frankenstein ${fr}: gancho (até 3s, uma frase), corpo (15 a 25s, cenas e falas) e CTA (até 5s), pronto para gravar no celular.
2. 5 ganchos novos no mesmo ângulo do vencedor, cada um com até 12 palavras e a primeira cena descrita. Numere a partir do próximo código livre.
3. 2 variações do CTA vencedor.
4. Para cada peça nova, o nome no padrão G##_C##_A## · descrição, para eu subir no Gerenciador.
5. Diga o que NÃO repetir, com base nos piores números acima.
Regras: público local de estética automotiva (PPF, vitrificação, polimento), linguagem simples, sem promessa que não dá para cumprir.`;
  }
  ACT.pfBriefing = () => {
    const t = briefing();
    dialogo(`<div class="dlg-h"><h3>Briefing para o Claude</h3><span class="faint" style="font-size:12.5px">Copie e cole numa conversa com o Claude: ele devolve os roteiros prontos para gravar.</span></div>
      <textarea id="pf-br" class="pf-pre" readonly>${esc(t)}</textarea>
      <div class="dlg-acts"><button class="btn ghost" data-a="dlgFechar">Fechar</button><button class="btn pri" data-a="pfCopiar" data-k="pf-br">Copiar</button></div>`);
  };
  ACT.pfCopiar = (x) => {
    const el = document.getElementById(x.dataset.k); if (!el) return;
    const t = el.value != null ? el.value : el.textContent;
    const ok = () => toast('Copiado.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => { el.select && el.select(); document.execCommand('copy'); ok(); });
    else { el.select && el.select(); document.execCommand('copy'); ok(); }
  };

  // ======================= IMPORTAR DADOS =======================
  function lerCSV(txt) {
    txt = String(txt || '').replace(/^\uFEFF/, '');
    const prim = txt.split(/\r?\n/)[0] || '', sep = [';', '\t', ','].map((s) => [s, prim.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = []; let row = [], cel = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cel += '"'; i++; } else q = false; } else cel += ch; continue; }
      if (ch === '"') q = true; else if (ch === sep) { row.push(cel); cel = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cel); out.push(row); row = []; cel = ''; } else cel += ch;
    }
    if (cel || row.length) { row.push(cel); out.push(row); }
    return { sep, linhas: out.filter((r) => r.some((c) => String(c).trim())) };
  }
  const numero = (s, sep) => {
    s = String(s == null ? '' : s).trim().replace(/R\$|\s|%/g, '');
    if (!s || s === '-' || s === '--') return 0;
    const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0) s = sep !== ';' && /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (p >= 0 && sep === ';' && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const v = parseFloat(s); return isFinite(v) ? v : 0;
  };
  const dataISO = (s) => {
    s = String(s || '').trim(); let m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) return `${m[1]}-${m[2]}-${m[3]}`;
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return '';
  };
  const CAMPOS_M = {
    data: ['dia', 'day', 'data', 'date', 'inicio dos relatorios', 'reporting starts'], anuncio: ['nome do anuncio', 'ad name', 'anuncio', 'criativo'],
    campanha: ['nome da campanha', 'campaign name', 'campanha'], conjunto: ['nome do conjunto de anuncios', 'ad set name', 'conjunto de anuncios'],
    gasto: ['valor usado', 'amount spent', 'gasto', 'investimento', 'valor gasto'], imp: ['impressoes', 'impressions'], alc: ['alcance', 'reach'],
    cli: ['cliques no link', 'link clicks', 'cliques', 'clicks'], v3s: ['reproducoes de video de 3 segundos', '3-second video plays', 'visualizacoes de 3 segundos', 'reproducoes de 3 segundos'],
    thru: ['thruplays', 'thruplay', 'reproducoes do video ate 50%', 'video plays at 50%'], leads: ['leads', 'conversas por mensagem iniciadas', 'messaging conversations started', 'resultados', 'results'],
  };
  const CAMPOS_T = { tel: ['telefone', 'whatsapp', 'celular', 'phone', 'tel', 'fone'], nome: ['nome', 'name', 'cliente', 'lead'], data: ['data', 'date', 'dia', 'criado em', 'created at', 'data de entrada'],
    anuncio: ['utm_content', 'utm content', 'anuncio', 'nome do anuncio', 'ad name', 'criativo'] };
  function mapear(cab, campos) {
    const h = cab.map(norm), usado = new Set(), m = {};
    Object.entries(campos).forEach(([k, cands]) => { for (const c of cands) { const i = h.findIndex((x, j) => !usado.has(j) && (x === c || x.startsWith(c + ' (') || x.startsWith(c + ' -'))); if (i >= 0) { m[k] = i; usado.add(i); break; } } });
    return m;
  }
  function analisarImport(txt) {
    const { sep, linhas } = lerCSV(txt);
    if (linhas.length < 2) return { erro: 'Não encontrei linhas. Cole a planilha com o cabeçalho na primeira linha.' };
    const cab = linhas[0], mM = mapear(cab, CAMPOS_M), mT = mapear(cab, CAMPOS_T);
    const mQ = mapear(cab, { regiao: ['regiao', 'region', 'estado', 'cidade', 'dma'], plataforma: ['plataforma', 'platform', 'publisher platform'], posicionamento: ['posicionamento', 'placement', 'posicionamento da plataforma', 'platform position'] });
    if ((mQ.regiao != null || mQ.posicionamento != null || mQ.plataforma != null) && (mM.gasto != null || mM.imp != null)) {
      if (mM.data == null) return { erro: 'Falta a coluna de data (Detalhamento > Por tempo > Dia, ou o início do relatório).' };
      const dim = mQ.regiao != null ? 'regiao' : 'posicionamento', g = {}; let ign = 0;
      linhas.slice(1).forEach((r) => {
        const data = dataISO(r[mM.data]), valor = dim === 'regiao' ? String(r[mQ.regiao] || '').trim() : [mQ.plataforma, mQ.posicionamento].filter((i) => i != null).map((i) => String(r[i] || '').trim()).filter(Boolean).join(' · ');
        const anuncio = mM.anuncio != null ? String(r[mM.anuncio] || '').trim() : '';
        if (!data || !valor || /^total/i.test(valor + anuncio)) { ign++; return; }
        const id = 'pq-' + dim + '-' + data + '-' + hash(anuncio + '|' + valor), x = (g[id] = g[id] || { tipo: 'quebra', dim, valor, data, anuncio, gasto: 0, imp: 0, cli: 0, leads: 0 });
        ['gasto', 'imp', 'cli', 'leads'].forEach((k) => { if (mM[k] != null) x[k] = Math.round((x[k] + numero(r[mM[k]], sep)) * 100) / 100; });
      });
      const itens = Object.entries(g), datas = itens.map(([, x]) => x.data).sort();
      return { tipo: 'quebra', dim, itens, ignoradas: ign, de: datas[0], ate: datas[datas.length - 1], anuncios: new Set(itens.map(([, x]) => x.valor)).size, colunas: [dim === 'regiao' ? 'região' : 'plataforma/posicionamento', 'data', 'gasto', 'impressões', 'cliques', 'leads'].filter((c, i) => i < 2 || mM[['gasto', 'imp', 'cli', 'leads'][i - 2]] != null), faltam: [] };
    }
    if (mM.anuncio != null && (mM.gasto != null || mM.imp != null)) {
      if (mM.data == null) return { erro: 'Falta a coluna de data. No Gerenciador, use Detalhamento > Por tempo > Dia antes de exportar.' };
      const g = {}; let semData = 0;
      linhas.slice(1).forEach((r) => {
        const data = dataISO(r[mM.data]), anuncio = String(r[mM.anuncio] || '').trim();
        if (!data || !anuncio || /^total/i.test(anuncio)) { semData++; return; }
        const id = 'pm-' + data + '-' + hash(anuncio), x = (g[id] = g[id] || { tipo: 'metrica', data, anuncio, campanha: '', conjunto: '', gasto: 0, imp: 0, alc: 0, cli: 0, v3s: 0, thru: 0, leads: 0 });
        if (mM.campanha != null && !x.campanha) x.campanha = String(r[mM.campanha] || '').trim();
        if (mM.conjunto != null && !x.conjunto) x.conjunto = String(r[mM.conjunto] || '').trim();
        ['gasto', 'imp', 'alc', 'cli', 'v3s', 'thru', 'leads'].forEach((k) => { if (mM[k] != null) x[k] = Math.round((x[k] + numero(r[mM[k]], sep)) * 100) / 100; });
      });
      const itens = Object.entries(g), datas = itens.map(([, x]) => x.data).sort();
      return { tipo: 'metrica', itens, ignoradas: semData, de: datas[0], ate: datas[datas.length - 1], anuncios: new Set(itens.map(([, x]) => x.anuncio)).size,
        colunas: Object.keys(mM).map((k) => ({ data: 'data', anuncio: 'anúncio', campanha: 'campanha', conjunto: 'conjunto', gasto: 'gasto', imp: 'impressões', alc: 'alcance', cli: 'cliques no link', v3s: 'views de 3s', thru: 'ThruPlay', leads: 'leads' })[k]),
        faltam: ['v3s', 'thru', 'leads', 'alc'].filter((k) => mM[k] == null).map((k) => ({ v3s: 'views de 3s (para o gancho)', thru: 'ThruPlay (para o corpo)', leads: 'leads ou conversas iniciadas', alc: 'alcance (para a frequência)' })[k]) };
    }
    if (mT.anuncio != null && (mT.tel != null || mT.nome != null)) {
      const g = {}; let ign = 0;
      linhas.slice(1).forEach((r) => {
        const tel = mT.tel != null ? String(r[mT.tel] || '').trim() : '', nome = mT.nome != null ? String(r[mT.nome] || '').trim() : '', anuncio = String(r[mT.anuncio] || '').trim(), data = mT.data != null ? dataISO(r[mT.data]) : '';
        if (!anuncio || !data || !chaveTel(tel, nome)) { ign++; return; }
        g['pt-' + hash(chaveTel(tel, nome) + '|' + anuncio + '|' + data)] = { tipo: 'toque', data, tel, nome, anuncio };
      });
      const itens = Object.entries(g), datas = itens.map(([, x]) => x.data).sort();
      return { tipo: 'toque', itens, ignoradas: ign, de: datas[0], ate: datas[datas.length - 1], anuncios: new Set(itens.map(([, x]) => x.anuncio)).size, colunas: Object.keys(mT).map((k) => ({ tel: 'WhatsApp', nome: 'nome', data: 'data', anuncio: 'anúncio' })[k]), faltam: mT.tel == null ? ['telefone (sem ele, o lead não liga com a venda)'] : [] };
    }
    return { erro: `Não reconheci as colunas (${cab.slice(0, 8).map((c) => '“' + String(c).trim() + '”').join(', ')}). Precisa de "Nome do anúncio" com "Valor usado" e "Impressões" (planilha do Gerenciador) ou de telefone, data e anúncio (planilha de leads).` };
  }

  VIEWS.pfDados = () => {
    if (S.pfEscolha == null) S.pfDemo = false; // importar é sempre com os dados de verdade
    const met = Object.values(DHX.performance).filter((x) => x && x.tipo === 'metrica'), toq = Object.values(DHX.performance).filter((x) => x && x.tipo === 'toque');
    const dm = met.map((x) => x.data).sort(), dt = toq.map((x) => x.data).sort(), pv = S.pfPrev;
    const ads = [...new Set(met.map((x) => x.anuncio))].sort();
    return head('Importar dados', 'A planilha do Gerenciador de Anúncios e a lista de leads com o anúncio de onde vieram. Importar de novo o mesmo período só atualiza, não duplica.') + (S.pfDemo ? `<div class="pf-demo"><span>O exemplo está ligado nas outras telas. O que você importar aqui é salvo de verdade.</span><button class="btn sm" data-a="pfDemo" data-k="0">Sair do exemplo</button></div>` : '') + `
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('chart')}</i>Dias de anúncio salvos</span><span class="v">${n0(new Set(dm).size)}</span><span class="d">${dm.length ? `${fdate(dm[0])} a ${fdate(dm[dm.length - 1])}` : 'nada importado ainda'}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('layers')}</i>Anúncios</span><span class="v">${n0(ads.length)}</span><span class="d">${n0(met.length)} linhas (dia × anúncio)</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('users')}</i>Leads com anúncio</span><span class="v">${n0(toq.length)}</span><span class="d">${dt.length ? `${fdate(dt[0])} a ${fdate(dt[dt.length - 1])}` : 'nenhum registrado'}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('check')}</i>Vendas no sistema</span><span class="v">${n0(DB.filter((r) => r.status === 'Ganho').length)}</span><span class="d">cruzadas pelo telefone do cliente</span></div>
    </div>
    ${pode() ? `<section class="card dhx"><div class="card-h"><div><h3>Importar planilha</h3><span class="faint" style="font-size:12.5px">CSV do Gerenciador (por dia e por anúncio) ou lista de leads (telefone, data, anúncio)</span></div></div>
      <div class="fields" style="grid-template-columns:1fr">
        <div class="field"><label for="pf-arq">Arquivo CSV</label><input type="file" id="pf-arq" accept=".csv,.txt,text/csv"></div>
        <div class="field"><label for="pf-txt">Ou cole aqui (do Excel ou Google Planilhas, com o cabeçalho)</label><textarea id="pf-txt" rows="5" placeholder="Dia;Nome do anúncio;Valor usado (BRL);Impressões;Alcance;Cliques no link;Reproduções de vídeo de 3 segundos;ThruPlays;Leads"></textarea></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap"><button class="btn" data-a="pfLer">${ico('search')}Conferir antes de salvar</button></div>
      ${pv ? (pv.erro ? `<div class="it-aviso" style="margin-top:12px;color:var(--bad)">${esc(pv.erro)}</div>` : `<div class="it-aviso" style="margin-top:12px;line-height:1.6">
        <b>${pv.tipo === 'metrica' ? 'Planilha do Gerenciador' : pv.tipo === 'quebra' ? (pv.dim === 'regiao' ? 'Quebra por região' : 'Quebra por posicionamento') : 'Lista de leads'}:</b> ${n0(pv.itens.length)} ${pv.tipo === 'metrica' ? 'linhas (dia × anúncio)' : pv.tipo === 'quebra' ? 'linhas' : 'leads'}, ${n0(pv.anuncios)} ${pv.tipo === 'quebra' ? (pv.dim === 'regiao' ? 'região(ões)' : 'posicionamento(s)') : 'anúncio(s)'}, de ${fdate(pv.de)} a ${fdate(pv.ate)}.${pv.ignoradas ? ` ${n0(pv.ignoradas)} linha(s) sem data ou sem anúncio ficaram de fora.` : ''}<br>
        Colunas reconhecidas: ${pv.colunas.join(', ')}.${pv.faltam.length ? `<br><span style="color:var(--warn)">Faltam: ${pv.faltam.join('; ')}.</span>` : ''}
        <div style="margin-top:10px"><button class="btn pri" data-a="pfSalvar">${ico('check')}Salvar ${n0(pv.itens.length)} ${pv.tipo === 'toque' ? 'leads' : 'linhas'}</button> <button class="btn ghost" data-a="pfCancelar">Cancelar</button></div></div>`) : ''}
    </section>
    ${ads.length ? `<section class="card dhx"><div class="card-h"><div><h3>Limpar antes de calcular</h3><span class="faint" style="font-size:12.5px">Marque os anúncios de teste interno: eles saem de todas as contas (não apaga nada)</span></div></div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow:auto">${ads.map((a) => `<label style="display:flex;gap:10px;align-items:center;font-size:13.5px;cursor:pointer"><input type="checkbox" data-pfign="${esc(a)}" ${ignorados().has(a) && !S.pfDemo ? 'checked' : ''} ${S.pfDemo ? 'disabled' : ''}> ${esc(a)}${ignorados().has(a) ? ' ' + chip('neu', 'fora das contas') : ''}</label>`).join('')}</div>
      <span class="faint" style="font-size:12px;display:block;margin-top:8px">Lead sem contato (não deixou telefone) já fica de fora sozinho.</span></section>` : ''}
    <section class="card dhx"><div class="card-h"><div><h3>Registrar um lead</h3><span class="faint" style="font-size:12.5px">Quando a pessoa chega pelo WhatsApp e diz o código do anúncio (ou volta por outro anúncio)</span></div></div>
      <div class="fields">
        <div class="field"><label for="pf-tn">Nome</label><input id="pf-tn" placeholder="Nome do cliente"></div>
        <div class="field"><label for="pf-tt">WhatsApp</label><input id="pf-tt" type="tel" placeholder="(11) 99999-9999"></div>
        <div class="field"><label for="pf-ta">Anúncio</label><input id="pf-ta" list="pf-ads" placeholder="G03_C01_A02 · ..."><datalist id="pf-ads">${ads.map((a) => `<option value="${esc(a)}">`).join('')}</datalist></div>
        <div class="field"><label for="pf-td">Data</label><input id="pf-td" type="date" value="${hoje()}"></div>
      </div>
      <div style="margin-top:10px"><button class="btn pri" data-a="pfToque">${ico('plus')}Registrar</button></div>
      ${toq.length ? `<div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Data</th><th>Nome</th><th>WhatsApp</th><th>Anúncio</th></tr></thead><tbody>${[...toq].sort((a, b) => (a.data < b.data ? 1 : -1)).slice(0, 12).map((t) => `<tr><td>${fdate(t.data)}</td><td>${esc(t.nome || '')}</td><td>${esc(t.tel || '')}</td><td>${esc(t.anuncio)}</td></tr>`).join('')}</tbody></table></div><span class="faint" style="font-size:12px">Os 12 mais recentes de ${n0(toq.length)}.</span>` : ''}
    </section>` : ''}
    <section class="card dhx"><div class="card-h"><div><h3>Como exportar do Gerenciador de Anúncios</h3></div></div>
      <ol class="pf-passos">
        <li><b>Abra o Gerenciador e escolha o nível "Anúncios"</b>Selecione o período (ex.: últimos 30 dias).</li>
        <li><b>Colunas</b>Personalizar colunas e marque: Valor usado, Impressões, Alcance, Cliques no link, Leads (ou Conversas por mensagem iniciadas), Reproduções de vídeo de 3 segundos e ThruPlays.</li>
        <li><b>Detalhamento por dia</b>Detalhamento > Por tempo > Dia. Sem isso não dá para ver tendência.</li>
        <li><b>Exportar</b>Relatórios > Exportar dados da tabela > CSV. Suba o arquivo aqui. Faça isso 1 vez por semana.</li>
        <li><b>Quebras (arquivos separados)</b>Repita com Detalhamento > Por entrega > Plataforma e posicionamento, e depois com Região. Cada um vira uma tabela em Anúncios e atribuição.</li>
      </ol></section>`;
  };
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || t.id !== 'pf-arq' || !t.files || !t.files[0]) return;
    const fr = new FileReader(); fr.onload = () => { const ta = document.getElementById('pf-txt'); if (ta) ta.value = String(fr.result || ''); S.pfPrev = analisarImport(String(fr.result || '')); S.pfTxt = String(fr.result || ''); render(); };
    fr.readAsText(t.files[0], 'utf-8');
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-pfign') || !pode() || S.pfDemo) return;
    const ig = new Set(((DHX.performance.cfg || {}).ignorar) || []), n = t.getAttribute('data-pfign');
    t.checked ? ig.add(n) : ig.delete(n);
    dhxSalvar('performance', 'cfg', { ...(DHX.performance.cfg || {}), tipo: 'cfg', ignorar: [...ig].sort() }); render();
  });
  ACT.pfLer = () => { const t = ($('#pf-txt') || {}).value || ''; S.pfTxt = t; S.pfPrev = analisarImport(t); render(); };
  ACT.pfCancelar = () => { S.pfPrev = null; S.pfTxt = ''; render(); };
  ACT.pfSalvar = () => {
    const pv = S.pfPrev; if (!pode() || !pv || !pv.itens) return;
    const agora = new Date().toISOString(), por = (A || {}).nome || '';
    pv.itens.forEach(([id, x]) => dhxSalvar('performance', id, { ...x, importadoEm: agora, por }));
    S.pfPrev = null; S.pfTxt = ''; render(); toast(`${n0(pv.itens.length)} ${pv.tipo === 'toque' ? 'leads salvos' : 'linhas salvas'}.`);
  };
  ACT.pfToque = () => {
    if (!pode()) return;
    const nome = $('#pf-tn').value.trim(), tel = $('#pf-tt').value.trim(), anuncio = $('#pf-ta').value.trim(), data = $('#pf-td').value || hoje();
    if (!anuncio || !chaveTel(tel, nome)) { toast('Preencha o WhatsApp (ou o nome) e o anúncio.', 'bad'); return; }
    dhxSalvar('performance', 'pt-' + hash(chaveTel(tel, nome) + '|' + anuncio + '|' + data), { tipo: 'toque', data, tel, nome, anuncio, por: (A || {}).nome || '', criadoEm: new Date().toISOString() });
    render(); toast('Lead registrado.');
  };

  // ======================= RELATÓRIOS =======================
  const relHtml = (r, ant) => `<article class="pf-achado" style="grid-template-columns:minmax(0,1fr)"><div>
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline"><h4 style="margin:0">${r.salvo ? 'Relatório de ' + fdate(r.data) : 'Leitura de agora (prévia)'}</h4><span class="faint" style="font-size:12.5px">${r.janela} dias · ${fdate(r.de)} a ${fdate(r.ate)}${r.por ? ' · por ' + esc(r.por) : ''}</span></div>
      <p class="pf-veredito" style="margin:8px 0 10px">${esc(r.veredito)}</p>
      <div class="kpis" style="margin-bottom:10px">${r.numeros.map(([n, v, d]) => `<div class="kpi"><span class="k">${n}</span><span class="v" style="font-size:22px">${v}</span><span class="d">${d ? d + ' contra o período anterior' : ''}</span></div>`).join('')}</div>
      <dl><dt>Ações</dt><dd>${r.acoes.length ? `<ol style="margin:0;padding-left:18px">${r.acoes.map((a) => `<li>${esc(a.t)}${a.ok ? ' ' + chip('warn', 'precisa do seu OK') : ''}</li>`).join('')}</ol>` : 'Seguir o plano de 7 dias.'}</dd>
        <dt>Ponto cego</dt><dd>${esc(r.cego)}${r.naoLido && r.naoLido.length ? `<br><span class="faint" style="font-size:12.5px">Também não lido: ${r.naoLido.map(esc).join(' ')}</span>` : ''}</dd>
        ${ant ? `<dt>Desde o anterior</dt><dd>CPL ${fmt(ant.kpi.cpl)} → <b>${fmt(r.kpi.cpl)}</b> (${var_(div(r.kpi.cpl, ant.kpi.cpl) - 1)}) · leads ${n0(ant.kpi.leads)} → <b>${n0(r.kpi.leads)}</b> · vendas ${n0(ant.kpi.vendas)} → <b>${n0(r.kpi.vendas)}</b></dd>` : ''}</dl></div></article>`;
  VIEWS.pfRelatorios = () => {
    auto();
    const Z = analisar(), cab = head('Relatórios', 'O formato do analista: veredito em uma ou duas frases, até 3 números, até 3 ações (marcando o que precisa do seu OK) e um ponto cego para medir na próxima leitura.', dir());
    if (!Z.temDados) return cab + faixaDemo() + vazio('Aqui ficam os relatórios do dia, da semana e do mês, para comparar uma leitura com a outra.');
    const ag = montarRelatorio(), salvos = Object.values(fonte()).filter((x) => x && x.tipo === 'relatorio').sort((a, b) => ((b.criadoEm || b.data) > (a.criadoEm || a.data) ? 1 : -1));
    return cab + faixaDemo() + topo() + cedo() + `
    <section class="card dhx"><div class="card-h"><div><h3>Leitura de agora</h3><span class="faint" style="font-size:12.5px">Com o período escolhido acima. Salve para comparar com a próxima.</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" data-a="pfRelCopiar">${ico('doc')}Copiar texto</button>${pode() && !S.pfDemo ? `<button class="btn sm pri" data-a="pfRelSalvar">${ico('check')}Salvar relatório</button>` : ''}</div></div>
      ${relHtml(ag, salvos[0])}</section>
    <section class="card dhx"><div class="card-h"><div><h3>Cadência</h3></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quando</th><th>O que olhar</th><th>Janela</th></tr></thead><tbody>
        <tr><td><b>Todo dia</b></td><td>Gasto, custo por lead e anomalia (pico ou queda). Não decide nada com 1 dia.</td><td>7 dias</td></tr>
        <tr><td><b>Toda semana</b></td><td>Tendência, peças (gancho, corpo, CTA), público e posicionamento. Matar, guardar ou escalar.</td><td>14 dias</td></tr>
        <tr><td><b>Todo mês</b></td><td>Funil inteiro: do anúncio à venda, custo por lead qualificado e ROAS.</td><td>30 dias</td></tr>
        <tr><td><b>A cada 3 meses</b></td><td>Canal e verba: quanto vai para cada canal no próximo trimestre.</td><td>90 dias</td></tr>
      </tbody></table></div></section>
    <section class="card dhx"><div class="card-h"><div><h3>Relatórios salvos</h3></div></div>
      ${salvos.length ? `<div class="pf-achados">${salvos.slice(0, 12).map((r, i) => relHtml({ ...r, salvo: true }, salvos[i + 1])).join('')}</div>` : '<div class="empty">Nenhum relatório salvo ainda.</div>'}</section>`;
  };
  const relTexto = (r) => `RELATÓRIO DE PERFORMANCE · ${fdate(r.data)} · ${r.janela} dias (${fdate(r.de)} a ${fdate(r.ate)})\n\nVeredito: ${r.veredito}\n\nNúmeros:\n${r.numeros.map(([n, v, d]) => `- ${n}: ${v}${d ? ' (' + d + ' contra o período anterior)' : ''}`).join('\n')}\n\nAções:\n${r.acoes.map((a, i) => `${i + 1}. ${a.t}${a.ok ? ' [precisa do seu OK]' : ''}`).join('\n') || '- Seguir o plano de 7 dias.'}\n\nPonto cego: ${r.cego}`;
  ACT.pfRelSalvar = () => { if (!pode() || S.pfDemo) return; const r = montarRelatorio(); dhxSalvar('performance', 'rel-' + r.data + '-' + r.janela, { ...r, criadoEm: new Date().toISOString(), por: (A || {}).nome || '' }); render(); toast('Relatório salvo.'); };
  ACT.pfRelCopiar = () => {
    const t = relTexto(montarRelatorio());
    dialogo(`<div class="dlg-h"><h3>Relatório em texto</h3><span class="faint" style="font-size:12.5px">Para mandar no WhatsApp ou no e-mail.</span></div><textarea id="pf-rel" class="pf-pre" readonly>${esc(t)}</textarea><div class="dlg-acts"><button class="btn ghost" data-a="dlgFechar">Fechar</button><button class="btn pri" data-a="pfCopiar" data-k="pf-rel">Copiar</button></div>`);
  };

  // ======================= COMO MONTAR =======================
  VIEWS.pfGuia = () => {
    auto();
    const prox = (() => { const c = { G: 0, C: 0, A: 0 }; Object.values(DHX.performance).forEach((x) => { if (x && x.tipo === 'metrica') { const k = codigos(x.anuncio); if (k.gancho) c.G = Math.max(c.G, +k.gancho.slice(1)); if (k.corpo) c.C = Math.max(c.C, +k.corpo.slice(1)); if (k.cta) c.A = Math.max(c.A, +k.cta.slice(1)); } }); return c; })();
    const utm = 'utm_source=meta&utm_medium=pago&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{placement}}';
    return head('Como montar o Frankenstein', 'O caminho para medir cada parte do anúncio, juntar as que vencem e repetir toda semana.', `<button class="btn sm" data-a="pfBriefing">${ico('doc')}Briefing para o Claude</button>`) + `
    <section class="card dhx"><div class="card-h"><div><h3>O ciclo de toda semana</h3></div></div>
      <div class="pf-ciclo">
        <div><b>1. Gravar em partes</b>3 a 5 ganchos, 2 ou 3 corpos e 2 CTAs, gravados separados. A edição junta as combinações.</div>
        <div><b>2. Nomear com código</b>Cada anúncio leva no nome os códigos das partes: G##_C##_A##.</div>
        <div><b>3. Rodar e rastrear</b>Verba igual, mesmo público. Cada lead fica registrado com o anúncio de onde veio.</div>
        <div><b>4. Ler e juntar</b>Importa a semana aqui. O melhor gancho + o melhor corpo + o melhor CTA viram o Frankenstein da próxima rodada.</div>
      </div></section>
    <section class="card dhx pf-guia"><div class="card-h"><div><h3>Passo a passo</h3></div></div>
      <ol class="pf-passos">
        <li><b>Padrão de nome (o mais importante)</b>G = gancho (os 3 primeiros segundos), C = corpo (o meio: prova, demonstração, depoimento), A = CTA (a chamada final). Exemplo: <code>G03_C01_A02 · Sol estraga a pintura</code>. Gancho novo ganha número novo; nunca reaproveite um número para outra peça.
          <div class="fields" style="margin-top:10px;max-width:640px">
            <div class="field"><label for="pf-ng">Gancho</label><input id="pf-ng" data-pfnome type="number" min="1" value="${prox.G + 1}"></div>
            <div class="field"><label for="pf-nc">Corpo</label><input id="pf-nc" data-pfnome type="number" min="1" value="${Math.max(1, prox.C)}"></div>
            <div class="field"><label for="pf-na">CTA</label><input id="pf-na" data-pfnome type="number" min="1" value="${Math.max(1, prox.A)}"></div>
            <div class="field"><label for="pf-nd">Descrição curta</label><input id="pf-nd" data-pfnome placeholder="Sol estraga a pintura"></div>
          </div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap"><div class="pf-nomeado" id="pf-nome-res">${'G' + String(prox.G + 1).padStart(2, '0')}_C${String(Math.max(1, prox.C)).padStart(2, '0')}_A${String(Math.max(1, prox.A)).padStart(2, '0')}</div><button class="btn sm" data-a="pfCopiar" data-k="pf-nome-res">Copiar</button></div></li>
        <li><b>Gravar em módulos</b>Grave cada gancho como um clipe de até 3 segundos, cada corpo de 15 a 25 segundos e cada CTA de até 5 segundos. No CapCut (ou similar), monte as combinações: 3 ganchos × 1 corpo × 1 CTA já dá 3 anúncios para testar só o gancho.</li>
        <li><b>Rastrear de onde veio cada lead</b>
          Anúncio com site ou formulário: em "Parâmetros de URL" do anúncio, cole <code id="pf-utm">${utm}</code> <button class="btn sm ghost" data-a="pfCopiar" data-k="pf-utm">Copiar</button><br>
          Anúncio de WhatsApp: coloque o código na mensagem pronta, ex.: <code>Olá! Quero um orçamento (G03)</code>. Quem atende registra o lead em "Importar dados" com o anúncio. Se a pessoa voltar por outro anúncio, registre de novo: é isso que mostra o anúncio que abriu a porta e o que fechou.<br>
          O telefone liga o lead à venda: a venda ganha no sistema, com o mesmo WhatsApp, entra como venda rastreada.</li>
        <li><b>Testar do jeito certo</b>Um teste por vez (só o gancho, ou só o corpo). Mesma verba e mesmo público para todos. Não mexa nos 3 a 4 primeiros dias, com menos de 1.000 impressões ou por queda de um dia só.</li>
        <li><b>Importar toda semana</b>Exporte do Gerenciador por dia e por anúncio (veja "Importar dados") e suba aqui. A tela calcula sozinha os percentuais de gancho, corpo e CTA.</li>
        <li><b>Ler os números</b>Gancho: % que assiste 3 segundos. Corpo: dos que ficaram, % que assiste até o fim. CTA: dos que assistiram, % que clica. Só compare com 3 dias ou 50 cliques; faixas que se encostam são empate técnico.</li>
        <li><b>Juntar o Frankenstein e repetir</b>O melhor de cada parte vira um anúncio novo, que disputa com o campeão atual e com 2 ganchos novos. O que perde sai; o que ganha vira a base da próxima semana.</li>
      </ol></section>
    <section class="card dhx"><div class="card-h"><div><h3>Pronto para o Claude executar</h3><span class="faint" style="font-size:12.5px">O briefing junta os números da tela num texto: cole numa conversa com o Claude e ele devolve roteiros, ganchos novos e os nomes no padrão</span></div><button class="btn pri sm" data-a="pfBriefing">${ico('doc')}Gerar briefing</button></div>
      <ul class="it-lista">
        <li><span class="ic">${ico('check')}</span><span><b>Roteiro do Frankenstein</b>Gancho, corpo e CTA prontos para gravar no celular.</span></li>
        <li><span class="ic">${ico('check')}</span><span><b>5 ganchos novos no ângulo do vencedor</b>Cada um com a primeira cena descrita e o código já numerado.</span></li>
        <li><span class="ic">${ico('check')}</span><span><b>O que não repetir</b>Com base nas partes que ficaram abaixo da média.</span></li>
      </ul></section>`;
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-pfnome')) return;
    const v = (id) => String(Math.max(1, +(document.getElementById(id) || {}).value || 1)).padStart(2, '0'), d = ((document.getElementById('pf-nd') || {}).value || '').trim();
    const el = document.getElementById('pf-nome-res'); if (el) el.textContent = `G${v('pf-ng')}_C${v('pf-nc')}_A${v('pf-na')}${d ? ' · ' + d : ''}`;
  });

  try { render(); } catch (e) {}
})();
