// 5º setor: Inteligência de mercado (em teste, só para as empresas listadas em src/lib/pagina-empresa.ts).
// Junta dados públicos do mercado (cada número com a fonte e o link) com os números da própria empresa:
// preços por região, concorrentes, LTV, indicação, tráfego pago e um plano de ações com pesquisa por trás.
// O que o dono anota (estado das ações, concorrentes, região) fica na coleção "inteligencia" (só administrador).
(function () {
  const A = window.DH_ACESSO;
  if (A && !A.admin) return;
  if (!window.dhG || typeof DEPTS === 'undefined') return;
  const G = window.dhG;
  window.DHX = window.DHX || {};
  if (!DHX.inteligencia) DHX.inteligencia = {};
  const pode = () => !A || !!A.admin;

  const css = document.createElement('style');
  css.textContent = `
    :root{--int:#0B8FAE} :root[data-theme="dark"]{--int:#3EC1DE}
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--int:#3EC1DE} }
    .app[data-dept="inteligencia"],.dlg[data-dept="inteligencia"]{--acc:var(--int)}
    .dept.d5{--dc:var(--int)}
    .it-ind{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
    .it-c{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--surface);display:flex;flex-direction:column;gap:6px;min-width:0}
    .it-c .k{font-size:12.5px;color:var(--muted);font-weight:600}
    .it-c .v{font:700 22px/1.15 var(--f-body);font-variant-numeric:tabular-nums;color:var(--fg)}
    .it-c .v small{font-size:13px;font-weight:600;color:var(--ok);margin-left:6px}
    .it-c .v small.neg{color:var(--bad)}
    .it-c p{margin:0;font-size:13.5px;line-height:1.45;color:var(--fg)}
    .it-c .so{font-size:12px;color:var(--faint);margin-top:auto}
    .it-fonte{font-size:12px;color:var(--faint)}
    .it-fonte a,.it-c .so a,.it-acao a,.it-fontes a{color:var(--acc);text-decoration:none;font-weight:600}
    .it-fonte a:hover,.it-c .so a:hover,.it-acao a:hover,.it-fontes a:hover{text-decoration:underline}
    .it-aviso{font-size:13px;color:var(--muted);background:var(--surface-3);border-radius:12px;padding:10px 12px;line-height:1.45}
    .it-lista{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
    .it-lista li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;align-items:start;font-size:14px;line-height:1.45}
    .it-lista li .ic{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--acc)}
    .it-lista li .ic .i{width:15px;height:15px}
    .it-lista b{display:block;margin-bottom:2px}
    .it-pos{display:inline-block;font-size:12px;font-weight:700;padding:3px 8px;border-radius:7px}
    .it-pos.baixo{background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)}
    .it-pos.dentro{background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok)}
    .it-pos.acima{background:color-mix(in srgb,var(--info) 16%,transparent);color:var(--info)}
    .it-faixa{position:relative;height:10px;border-radius:6px;background:var(--surface-3);min-width:140px}
    .it-faixa i{position:absolute;top:0;bottom:0;border-radius:6px;background:color-mix(in srgb,var(--acc) 40%,transparent)}
    .it-faixa b{position:absolute;top:-4px;width:4px;height:18px;border-radius:3px;background:var(--fg);transform:translateX(-2px)}
    .it-acoes{display:flex;flex-direction:column;gap:12px}
    .it-acao{border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--surface);display:flex;flex-direction:column;gap:10px}
    .it-acao.feito{opacity:.72}
    .it-acao .t{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
    .it-acao h4{margin:0;font-size:16px;line-height:1.3}
    .it-acao .tags{display:flex;gap:6px;flex-wrap:wrap}
    .it-acao .por{font-size:13.5px;line-height:1.5;color:var(--fg)}
    .it-acao .por p{margin:0 0 6px}
    .it-acao ol{margin:0;padding-left:20px;font-size:13.5px;line-height:1.5;display:flex;flex-direction:column;gap:3px}
    .it-acao .seu{font-size:13px;border-left:3px solid var(--acc);padding:6px 10px;background:color-mix(in srgb,var(--acc) 6%,transparent);border-radius:0 10px 10px 0}
    .it-acao .rod{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between}
    .it-acao .meta{font-size:12.5px;color:var(--muted)}
    .it-prio{font:700 11px/1 var(--f-body);padding:5px 8px;border-radius:7px;letter-spacing:.02em;white-space:nowrap}
    .it-prio.p3{background:color-mix(in srgb,var(--bad) 15%,transparent);color:var(--bad)}
    .it-prio.p2{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
    .it-prio.p1{background:var(--surface-3);color:var(--muted)}
    .it-sim{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:18px}
    @media (max-width:900px){ .it-sim{grid-template-columns:minmax(0,1fr)} }
    .it-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
    .it-res .it-c .v{font-size:19px}
    .it-fontes{margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:var(--muted);columns:2 380px;column-gap:28px}
    .it-fontes li{break-inside:avoid;margin-bottom:4px}
    .it-tabela td,.it-tabela th{vertical-align:top}
    .it-tabela{min-width:760px}
    @media (max-width:900px){
      .depts .dept{justify-items:center;text-align:center;padding:8px 3px;min-width:0}
      .depts .dept > span:nth-child(2){min-width:0;max-width:100%}
      .depts .dept strong{display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    }
  `;
  document.head.appendChild(css);

  DEPTS.inteligencia = { n: 5, icon: 'target', nome: 'Inteligência', etapa: 'Etapa 5 · Mercado', user: (A || window.DH_VITRINE || {}).nome || 'Diretoria', papel: 'Diretoria',
    menu: [['intMercado', 'Mercado e tendências', 'trend'], ['intPrecos', 'Preços e concorrentes', 'coins'], ['intClientes', 'Clientes, LTV e indicação', 'users'],
      ['intTrafego', 'Tráfego e projeção', 'chart'], ['intAcoes', 'Plano de ações', 'check']] };

  // ======================= FONTES (pesquisa de dez/2026) =======================
  const F = {
    fenauto: ['Fenauto via O Povo — usados batem recorde em 2025 (jan/2026)', 'https://www.opovo.com.br/noticias/veiculos/2026/01/07/veiculos-usados-batem-recorde-de-vendas-em-2025.html'],
    fenabrave: ['Fenabrave via Agência Brasil — automóveis e comerciais leves +2,58% em 2025 (jan/2026)', 'https://agenciabrasil.ebc.com.br/economia/noticia/2026-01/venda-de-automoveis-e-comerciais-leves-cresce-258-em-2025'],
    suv: ['Fenabrave via A Tarde — SUVs dominam 54% do mercado (2025)', 'https://atarde.com.br/autos/suvs-ja-dominam-54-do-mercado-e-acirram-disputa-1381508'],
    suv26: ['Webmotors — SUVs superam 61% dos emplacamentos (2026)', 'https://www.webmotors.com.br/wm1/mercado-automotivo/suvs-61-por-cento-emplacamentos-brasil'],
    abve: ['ABVE — eletrificados chegam a 224 mil em 2025', 'https://abve.org.br/eletrificados-crescem-dez-vezes-mais-do-que-conjunto-do-mercado-em-2025-com-224-mil-veiculos-vendidos/'],
    sindipecas: ['Sindipeças — Relatório da Frota Circulante 2025', 'https://sindipecas.org.br/uploads/documentos/1745606295_Relatorio%20da%20frota%20circulante%20-%20abril25.pdf'],
    frota: ['Veloe/Fipe via Portal do Trânsito — frota de 2025', 'https://www.portaldotransito.com.br/noticias/mobilidade-e-tecnologia/veiculos/sao-paulo-fecha-2025-com-353-milhoes-de-veiculos-e-concentra-274-da-frota-nacional-aponta-veloe-fipe/'],
    ibge: ['IBGE — Rendimento domiciliar per capita 2025 por UF', 'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/45942-ibge-divulga-rendimento-domiciliar-per-capita-2025-para-brasil-e-unidades-da-federacao'],
    ibge2: ['Agência Brasil — renda per capita chega a R$ 2.316 em 2025', 'https://agenciabrasil.ebc.com.br/economia/noticia/2026-02/renda-domiciliar-capita-chega-r-2316-em-2025-diz-ibge'],
    focus: ['Boletim Focus de 21/12/2026 (resumo Rico aos Poucos)', 'https://ricoaospoucos.com.br/artigos/boletim-focus-eleva-inflacao-de-2027-e-reduz-selic-para-o-fim-do-ano-dez-2026'],
    focus2: ['Boletim Focus de 14/12/2026 (resumo Sou Brasília)', 'https://soubrasilia.com/focus-14-dezembro-2026-ipca-5-20-dezembro-precisa-0-70/'],
    abrafest: ['Reparação Automotiva — estética automotiva em 2025 (cita a Abrafest)', 'https://reparacaoautomotiva.com.br/2024/12/11/mercado-em-expansao-por-que-a-estetica-automotiva-e-uma-aposta-segura-para-2025/'],
    tamanho: ['Encontre sua Franquia — estimativas de tamanho do mercado', 'https://encontresuafranquia.com.br/produtos-de-estetica-automotiva/'],
    vonixx: ['InfoMoney — Vonixx mira R$ 700 mi com estética automotiva', 'https://www.infomoney.com.br/consumo/empresa-de-fortaleza-mira-faturamento-de-r-700-mi-com-estetica-automotiva/'],
    mm: ['MarketsandMarkets — Paint Protection Films Market 2025-2030', 'https://www.marketsandmarkets.com/Market-Reports/paint-protection-films-market-4118847.html'],
    rm: ['Research and Markets — LAMEA Paint Protection Film Market', 'https://www.researchandmarkets.com/report/middle-east-paint-protection-films-market'],
    gv: ['Grand View Research — Latin America PPF (72 pol.) 2030', 'https://www.grandviewresearch.com/horizon/outlook/72-inch-paint-protection-film-market/latin-america'],
    whats: ['ActiveCampaign/AnaMid — WhatsApp nas empresas brasileiras (set/2025)', 'https://www.activecampaign.com/br/blog/apenas-4-em-cada-10-empresas-brasileiras-usam-campanhas-automatizadas-de-whatsapp-aponta-pesquisa'],
    whats2: ['Meio & Mensagem — o WhatsApp na jornada de compra, segundo a Meta', 'https://www.meioemensagem.com.br/midia/o-impacto-do-whatsapp-na-jornada-de-compra-segundo-a-meta'],
    bright: ['BrightLocal — Local Consumer Review Survey 2025', 'https://www.brightlocal.com/research/local-consumer-review-survey-2025/'],
    nielsen: ['Nielsen — Global Trust in Advertising (2015, 60 países)', 'https://develop.nielsen.com/wp-content/uploads/sites/2/2019/04/Global20Trust20in20Advertising20Report20September202015-2.pdf'],
    reich: ['Reichheld & Sasser, “Zero Defections”, Harvard Business Review (1990) — resumo Oxford', 'https://learninglink.oup.com/access/content/marketing-5e-student-resources/baines5e-chapter-15-2-research-insights'],
    bain: ['Bain & Company — Reichheld sobre retenção e lucro', 'https://media.bain.com/Images/BB_Prescription_cutting_costs.pdf'],
    contran: ['Resolução Contran nº 960/2022 (películas)', 'https://www.gov.br/transportes/pt-br/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9602022.pdf'],
    contran2: ['Resolução Contran nº 989/2022 (altera a 960)', 'https://www.gov.br/transportes/pt-br/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9892022.pdf'],
    acqua: ['Mapa das Franquias — franquias de estética automotiva (Acquazero)', 'https://mapadasfranquias.com.br/noticia/cresce-o-mercado-de-estetica-automotiva-franquias-do-setor-faturam-mais-de-r-22-milhoes-no-4o-trimestre-de-2024/'],
    flip: ['Mapa das Franquias — rede projeta 200 franquias (FlipWash)', 'https://mapadasfranquias.com.br/noticia/rede-de-estetica-automotiva-projeta-alcancar-200-franquias-no-brasil-e-prepara-expansao-internacional'],
    franq: ['Portal do Franchising — serviços automotivos no franchising', 'https://www.portaldofranchising.com.br/noticias/servicos-automotivos-no-franchising/'],
    ppf: ['Películas Fácil — PPF em São Paulo 2026 (guia de preços)', 'https://peliculasfacil.com.br/blogs/tudo-sobre-peliculas-automotivas/pelicula-automotiva-ppf-residencial-em-sao-paulo-2026'],
    autofix: ['Autofix PPF (Mooca, São Paulo) — preços anunciados', 'https://autofixppf.com.br/'],
    dry: ['Dry Dream — preço de vitrificação de pintura', 'https://www.drydream.net.br/blog/categorias/artigos/vitrificacao-de-pintura-preco-o-que-voce-precisa-saber-para-economizar'],
    mostralo: ['Mostralo — tabela de polimento e vitrificação', 'https://mostralo.com.br/guia/quanto-cobrar-polimento-e-vitrificacao'],
    ucar: ['4ucar — tabela de preços de estética automotiva', 'https://4ucar.app.br/blog/tabela-de-precos-estetica-automotiva'],
    box: ['Box Detail — tabela de preços de estética automotiva em SP', 'https://boxdetail.com.br/tabela-com-precos-dos-servicos-de-estetica-automotiva-em-2024/'],
    ninjas: ['GetNinjas — preço de polimento e higienização', 'https://www.getninjas.com.br/automoveis/higienizacao-e-polimento/preco/polimento-e-higienizacao'],
    meta: ['Intent Marketing — quanto custa anunciar no Meta Ads (2026)', 'https://www.intentmarketing.com.br/blog/post-quanto-custa-meta-ads'],
    meta2: ['Nexus Growth — Meta Ads em 2026: CPM, CPC e CPL', 'https://nexusgrowth.com.br/blog/meta-ads/meta-ads-custo-2026'],
    google: ['Agência Neiva — marketing para estética automotiva (CPC do Google)', 'https://agencianeiva.com.br/marketing-para-estetica-automotiva/'],
    google2: ['Marketek — tráfego pago para estética automotiva', 'https://marketek.digital/blog/trafego-pago-estetica-automotiva/'],
    assin: ['Exemplo real de plano mensal de lavagens (página de cobrança Asaas)', 'https://www.asaas.com/c/63tedd4kflulo8mv'],
  };
  const a = (k, txt) => { const f = F[k]; return f ? `<a href="${esc(f[1])}" target="_blank" rel="noopener noreferrer" title="${esc(f[0])}">${esc(txt || f[0].split(' — ')[0])}</a>` : ''; };
  const fonte = (...ks) => `<span class="it-fonte">Fonte: ${ks.map((k) => a(k)).join(' · ')}</span>`;

  // ======================= NÚMEROS DA EMPRESA =======================
  const hoje = () => G.hojeReal();
  const menosDias = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
  const dias = (d1, d2) => Math.round((Date.parse(d2 + 'T12:00:00Z') - Date.parse(d1 + 'T12:00:00Z')) / 864e5);
  const chaveCli = (r) => (r.cliente && (r.cliente.id || String(r.cliente.nome || '').trim().toLowerCase())) || r.id;
  const pct = (v, casas = 0) => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas }) + '%';
  const PAGOS = ['Instagram', 'Google', 'Lead'];
  const mediana = (v) => { const o = v.filter((x) => x > 0).sort((x, y) => x - y), m = o.length >> 1; return !o.length ? 0 : o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  const ganhos = () => DB.filter((r) => r.status === 'Ganho' && r.data);

  function clientesInfo() {
    const m = new Map();
    for (const r of ganhos()) {
      const k = chaveCli(r); if (!m.has(k)) m.set(k, { k, rs: [], nome: (r.cliente && r.cliente.nome) || 'Cliente', tel: (r.cliente && r.cliente.tel) || '' });
      m.get(k).rs.push(r);
    }
    return [...m.values()].map((c) => {
      c.rs.sort((x, y) => x.data.localeCompare(y.data));
      c.receita = c.rs.reduce((t, r) => t + total(r), 0); c.n = c.rs.length; c.primeira = c.rs[0].data; c.ultima = c.rs[c.n - 1].data;
      c.origem = c.rs[0].origem || 'Não informado'; c.ultimoServ = (c.rs[c.n - 1].servicos || []).map((s) => s.desc).filter(Boolean).join(', ');
      return c;
    });
  }
  function custoMarketing(desde, ate) {
    const L = typeof dhPG === 'function' ? dhPG() : (typeof PAGAR !== 'undefined' ? PAGAR : []);
    return L.filter((p) => p.cat === 'Marketing' && p.venc >= desde && p.venc <= ate).reduce((t, p) => t + (+p.valor || 0), 0);
  }
  function numeros() {
    const h = hoje(), d365 = menosDias(h, 365), C = clientesInfo(), G12 = ganhos().filter((r) => r.data >= d365 && r.data <= h);
    const receita = C.reduce((t, c) => t + c.receita, 0), vendas = C.reduce((t, c) => t + c.n, 0);
    const ticket = vendas ? receita / vendas : 0, rec2 = C.filter((c) => c.n >= 2);
    const intervalos = rec2.flatMap((c) => c.rs.slice(1).map((r, i) => dias(c.rs[i].data, r.data))).filter((d) => d > 0);
    const intMedio = intervalos.length ? intervalos.reduce((t, d) => t + d, 0) / intervalos.length : 0;
    const ativos12 = new Set(G12.map(chaveCli)).size, freqAno = ativos12 ? G12.length / ativos12 : 0;
    const ticket12 = G12.length ? G12.reduce((t, r) => t + total(r), 0) / G12.length : ticket;
    const novos12 = C.filter((c) => c.primeira >= d365 && c.primeira <= h).length;
    const mkt12 = custoMarketing(d365, h), cac = novos12 && mkt12 ? mkt12 / novos12 : 0;
    const ltvHist = C.length ? receita / C.length : 0, ltv3 = ticket12 * freqAno * 3;
    const L12 = DB.filter((r) => r.data >= d365 && r.data <= h);
    const porOrigem = ORIGENS.map((o) => {
      const at = L12.filter((r) => (r.origem || 'Não informado') === o), g = at.filter((r) => r.status === 'Ganho'), p = at.filter((r) => r.status === 'Perdido');
      return { o, at: at.length, g: g.length, p: p.length, fat: g.reduce((t, r) => t + total(r), 0), conv: at.length ? g.length / at.length : 0 };
    }).filter((x) => x.at);
    const vendas12 = G12.length, ind = porOrigem.find((x) => x.o === 'Indicação') || { g: 0, fat: 0, at: 0, conv: 0 };
    const pagos = porOrigem.filter((x) => PAGOS.includes(x.o)), atPagos = pagos.reduce((t, x) => t + x.at, 0), gPagos = pagos.reduce((t, x) => t + x.g, 0);
    const convGeral = L12.length ? vendas12 / L12.length : 0;
    return { h, C, receita, vendas, ticket, ticket12, recompra: C.length ? rec2.length / C.length : 0, rec2: rec2.length, intMedio, freqAno, ativos12, novos12, mkt12, cac, ltvHist, ltv3,
      porOrigem, vendas12, receita12: G12.reduce((t, r) => t + total(r), 0), ind, indShare: vendas12 ? ind.g / vendas12 : 0, convPago: atPagos ? gPagos / atPagos : 0, atPagos, gPagos, convGeral, at12: L12.length };
  }

  // ======================= MERCADO E TENDÊNCIAS =======================
  const card = (k, v, txt, ...fs) => `<div class="it-c"><span class="k">${k}</span><span class="v">${v}</span><p>${txt}</p><span class="so">Fonte: ${fs.map((f) => a(f)).join(' · ')}</span></div>`;
  const up = (t) => `<small>${t}</small>`;
  const TENDENCIAS = [
    ['car', 'Recorde de carros usados trocando de dono', 'Foram 18,5 milhões de usados vendidos em 2025 (+17%). Cada troca de dono é uma chance de vender polimento, higienização e vitrificação na compra ou antes da venda.', ['fenauto']],
    ['up', 'SUVs já são mais da metade dos carros novos', 'Carro maior tem mais área para filme e mais horas de polimento: vale ter preço por porte e pacotes para SUV.', ['suv', 'suv26']],
    ['shield', 'Elétricos e híbridos crescem 10 vezes mais que o mercado', 'Novo público, com carros de maior valor e que tende a proteger o carro desde a entrega.', ['abve']],
    ['clock', 'A frota está envelhecendo', 'A idade média passou de 10 anos. Carro velho pede revitalização (polimento, faróis, interior), não troca.', ['sindipecas']],
    ['coins', 'Juros altos por mais tempo', 'O mercado espera a Selic em 13,75% no fim de 2026 e 12,75% no fim de 2027. Financiar fica caro: parcelamento no cartão e pacotes em etapas ajudam a fechar venda.', ['focus', 'focus2']],
    ['users', 'A decisão começa no Google e termina no WhatsApp', 'Quase todo consumidor lê avaliações antes de escolher um serviço local, e o brasileiro fala com empresas pelo WhatsApp toda semana.', ['bright', 'whats2']],
  ];
  VIEWS.intMercado = () => {
    const n = numeros(), anos = [2025, 2026, 2027, 2028, 2029, 2030];
    const cen = [['Proteção de pintura na América Latina (5,4% ao ano)', 0.054, 'var(--cc0)'], ['Proteção de pintura em LAMEA, Brasil à frente (7,0% ao ano)', 0.07, 'var(--cc2)'], ['Estética automotiva, segundo a associação do setor (10% ao ano)', 0.10, 'var(--cc1)']];
    const base12 = n.receita12;
    const linhas = G.linhas({ rotulos: anos.map(String), series: cen.map(([nome, t, cor]) => ({ nome, cor, valores: anos.map((_, i) => Math.round(100 * Math.pow(1 + t, i) * 10) / 10) })),
      fmtEixo: (v) => String(Math.round(v)), fmtV: (v) => G.num2(v, 1), alto: 280 });
    const ipca = [0.052, 0.0538, 0.045, 0.045, 0.045];
    return head('Mercado e tendências', 'Os números do setor automotivo que mudam o seu negócio nos próximos anos. Cada número tem a fonte: clique para abrir.') + `
    <section class="card dhx"><div class="card-h"><div><h3>Indicadores do mercado</h3><span class="faint" style="font-size:12.5px">Atualizados com o que foi publicado até dezembro de 2026</span></div></div>
      <div class="it-ind">
        ${card('Carros usados vendidos em 2025', `18,5 milhões${up('+17,3%')}`, 'Recorde da série, iniciada em 2011. Os carros com 13 anos ou mais foram 37% das vendas.', 'fenauto')}
        ${card('Carros e comerciais leves novos em 2025', `2,55 milhões${up('+2,6%')}`, 'Mercado de novos quase parado. O crescimento está nos usados e na manutenção.', 'fenabrave')}
        ${card('SUVs entre os carros novos', `54,9%${up('era 47,9%')}`, 'Em 2025. Em 2026 os SUVs já passaram de 60% dos emplacamentos em vários meses.', 'suv', 'suv26')}
        ${card('Elétricos e híbridos vendidos em 2025', `223,9 mil${up('+26%')}`, 'Enquanto o mercado de leves cresceu 2,6%. Os híbridos plug-in lideram (45%).', 'abve')}
        ${card('Idade média da frota', '10 anos e 11 meses', 'Em 2024. A fatia de carros com até 5 anos caiu 35% entre 2015 e 2024.', 'sindipecas')}
        ${card('Frota em circulação em 2025', '129,1 milhões', 'O estado de São Paulo tem 35,3 milhões (27,4% do país).', 'frota')}
        ${card('Renda por pessoa em 2025', `R$ 2.316${up('+6,9% real')}`, 'Maior valor da série do IBGE. DF, SP, RS, SC, RJ e PR estão acima de R$ 2.700.', 'ibge', 'ibge2')}
        ${card('Juros e inflação esperados', 'Selic 13,75%', 'Fim de 2026, e 12,75% no fim de 2027. Inflação esperada: 5,20% em 2026 e 5,38% em 2027.', 'focus', 'focus2')}
        ${card('Tamanho do mercado de estética automotiva', 'acima de R$ 4 bi/ano', 'Estimativa citada da associação do setor (Abrafest), que fala em crescimento de dois dígitos. Outras fontes chegam a R$ 28 bi: não há pesquisa oficial.', 'abrafest', 'tamanho')}
        ${card('Maior fabricante de produtos do setor', 'R$ 700 mi', 'Projeção de faturamento da Vonixx para 2025, com crescimento médio de 50% ao ano (número da própria empresa).', 'vonixx')}
        ${card('Mercado mundial de PPF', '+7,2% ao ano', 'Projeção de 2025 a 2030. Para a região que inclui o Brasil (líder dela), a projeção é de 7,0% ao ano.', 'mm', 'rm')}
        ${card('Consumidores que leem avaliações', '96%', 'Só 4% nunca leem avaliações de empresas locais. O Google é onde 83% leem.', 'bright')}
      </div></section>
    <section class="card"><div class="card-h"><h3>Para onde o mercado está indo</h3></div>
      <ul class="it-lista">${TENDENCIAS.map(([ic, t, d, fs]) => `<li><span class="ic">${ico(ic)}</span><div><b>${t}</b>${d} ${fonte(...fs)}</div></li>`).join('')}</ul></section>
    <section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><div><h3>Projeção do mercado até 2030</h3><span class="faint" style="font-size:12.5px">Índice: tamanho do mercado em 2025 = 100</span></div>${G.legenda(cen.map(([nome, , cor]) => [nome, cor, 'ln']))}</div>
      <div class="gx-scroll">${linhas}</div>
      <p class="it-aviso" style="margin:12px 0 0">Projeções de consultorias (${a('gv', 'Grand View')}, ${a('rm', 'Research and Markets')}) e da associação do setor (${a('abrafest', 'Abrafest')}). Elas são pagas ou estimadas e não batem entre si. Por isso o gráfico mostra a faixa: o mercado deve crescer entre 5% e 10% ao ano.</p></section>
    <section class="card"><div class="card-h"><div><h3>Quanto a sua empresa precisa crescer</h3><span class="faint" style="font-size:12.5px">Partindo do faturamento dos últimos 12 meses no sistema</span></div></div>
      ${base12 ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Ano</th><th class="num">Só repor a inflação</th><th class="num">Crescer com o mercado (7%)</th><th class="num">Ganhar espaço (15%)</th></tr></thead><tbody>
        ${[2027, 2028, 2029, 2030].map((ano, i) => { const inf = ipca.slice(0, i + 1).reduce((t, x) => t * (1 + x), 1); return `<tr><td class="mono">${ano}</td><td class="num">${fmt(base12 * inf)}</td><td class="num">${fmt(base12 * Math.pow(1.07, i + 1))}</td><td class="num"><b>${fmt(base12 * Math.pow(1.15, i + 1))}</b></td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="it-aviso" style="margin:12px 0 0">Hoje: ${fmt(base12)} em 12 meses. Com a inflação esperada perto de 5% ao ano (${a('focus', 'Focus')}), crescer menos que isso é encolher. Crescer só junto com o mercado mantém a sua fatia. Para ganhar espaço, a empresa precisa crescer mais rápido que o mercado.</p>`
      : '<div class="empty">Quando houver vendas lançadas, esta tabela mostra quanto faturar a cada ano para não perder espaço.</div>'}</section>
    <section class="card"><div class="card-h"><h3>Todas as fontes</h3></div><ol class="it-fontes">${Object.keys(F).map((k) => `<li>${a(k, F[k][0])}</li>`).join('')}</ol>
      <p class="muted" style="margin:10px 0 0;font-size:12.5px">Pesquisa feita em dezembro de 2026. Números de associações, consultorias e reportagens; quando as fontes não batem, a tela diz.</p></section>`;
  };

  // ======================= PREÇOS E CONCORRENTES =======================
  // faixas publicadas na internet (blogs e empresas do setor, 2025-2026): não é pesquisa oficial
  const SERVICOS = [
    { k: 'ppf', nome: 'PPF carro inteiro', re: /ppf|prote[cç][aã]o de pintura|paint protection/i, exclui: /frontal|front|parcial|farol|far[oó]is|ma[cç]aneta|retrovisor|bobina|metro/i,
      cap: [12000, 20000], int: null, nota: 'Película padrão. A autorregenerativa (self-healing) sai de R$ 18 mil a R$ 35 mil. Uma oficina da Mooca (SP) anuncia a partir de R$ 14.990.', fs: ['ppf', 'autofix'] },
    { k: 'ppff', nome: 'PPF frontal', re: /ppf.*(frontal|front|parcial)|(frontal|front).*ppf/i, cap: [4990, 8000], int: null, nota: 'Só há o preço “a partir de R$ 4.990” anunciado em São Paulo: o teto da faixa é uma estimativa.', fs: ['autofix'], estimado: true },
    { k: 'vit', nome: 'Vitrificação de pintura', re: /vitrifica|cer[aâ]mic|coating/i, cap: [1500, 3000], int: [800, 1500], nota: 'Metrópoles (SP, RJ) contra interior de MG e Nordeste. Muda com o produto e o número de camadas.', fs: ['dry', 'mostralo'] },
    { k: 'pol', nome: 'Polimento', re: /polim|corre[cç][aã]o de pintura/i, exclui: /farol|far[oó]is/i, cap: [300, 1000], int: null, nota: 'Depende do porte e do estado da pintura. O polimento completo fica entre R$ 400 e R$ 800.', fs: ['ucar', 'mostralo'] },
    { k: 'hig', nome: 'Higienização interna', re: /higieniz|limpeza interna|interior/i, cap: [200, 400], int: null, nota: 'Higienização interna completa. Pacotes maiores chegam a R$ 700.', fs: ['box', 'ninjas'] },
  ];
  const UFS = [['DF', 4538], ['SP', 2956], ['RS', 2839], ['SC', 2809], ['RJ', 2794], ['PR', 2762], ['MS', 2454], ['GO', 2407], ['MG', 2353], ['MT', 2335], ['BR', 2316], ['MA', 1219]];
  const UF_NOMES = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];
  const perfil = () => DHX.inteligencia.perfil || {};
  const ehCapital = () => perfil().onde !== 'interior';
  function seuPreco(s) {
    const h = hoje(), d365 = menosDias(h, 365), vals = [];
    for (const r of ganhos()) if (r.data >= d365) for (const x of r.servicos || []) if (s.re.test(x.desc || '') && !(s.exclui && s.exclui.test(x.desc || '')) && +x.valor > 0) vals.push(+x.valor);
    if (vals.length) return { v: mediana(vals), de: 'vendas', n: vals.length };
    const c = (typeof CATALOGO !== 'undefined' ? CATALOGO : []).filter((c) => c.ativo !== false && s.re.test(c.desc || '') && !(s.exclui && s.exclui.test(c.desc || '')) && +c.valor > 0);
    return c.length ? { v: c.reduce((t, x) => t + +x.valor, 0) / c.length, de: 'tabela', n: c.length } : null;
  }
  const concorrentes = () => dhxLista('inteligencia', (d) => d.tipo === 'concorrente').sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'pt-BR'));
  const COMPETIDORES = [
    ['Redes de franquia de lavagem e estética', 'Acquazero (mais de 300 unidades e R$ 200 mi em 2024), FlipWash (cerca de 150 operações em 15 estados, já com PPF) e DryWash (lavagem a seco).', 'Ganham em conveniência e marca. Concorra em especialização: PPF, vitrificação e garantia.', ['acqua', 'flip', 'franq']],
    ['Estúdios independentes de detalhamento', 'O concorrente direto no PPF e na vitrificação. Costuma vender pelo Instagram e por indicação.', 'Compare nota e número de avaliações no Google, garantia, marca do filme e tempo de entrega.', []],
    ['Concessionárias e lojas de seminovos', 'Vendem pacote de proteção na entrega do carro, embutido no preço.', 'Podem virar parceiras: você aplica e elas revendem (veja o Plano de ações).', ['fenabrave', 'fenauto']],
    ['Lava-rápidos de bairro e aplicadores autônomos', 'Preço baixo e atendimento no local ou a domicílio.', 'Não brigue por preço: mostre processo, produto, garantia e antes e depois.', []],
  ];
  VIEWS.intPrecos = () => {
    const P = perfil(), cap = ehCapital(), uf = P.uf || '', ufRenda = UFS.find((x) => x[0] === uf), br = 2316;
    const linhas = SERVICOS.map((s) => {
      const faixa = (!cap && s.int) ? s.int : s.cap, seu = seuPreco(s);
      const pos = !seu ? '' : seu.v < faixa[0] ? ['baixo', 'Abaixo da faixa'] : seu.v > faixa[1] ? ['acima', 'Acima da faixa'] : ['dentro', 'Dentro da faixa'];
      const lo = faixa[0] * 0.5, hi = faixa[1] * 1.5, p = (v) => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
      return `<tr><td><b>${esc(s.nome)}</b>${s.estimado ? ' <span class="faint" style="font-size:12px">(estimativa)</span>' : ''}<div class="faint" style="font-size:12.5px;max-width:420px">${esc(s.nota)}</div><div>${fonte(...s.fs)}</div></td>
        <td class="num" style="white-space:nowrap">${fmt(faixa[0])} a ${fmt(faixa[1])}${!cap && !s.int ? '<div class="faint" style="font-size:12px">sem dado do interior</div>' : ''}</td>
        <td class="num" style="white-space:nowrap">${seu ? `${fmt(seu.v)}<div class="faint" style="font-size:12px">${seu.de === 'vendas' ? `mediana de ${seu.n} venda${seu.n === 1 ? '' : 's'} em 12 meses` : 'preço da tabela'}</div>` : '<span class="faint">não vende</span>'}</td>
        <td style="min-width:170px">${`<div class="it-faixa" title="Faixa do mercado"><i style="left:${p(faixa[0])}%;right:${100 - p(faixa[1])}%"></i>${seu ? `<b style="left:${p(seu.v)}%" title="Seu preço"></b>` : ''}</div>`}${pos ? `<div style="margin-top:8px"><span class="it-pos ${pos[0]}">${pos[1]}</span></div>` : ''}</td></tr>`;
    }).join('');
    const C = concorrentes();
    return head('Preços e concorrentes', 'Compare os seus preços com o que o mercado cobra na sua região e anote os concorrentes da sua cidade.',
      pode() ? `<button class="btn pri" data-a="itConc">${ico('plus')}Anotar concorrente</button>` : '') + `
    <section class="card"><div class="card-h"><div><h3>Onde a empresa atende</h3><span class="faint" style="font-size:12.5px">Muda a faixa de preço usada na comparação</span></div></div>
      <div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
        <div class="field" style="margin:0"><label for="it-uf">Estado</label><select id="it-uf" data-dhit="uf" ${pode() ? '' : 'disabled'} style="width:auto"><option value="">Escolha</option>${UF_NOMES.map((u) => `<option ${u === uf ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="field" style="margin:0"><span class="flabel">Região</span>${pode() ? G.seg(cap ? 'capital' : 'interior', [['capital', 'Capital ou região metropolitana'], ['interior', 'Interior']], 'itOnde') : `<span>${cap ? 'Capital ou região metropolitana' : 'Interior'}</span>`}</div>
      </div>
      ${uf ? `<p class="it-aviso" style="margin:14px 0 0">${ufRenda ? `Renda por pessoa em ${uf}: <b>${fmt(ufRenda[1])}</b> por mês, ${ufRenda[1] >= br ? `${pct(ufRenda[1] / br - 1)} acima` : `${pct(1 - ufRenda[1] / br)} abaixo`} da média do Brasil (${fmt(br)}).` : `${uf} está abaixo da média de renda do Brasil (${fmt(br)} por pessoa).`} Mais renda costuma aceitar preço mais alto, mas o que vale é o preço dos concorrentes da sua cidade. ${fonte('ibge', 'ibge2')}</p>` : ''}</section>
    <section class="card dhx"><div class="card-h"><div><h3>Seu preço contra o mercado</h3><span class="faint" style="font-size:12.5px">${cap ? 'Faixas de capitais e regiões metropolitanas' : 'Faixas do interior, quando existem'}</span></div></div>
      <div class="tbl-wrap" style="box-shadow:none"><table class="tbl it-tabela"><thead><tr><th>Serviço</th><th class="num">Faixa do mercado</th><th class="num">Seu preço</th><th>Posição</th></tr></thead><tbody>${linhas}</tbody></table></div>
      <p class="it-aviso" style="margin:12px 0 0">As faixas foram publicadas por empresas e blogs do setor (2025–2026); não existe pesquisa oficial de preços. “Seu preço” é a mediana do que a empresa vendeu em 12 meses, ou o preço da tabela de serviços. Estar abaixo da faixa nem sempre é ruim, mas confira se a margem cobre o material e as horas da equipe.</p></section>
    <section class="card dhx"><div class="card-h"><div><h3>Concorrentes da sua região</h3><span class="faint" style="font-size:12.5px">Anote o que você encontra no Google, no Instagram ou pedindo orçamento</span></div>${pode() ? `<button class="btn sm" data-a="itConc">${ico('plus')}Anotar</button>` : ''}</div>
      ${C.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Concorrente</th><th class="num">PPF inteiro</th><th class="num">Vitrificação</th><th class="num">Polimento</th><th class="num">Google</th><th>Observação</th><th></th></tr></thead><tbody>
        ${C.map((c) => `<tr><td><b>${esc(c.nome)}</b><div class="faint" style="font-size:12.5px">${esc(c.cidade || '')}</div></td><td class="num">${c.ppf ? fmt(c.ppf) : '—'}</td><td class="num">${c.vit ? fmt(c.vit) : '—'}</td><td class="num">${c.pol ? fmt(c.pol) : '—'}</td>
          <td class="num">${c.nota ? `${G.num2(c.nota, 1)} ★` : '—'}${c.aval ? `<div class="faint" style="font-size:12px">${G.num2(c.aval, 0)} avaliações</div>` : ''}</td><td class="muted" style="max-width:280px">${esc(c.obs || '')}</td>
          <td style="white-space:nowrap">${pode() ? `<button class="icon-act" data-a="itConc" data-id="${c.id}" title="Editar" aria-label="Editar ${esc(c.nome)}">${ico('edit')}</button><button class="icon-act del" data-a="itConcApagar" data-id="${c.id}" title="Excluir" aria-label="Excluir ${esc(c.nome)}">${ico('trash')}</button>` : ''}</td></tr>`).join('')}
        ${(() => { const md = (k) => mediana(C.map((c) => +c[k] || 0)); return C.length > 1 ? `<tr><td><b>Mediana dos concorrentes</b></td><td class="num"><b>${md('ppf') ? fmt(md('ppf')) : '—'}</b></td><td class="num"><b>${md('vit') ? fmt(md('vit')) : '—'}</b></td><td class="num"><b>${md('pol') ? fmt(md('pol')) : '—'}</b></td><td class="num">${md('nota') ? G.num2(md('nota'), 1) + ' ★' : '—'}</td><td></td><td></td></tr>` : ''; })()}
      </tbody></table></div>` : `<div class="empty">Nenhum concorrente anotado. Pesquise “PPF”, “vitrificação” e “estética automotiva” no Google Maps da sua cidade e anote os 3 a 5 mais bem avaliados: o preço, a nota e o número de avaliações.</div>`}</section>
    <section class="card"><div class="card-h"><h3>Quem disputa o seu cliente</h3></div>
      <ul class="it-lista">${COMPETIDORES.map(([t, d, como, fs]) => `<li><span class="ic">${ico('briefcase')}</span><div><b>${t}</b>${d} <i>${como}</i> ${fs.length ? fonte(...fs) : ''}</div></li>`).join('')}</ul></section>`;
  };
  ACT.itOnde = (x) => { if (!pode()) return; dhxSalvar('inteligencia', 'perfil', { ...perfil(), onde: x.dataset.k }); render(); };
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && t.dataset.dhit === 'uf' && pode()) { dhxSalvar('inteligencia', 'perfil', { ...perfil(), uf: t.value }); render(); } });
  ACT.itConc = (x) => {
    const id = x && x.dataset.id, c = id ? DHX.inteligencia[id] || {} : {};
    const vc = (v) => G.valorCampo(v);
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('briefcase')}</span><div><span class="muted">${id ? 'Editar concorrente' : 'Anotar concorrente'}</span><h2>${id ? esc(c.nome) : 'Quem é e quanto cobra'}</h2></div></div>
      <div class="fields">
        <div class="field"><label for="iq-n">Nome</label><input id="iq-n" value="${esc(c.nome || '')}" placeholder="Ex.: Studio Detail"></div>
        <div class="field"><label for="iq-c">Cidade / bairro</label><input id="iq-c" value="${esc(c.cidade || '')}"></div>
        <div class="field"><label for="dh-r-ppf">PPF carro inteiro (R$)</label><input id="dh-r-ppf" class="num" inputmode="decimal" value="${vc(c.ppf)}" placeholder="0,00"></div>
        <div class="field"><label for="dh-r-vit">Vitrificação (R$)</label><input id="dh-r-vit" class="num" inputmode="decimal" value="${vc(c.vit)}" placeholder="0,00"></div>
        <div class="field"><label for="dh-r-pol">Polimento (R$)</label><input id="dh-r-pol" class="num" inputmode="decimal" value="${vc(c.pol)}" placeholder="0,00"></div>
        <div class="field"><label for="iq-nt">Nota no Google</label><input id="iq-nt" class="num" inputmode="decimal" value="${c.nota ? G.num2(c.nota, 1) : ''}" placeholder="Ex.: 4,8"></div>
        <div class="field"><label for="iq-av">Nº de avaliações</label><input id="iq-av" class="num" inputmode="numeric" value="${c.aval || ''}" placeholder="Ex.: 230"></div>
        <div class="field" style="grid-column:1/-1"><label for="iq-o">Observação</label><input id="iq-o" value="${esc(c.obs || '')}" placeholder="Ex.: marca do filme, garantia, prazo, se parcela"></div>
      </div>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="itConcSalvar" data-id="${id || ''}">Salvar</button></div>`);
    setTimeout(() => { const e = $('#iq-n'); if (e) e.focus(); }, 30);
  };
  ACT.itConcSalvar = (x) => {
    const nome = $('#iq-n').value.trim(); if (!nome) return toast('Informe o nome do concorrente.', 'bad');
    const nota = dhNum($('#iq-nt').value); if (nota > 5) return toast('A nota do Google vai de 1 a 5.', 'bad');
    const id = x.dataset.id || dhNovoId('Q');
    dhxSalvar('inteligencia', id, { tipo: 'concorrente', nome, cidade: $('#iq-c').value.trim(), ppf: dhNum($('#dh-r-ppf').value), vit: dhNum($('#dh-r-vit').value), pol: dhNum($('#dh-r-pol').value),
      nota, aval: Math.round(dhNum($('#iq-av').value)), obs: $('#iq-o').value.trim(), atualizadoEm: new Date().toISOString() });
    fecharDlg(); render(); toast('Concorrente salvo.');
  };
  ACT.itConcApagar = (x) => {
    const c = DHX.inteligencia[x.dataset.id]; if (!c) return;
    dialogo(`<div class="dlg-h"><span class="dlg-ic del">${ico('trash')}</span><div><span class="muted">Excluir concorrente</span><h2>${esc(c.nome)}</h2></div></div>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Não, voltar</button><button class="btn danger" data-a="itConcApagarSim" data-id="${x.dataset.id}">Sim, excluir</button></div>`);
  };
  ACT.itConcApagarSim = (x) => { dhxApagar('inteligencia', x.dataset.id); fecharDlg(); render(); toast('Concorrente excluído.'); };
  if (!ACT.dlgFechar) ACT.dlgFechar = () => fecharDlg();

  // ======================= CLIENTES, LTV E INDICAÇÃO =======================
  const wa = (tel) => { const d = String(tel || '').replace(/\D/g, ''); return d.length >= 10 ? `https://wa.me/${d.length <= 11 ? '55' + d : d}` : ''; };
  VIEWS.intClientes = () => {
    const n = numeros(), h = n.h, d180 = menosDias(h, 180);
    const sumidos = n.C.filter((c) => c.ultima < d180).sort((x, y) => y.receita - x.receita).slice(0, S.f.itSumLim || 12);
    const totSum = n.C.filter((c) => c.ultima < d180).length;
    const ltvCac = n.cac ? n.ltv3 / n.cac : 0;
    const orig = n.porOrigem.filter((x) => x.g).sort((x, y) => y.fat - x.fat);
    const indConv = n.ind.conv, outros = n.porOrigem.filter((x) => x.o !== 'Indicação'), outConv = outros.reduce((t, x) => t + x.at, 0) ? outros.reduce((t, x) => t + x.g, 0) / outros.reduce((t, x) => t + x.at, 0) : 0;
    if (!n.vendas) return head('Clientes, LTV e indicação', 'Quanto vale cada cliente ao longo do tempo, quantos voltam e quanto vem de indicação.') + `<section class="card"><div class="empty">Ainda não há vendas ganhas no sistema. Assim que o Comercial marcar as vendas como ganhas, esta tela calcula o LTV, a recompra, o custo para conquistar cliente e o peso da indicação.</div></section>${blocoPorQue()}`;
    return head('Clientes, LTV e indicação', 'Quanto vale cada cliente ao longo do tempo, quantos voltam e quanto vem de indicação. Calculado com as vendas ganhas no sistema.') + `
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('users')}</i>LTV em 3 anos</span><span class="v">${fmt(n.ltv3)}</span><span class="d">ticket ${fmt(n.ticket12)} × ${G.num2(n.freqAno, 2)} compra${n.freqAno >= 1.995 ? 's' : ''} por ano × 3 anos</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('coins')}</i>Já gasto por cliente</span><span class="v">${fmt(n.ltvHist)}</span><span class="d">média de tudo o que cada cliente já comprou (${n.C.length} clientes)</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('trend')}</i>Clientes que voltaram</span><span class="v">${pct(n.recompra)}</span><span class="d">${n.rec2} de ${n.C.length} compraram 2 vezes ou mais${n.intMedio ? ` · volta em ~${Math.round(n.intMedio)} dias` : ''}</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('target')}</i>Custo para conquistar cliente</span><span class="v">${n.cac ? fmt(n.cac) : '—'}</span><span class="d">${n.cac ? `${fmt(n.mkt12)} de Marketing ÷ ${n.novos12} clientes novos (12 meses)` : 'lance os gastos no centro de custo Marketing'}</span></div>
    </div>
    <div class="grid g2">
      <section class="card"><div class="card-h"><div><h3>LTV contra custo de aquisição</h3><span class="faint" style="font-size:12.5px">Quanto o cliente deixa contra quanto custou trazer</span></div></div>
        ${n.cac ? `<div style="font:700 34px/1 var(--f-body)">${G.num2(ltvCac, 1)} : 1</div><p class="muted" style="margin:10px 0 0;font-size:13.5px">${ltvCac >= 3 ? 'Saudável: cada real investido para trazer cliente volta várias vezes. Dá para investir mais em aquisição.' : ltvCac >= 1 ? 'Apertado: o cliente paga o custo de aquisição, mas sobra pouco. Aumente a recompra e as indicações antes de investir mais em anúncio.' : 'O cliente custa mais para trazer do que deixa. Reveja os anúncios e foque em indicação e recompra.'} Uma regra prática comum é buscar pelo menos 3 para 1.</p>`
          : '<div class="empty">Para calcular, lance os gastos com anúncios, agência e brindes no centro de custo “Marketing” (Contas a pagar ou Caixa).</div>'}</section>
      <section class="card"><div class="card-h"><div><h3>Indicação</h3><span class="faint" style="font-size:12.5px">Últimos 12 meses · origem “Indicação” na ficha</span></div></div>
        <div style="display:flex;gap:28px;flex-wrap:wrap"><div><div class="muted" style="font-size:12.5px">Das vendas</div><div style="font:700 30px/1.1 var(--f-body)">${pct(n.indShare)}</div><div class="faint" style="font-size:12.5px">${n.ind.g} de ${n.vendas12} vendas</div></div>
          <div><div class="muted" style="font-size:12.5px">Fecham</div><div style="font:700 30px/1.1 var(--f-body)">${n.ind.at ? pct(indConv) : '—'}</div><div class="faint" style="font-size:12.5px">contra ${pct(outConv)} das outras origens</div></div>
          <div><div class="muted" style="font-size:12.5px">Faturaram</div><div style="font:700 22px/1.3 var(--f-body)">${fmt(n.ind.fat)}</div></div></div>
        <p class="muted" style="margin:12px 0 0;font-size:13.5px">${n.ind.at && indConv > outConv ? `Quem chega indicado fecha ${G.num2(indConv / (outConv || 1), 1)} vez${indConv / (outConv || 1) >= 1.95 ? 'es' : ''} mais.` : 'Indicação é o canal em que o cliente mais confia.'} Em pesquisa da Nielsen em 60 países, 83% confiam na recomendação de conhecidos, mais que em qualquer anúncio. ${fonte('nielsen')}</p></section>
    </div>
    <section class="card dhx"><div class="card-h"><div><h3>De onde vêm as vendas</h3><span class="faint" style="font-size:12.5px">Últimos 12 meses · faturamento por origem do cliente</span></div></div>
      ${G.rosca(orig.map((x) => ({ nome: x.o, valor: x.fat, cor: G.cor(ORIGENS.indexOf(x.o) % 8) })), { titulo: 'Faturamento', vazio: 'Nenhuma venda ganha nos últimos 12 meses.' })}</section>
    <section class="card"><div class="card-h"><div><h3>Clientes para chamar de volta</h3><span class="faint" style="font-size:12.5px">Sem comprar há mais de 6 meses, dos que mais gastaram para os que menos gastaram · ${totSum} cliente${totSum === 1 ? '' : 's'}</span></div></div>
      ${sumidos.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Cliente</th><th>Último serviço</th><th>Última compra</th><th class="num">Já gastou</th><th></th></tr></thead><tbody>
        ${sumidos.map((c) => { const w = wa(c.tel); return `<tr><td><b>${esc(c.nome)}</b><div class="faint" style="font-size:12.5px">${c.n} compra${c.n === 1 ? '' : 's'} · veio por ${esc(c.origem)}</div></td><td class="muted" style="max-width:300px">${esc(c.ultimoServ || '—')}</td>
          <td class="mono">${fdate(c.ultima)}<div class="faint" style="font-size:12px">há ${Math.round(dias(c.ultima, h) / 30)} meses</div></td><td class="num">${fmt(c.receita)}</td>
          <td>${w ? `<a class="btn sm" href="${w}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>${totSum > sumidos.length ? `<div style="padding:10px;text-align:center"><button class="btn sm ghost" data-a="itSumMais">Mostrar mais (${totSum - sumidos.length})</button></div>` : ''}
      <p class="it-aviso" style="margin:12px 0 0">Sugestão: ofereça a revisão da vitrificação ou do PPF, ou uma lavagem técnica de manutenção. Em um estudo clássico da Harvard Business Review, perder 5% menos clientes aumentou o lucro de uma rede de serviços automotivos em 30%. ${fonte('reich', 'bain')}</p>`
      : '<div class="empty">Nenhum cliente sumido há mais de 6 meses.</div>'}</section>`;
  };
  ACT.itSumMais = () => { S.f.itSumLim = (S.f.itSumLim || 12) + 30; render(); };
  const blocoPorQue = () => `<section class="card"><div class="card-h"><h3>Por que medir isso</h3></div><ul class="it-lista">
    <li><span class="ic">${ico('users')}</span><div><b>Indicação</b>83% das pessoas confiam na recomendação de conhecidos, mais que em qualquer anúncio. ${fonte('nielsen')}</div></li>
    <li><span class="ic">${ico('trend')}</span><div><b>Recompra</b>Perder 5% menos clientes aumentou o lucro de uma rede de serviços automotivos em 30%. ${fonte('reich')}</div></li></ul></section>`;

  // ======================= TRÁFEGO E PROJEÇÃO =======================
  const simPadrao = (n) => ({ inv: 1500, canal: 'meta', cpl: 26, cpc: 1.2, clique: 8, conv: n.atPagos >= 10 ? Math.round(n.convPago * 1000) / 10 : 10, ticket: Math.round(n.ticket12 || 2500), margem: 40 });
  function simular(s) {
    const imp = s.canal === 'meta' ? 1.1215 : 1, verba = s.inv / imp;
    const leads = s.canal === 'meta' ? (s.cpl ? verba / s.cpl : 0) : (s.cpc ? verba / s.cpc * s.clique / 100 : 0);
    const cen = [['Pessimista', 0.7, 1.3], ['Esperado', 1, 1], ['Otimista', 1.3, 0.8]].map(([nome, fc, fcusto]) => {
      const l = leads / fcusto, v = l * s.conv / 100 * fc, rec = v * s.ticket;
      return { nome, leads: l, vendas: v, rec, cac: v ? s.inv / v : 0, roas: s.inv ? rec / s.inv : 0, lucro: rec * s.margem / 100 - s.inv };
    });
    return { cen, leads };
  }
  function resultadoSim(s) {
    const { cen } = simular(s), e = cen[1], meses = Array.from({ length: 12 }, (_, i) => G.somaMes(hoje().slice(0, 7), i + 1));
    return `<div class="it-res">
      <div class="it-c"><span class="k">Contatos por mês</span><span class="v">${G.num2(e.leads, 0)}</span><span class="so">${G.num2(cen[0].leads, 0)} a ${G.num2(cen[2].leads, 0)}</span></div>
      <div class="it-c"><span class="k">Vendas por mês</span><span class="v">${G.num2(e.vendas, 1)}</span><span class="so">${G.num2(cen[0].vendas, 1)} a ${G.num2(cen[2].vendas, 1)}</span></div>
      <div class="it-c"><span class="k">Faturamento por mês</span><span class="v">${fmt(e.rec)}</span><span class="so">${fmt(cen[0].rec)} a ${fmt(cen[2].rec)}</span></div>
      <div class="it-c"><span class="k">Custo por venda</span><span class="v">${e.cac ? fmt(e.cac) : '—'}</span><span class="so">retorno de ${G.num2(e.roas, 1)}× o investido</span></div>
      <div class="it-c"><span class="k">Lucro depois do anúncio</span><span class="v ${e.lucro < 0 ? 'val-menos' : 'val-mais'}">${fmt(e.lucro)}</span><span class="so">com margem de ${G.num2(s.margem, 0)}%</span></div>
    </div>
    <div class="dhx" style="margin-top:16px"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px"><b style="font-size:14px">Próximos 12 meses (acumulado)</b>${G.legenda([['Faturamento esperado', 'var(--cc2)'], ['Investimento em anúncio', 'var(--cc1)']])}</div>
      <div class="gx-scroll">${G.barras({ rotulos: meses.map((m) => mesCurto(m)), series: [{ nome: 'Faturamento esperado', cor: 'var(--cc2)', valores: meses.map((_, i) => e.rec * (i + 1)) }, { nome: 'Investimento', cor: 'var(--cc1)', valores: meses.map((_, i) => s.inv * (i + 1)) }], alto: 210 })}</div></div>`;
  }
  const mesCurto = (ym) => { try { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 15)).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', '') + '/' + ym.slice(2, 4); } catch (e) { return ym; } };
  VIEWS.intTrafego = () => {
    const n = numeros(); if (!S.itSim || !S.itSimMexeu) S.itSim = { ...simPadrao(n), canal: (S.itSim || {}).canal || 'meta' };
    const s = S.itSim, num = (k, v, rot, dica, extra = '') => `<div class="field"><label for="it-s-${k}">${rot}</label><input id="it-s-${k}" class="num" inputmode="decimal" data-dhsim="${k}" value="${G.num2(v, 2)}" ${extra}>${dica ? `<span class="faint" style="font-size:12px">${dica}</span>` : ''}</div>`;
    const ultimos3 = menosDias(n.h, 90), mkt3 = custoMarketing(ultimos3, n.h), recPago3 = ganhos().filter((r) => r.data >= ultimos3 && PAGOS.includes(r.origem)).reduce((t, r) => t + total(r), 0);
    return head('Tráfego e projeção', 'Simule quanto um investimento em anúncios deve trazer de contatos, vendas e faturamento, com custos de mercado e a conversão da sua própria empresa.') + `
    <section class="card"><div class="card-h"><div><h3>Simulador de anúncios</h3><span class="faint" style="font-size:12.5px">Mude os números: o resultado atualiza na hora</span></div><button class="btn sm ghost" data-a="itSimReset">Voltar aos valores sugeridos</button></div>
      <div class="it-sim">
        <div><div class="field" style="margin-bottom:12px"><span class="flabel">Onde anunciar</span>${G.seg(s.canal, [['meta', 'Instagram e Facebook'], ['google', 'Google']], 'itCanal')}</div>
          <div class="fields">
            <div class="field"><label for="dh-r-itinv">Investimento por mês (R$)</label><input id="dh-r-itinv" class="num" inputmode="decimal" data-dhsim="inv" value="${G.valorCampo(s.inv)}"></div>
            ${s.canal === 'meta' ? num('cpl', s.cpl, 'Custo por contato (R$)', `Mercado: R$ 12 a R$ 40 para serviços locais. ${fonte('meta', 'meta2')}`)
              : num('cpc', s.cpc, 'Custo por clique (R$)', `Mercado: R$ 0,62 a R$ 1,83 em estética automotiva. ${fonte('google', 'google2')}`) + num('clique', s.clique, 'De 100 cliques, quantos chamam (%)', 'Suposição: troque pelo número real da sua conta.')}
            ${num('conv', s.conv, 'Contatos que viram venda (%)', n.atPagos >= 10 ? `Sua empresa: ${pct(n.convPago, 1)} dos contatos de Instagram, Google e Lead viraram venda (12 meses).` : 'Suposição de 10%: lance as origens nas fichas para usar o seu número real.')}
            <div class="field"><label for="dh-r-ittk">Ticket médio (R$)</label><input id="dh-r-ittk" class="num" inputmode="decimal" data-dhsim="ticket" value="${G.valorCampo(s.ticket)}"><span class="faint" style="font-size:12px">${n.ticket12 ? `Sua média em 12 meses: ${fmt(n.ticket12)}.` : 'Sem vendas ainda: ajuste para o seu preço médio.'}</span></div>
            ${num('margem', s.margem, 'Margem depois do material e da equipe (%)', 'Quanto sobra de cada venda antes do anúncio. Confira na DRE.')}
          </div>
          ${s.canal === 'meta' ? `<p class="faint" style="font-size:12px;margin:8px 0 0">Desde janeiro de 2026 a Meta cobra PIS/Cofins (9,25%) e ISS (2,9%) por cima do valor do anúncio: a simulação já desconta isso do investimento. ${fonte('meta', 'meta2')}</p>` : ''}
        </div>
        <div id="it-sim-res">${resultadoSim(s)}</div>
      </div>
      <p class="it-aviso" style="margin:14px 0 0">Os custos de mercado vêm de guias de agências brasileiras, não de pesquisa oficial, e mudam por cidade e por época. Comece com uma verba pequena por 30 dias, marque a origem certa em cada ficha e troque as suposições pelos seus números reais.</p></section>
    <div class="grid g2">
      <section class="card"><div class="card-h"><div><h3>O retorno real dos seus anúncios</h3><span class="faint" style="font-size:12.5px">Últimos 90 dias</span></div></div>
        ${mkt3 ? `<div style="display:flex;gap:28px;flex-wrap:wrap"><div><div class="muted" style="font-size:12.5px">Gasto em Marketing</div><div style="font:700 22px/1.3 var(--f-body)">${fmt(mkt3)}</div></div><div><div class="muted" style="font-size:12.5px">Vendas de Instagram, Google e Lead</div><div style="font:700 22px/1.3 var(--f-body)">${fmt(recPago3)}</div></div><div><div class="muted" style="font-size:12.5px">Retorno</div><div style="font:700 22px/1.3 var(--f-body)">${G.num2(recPago3 / mkt3, 1)}×</div></div></div>`
          : '<div class="empty">Lance os gastos com anúncio no centro de custo “Marketing” para ver quanto cada real investido trouxe de volta.</div>'}</section>
      <section class="card"><div class="card-h"><div><h3>Conversão por origem</h3><span class="faint" style="font-size:12.5px">Últimos 12 meses · atendimentos que viraram venda</span></div></div>
        ${n.porOrigem.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Origem</th><th class="num">Atendimentos</th><th class="num">Vendas</th><th class="num">Conversão</th><th class="num">Ticket</th></tr></thead><tbody>
          ${[...n.porOrigem].sort((x, y) => y.conv - x.conv).map((x) => `<tr><td>${esc(x.o)}</td><td class="num">${x.at}</td><td class="num">${x.g}</td><td class="num"><b>${pct(x.conv)}</b></td><td class="num">${x.g ? fmt(x.fat / x.g) : '—'}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="empty">Nenhum atendimento nos últimos 12 meses.</div>'}</section>
    </div>
    <section class="card"><div class="card-h"><h3>O que funciona para atrair cliente</h3></div><ul class="it-lista">
      <li><span class="ic">${ico('search')}</span><div><b>Perfil no Google com muitas avaliações</b>96% dos consumidores leem avaliações de empresas locais, e 83% leem no Google. Peça avaliação na entrega do carro, com foto. ${fonte('bright')}</div></li>
      <li><span class="ic">${ico('users')}</span><div><b>Resposta rápida no WhatsApp</b>79% das empresas brasileiras já usam o WhatsApp, mas só 4 em 10 automatizam. 66% dos brasileiros falam com empresas pelo app toda semana. ${fonte('whats', 'whats2')}</div></li>
      <li><span class="ic">${ico('target')}</span><div><b>Anúncio no Google para quem já procura</b>Quem busca “vitrificação” ou “PPF” na sua cidade já quer comprar. O clique custa pouco perto do ticket do serviço. ${fonte('google', 'google2')}</div></li>
      <li><span class="ic">${ico('layout')}</span><div><b>Instagram com antes e depois e vídeo do processo</b>Mostra o resultado e gera contatos. Use anúncio de mensagem que abre direto no WhatsApp. ${fonte('meta')}</div></li>
      <li><span class="ic">${ico('briefcase')}</span><div><b>Indicação e parceiros</b>Recomendação é o anúncio mais confiável, e lojas de seminovos vendem um volume recorde de carros. ${fonte('nielsen', 'fenauto')}</div></li>
    </ul></section>`;
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.dhsim || !S.itSim) return;
    S.itSim[t.dataset.dhsim] = dhNum(t.value); S.itSimMexeu = true;
    const el = $('#it-sim-res'); if (el) el.innerHTML = resultadoSim(S.itSim);
  });
  ACT.itCanal = (x) => { S.itSim.canal = x.dataset.k; render(); };
  ACT.itSimReset = () => { S.itSimMexeu = false; S.itSim = null; render(); };

  // ======================= PLANO DE AÇÕES =======================
  // prio(n): 3 = alta, 2 = média, 1 = normal, calculada com os números da empresa
  const ACOES = [
    { id: 'indicacao', t: 'Programa de indicação com recompensa', area: 'Comercial', esforco: 'Baixo', custo: 'Só o desconto ou o brinde',
      por: '83% das pessoas confiam na recomendação de conhecidos, mais que em qualquer anúncio. O cliente indicado já chega confiando.', fs: ['nielsen'],
      passos: ['Ofereça um benefício para quem indica (ex.: lavagem técnica ou revisão grátis) e um desconto para o indicado.', 'Entregue um cartão ou mensagem de WhatsApp pronta junto com o carro.', 'Marque a origem “Indicação” na ficha para medir aqui no sistema.'],
      seu: (n) => n.vendas12 ? `Hoje ${pct(n.indShare)} das suas vendas vêm de indicação${n.ind.at ? `, e elas fecham ${pct(n.ind.conv)} das vezes` : ''}.` : '',
      prio: (n) => (n.vendas12 && n.indShare < 0.2 ? 3 : 2) },
    { id: 'revisao', t: 'Revisão programada depois do serviço', area: 'Operacional', esforco: 'Baixo', custo: 'Sem custo',
      por: 'Perder 5% menos clientes aumentou o lucro de uma rede de serviços automotivos em 30% (estudo clássico da Harvard Business Review). Vitrificação e PPF pedem manutenção: é um motivo natural para o cliente voltar.', fs: ['reich', 'bain'],
      passos: ['Na entrega, já agende a revisão (6 meses para vitrificação; 12 meses para PPF).', 'Mande lembrete no WhatsApp uma semana antes.', 'Use a lista “Clientes para chamar de volta” na tela de Clientes.'],
      seu: (n) => n.C.length ? `${pct(n.recompra)} dos seus clientes compraram mais de uma vez.` : '',
      prio: (n) => (n.C.length && n.recompra < 0.25 ? 3 : 2) },
    { id: 'google', t: 'Perfil no Google e pedido de avaliação em toda entrega', area: 'Comercial', esforco: 'Baixo', custo: 'Gratuito',
      por: '96% dos consumidores leem avaliações de empresas locais, e 83% usam o Google para isso.', fs: ['bright'],
      passos: ['Complete o Perfil da Empresa no Google: horário, fotos, serviços e preços “a partir de”.', 'Na entrega, mande o link de avaliação pelo WhatsApp e peça uma foto do carro.', 'Responda todas as avaliações, inclusive as negativas.', 'Compare a sua nota e o número de avaliações com os concorrentes anotados em “Preços e concorrentes”.'],
      prio: () => 3 },
    { id: 'whats', t: 'Atendimento rápido e organizado no WhatsApp', area: 'Comercial', esforco: 'Médio', custo: 'Gratuito no WhatsApp Business',
      por: '79% das empresas brasileiras já usam o WhatsApp no negócio, mas só 4 em 10 têm mensagens automáticas. 66% dos brasileiros falam com empresas pelo app toda semana.', fs: ['whats', 'whats2'],
      passos: ['Use o WhatsApp Business com catálogo, saudação e respostas rápidas.', 'Responda o primeiro contato em poucos minutos durante o horário comercial.', 'Registre cada contato como atendimento no Comercial para medir a conversão.'],
      prio: (n) => (n.at12 && n.convGeral < 0.25 ? 3 : 2) },
    { id: 'usados', t: 'Pacotes para quem compra ou vende carro usado', area: 'Comercial', esforco: 'Médio', custo: 'Material de divulgação',
      por: 'Foram 18,5 milhões de usados vendidos em 2025, um recorde, e a frota tem em média quase 11 anos. Quem compra um usado quer deixá-lo “com cara de novo”; quem vende quer valorizar o carro.', fs: ['fenauto', 'sindipecas'],
      passos: ['Monte dois pacotes: “Pós-compra” (higienização, polimento e vitrificação) e “Pré-venda” (polimento e revitalização).', 'Divulgue nos grupos e anúncios de compra e venda de carros da sua cidade.', 'Ofereça condição especial para a loja de seminovos que indicar clientes.'],
      prio: () => 2 },
    { id: 'parceria', t: 'Parceria com concessionárias e lojas de seminovos', area: 'Diretoria', esforco: 'Alto', custo: 'Comissão por venda',
      por: 'Foram 2,55 milhões de carros novos e 18,5 milhões de usados vendidos em 2025. Quem vende o carro já está na frente do seu cliente na hora certa.', fs: ['fenabrave', 'fenauto'],
      passos: ['Liste 5 lojas e concessionárias perto da empresa.', 'Ofereça um pacote de proteção com preço de parceiro e comissão para o vendedor.', 'Lance as vendas com a origem “Parceiro” para ver o resultado.'],
      prio: () => 2 },
    { id: 'suv', t: 'Preço por porte e pacotes para SUV', area: 'Comercial', esforco: 'Baixo', custo: 'Sem custo',
      por: 'Os SUVs passaram de 47,9% para 54,9% dos carros novos em 2025, e em 2026 já passam de 60% em vários meses. Mais área significa mais filme e mais horas.', fs: ['suv', 'suv26'],
      passos: ['Separe a tabela em hatch/sedã, SUV médio e SUV grande ou picape.', 'Calcule o filme e as horas de cada porte e confira a margem na DRE.', 'Monte um pacote SUV (PPF frontal com vitrificação, por exemplo).'],
      prio: () => 2 },
    { id: 'eletricos', t: 'Oferta para donos de carro elétrico e híbrido', area: 'Comercial', esforco: 'Médio', custo: 'Divulgação',
      por: 'As vendas de elétricos e híbridos cresceram 26% em 2025 (223,9 mil), enquanto o mercado de leves cresceu 2,6%. É um público novo, com carros de maior valor.', fs: ['abve'],
      passos: ['Crie um pacote “carro novo” (PPF, vitrificação e película) para quem acabou de comprar.', 'Divulgue em grupos de donos de elétricos e perto de pontos de recarga.', 'Fale de proteção desde a entrega, não de correção.'],
      prio: () => 1 },
    { id: 'preco', t: 'Reajuste de preços e parcelamento sem juros', area: 'Financeiro', esforco: 'Baixo', custo: 'A taxa da maquininha',
      por: 'A inflação esperada é de 5,20% em 2026 e 5,38% em 2027, com a Selic em 13,75%. Sem reajuste, a margem encolhe todo ano, e com juros altos o parcelamento ajuda a fechar.', fs: ['focus', 'focus2'],
      passos: ['Reajuste a tabela pelo menos pela inflação uma vez por ano.', 'Ofereça parcelamento no cartão sem juros e coloque a taxa no preço.', 'Confira em “Preços e concorrentes” se cada serviço está dentro da faixa do mercado.'],
      prio: () => 2 },
    { id: 'recorrente', t: 'Plano mensal de manutenção', area: 'Comercial', esforco: 'Médio', custo: 'Sistema de cobrança recorrente',
      por: 'Receita recorrente dá previsibilidade. Já há lava-rápidos no Brasil vendendo pacote de 8 lavagens por mês por R$ 719,92, e manter o cliente aumenta o lucro.', fs: ['assin', 'reich'],
      passos: ['Monte um plano mensal (ex.: 2 lavagens técnicas e a manutenção da vitrificação).', 'Ofereça primeiro para quem já fez vitrificação ou PPF.', 'Cobre no cartão recorrente ou PIX automático.'],
      prio: (n) => (n.C.length >= 20 ? 2 : 1) },
    { id: 'pelicula', t: 'Película dentro da lei, com medição na entrega', area: 'Operacional', esforco: 'Baixo', custo: 'Um medidor de transmitância',
      por: 'Pela Resolução 960/2022 do Contran, o para-brisa e os vidros da dirigibilidade (laterais da frente) precisam deixar passar pelo menos 70% da luz. Nos vidros de trás não há mínimo se o carro tiver os dois retrovisores.', fs: ['contran', 'contran2'],
      passos: ['Explique a regra antes de vender e indique a película certa para cada vidro.', 'Meça a transmitância na entrega e mostre ao cliente.', 'Use isso como argumento de confiança contra quem aplica fora da regra.'],
      prio: () => 1 },
    { id: 'anuncio', t: 'Teste de anúncio com verba pequena e medição', area: 'Comercial', esforco: 'Médio', custo: 'R$ 1.000 a R$ 2.000 por mês para testar',
      por: 'O contato vindo do Instagram custa de R$ 12 a R$ 40 em serviços locais, e o clique no Google em estética automotiva, de R$ 0,62 a R$ 1,83. Com o ticket do setor, poucos clientes pagam o teste.', fs: ['meta', 'google'],
      passos: ['Use o simulador em “Tráfego e projeção” para definir a verba.', 'Rode 30 dias com um serviço só e anúncio de mensagem no WhatsApp.', 'Lance o gasto em Marketing e marque a origem em cada ficha.', 'Mantenha o anúncio só se o retorno ficar acima de 3 vezes o investido.'],
      seu: (n) => (n.cac ? `Hoje cada cliente novo custa ${fmt(n.cac)} em Marketing.` : ''),
      prio: (n) => (n.ltv3 && n.cac && n.ltv3 / n.cac >= 3 ? 2 : 1) },
    { id: 'concorrentes', t: 'Pesquisa de concorrentes a cada trimestre', area: 'Diretoria', esforco: 'Baixo', custo: 'Sem custo',
      por: 'As faixas de preço publicadas na internet variam muito por região e não há pesquisa oficial. O preço que importa é o da sua cidade.', fs: ['ppf', 'dry'],
      passos: ['Anote 3 a 5 concorrentes em “Preços e concorrentes”: preço, nota e número de avaliações no Google.', 'Peça orçamento como cliente, uma vez por trimestre.', 'Reveja a sua tabela e o que você oferece a mais (garantia, prazo, marca do filme).'],
      seu: () => { const c = concorrentes().length; return c ? `${c} concorrente${c === 1 ? '' : 's'} anotado${c === 1 ? '' : 's'}.` : 'Nenhum concorrente anotado ainda.'; },
      prio: () => (concorrentes().length < 3 ? 2 : 1) },
  ];
  const ST = [['afazer', 'A fazer'], ['fazendo', 'Fazendo'], ['feito', 'Feito']];
  const estado = (id) => DHX.inteligencia['acao-' + id] || {};
  VIEWS.intAcoes = () => {
    const n = numeros(), filtro = S.f.itAcao || 'abertas';
    const L = ACOES.map((x) => ({ ...x, p: x.prio(n), st: estado(x.id).status || 'afazer' }))
      .sort((x, y) => (x.st === 'feito') - (y.st === 'feito') || (y.st === 'fazendo') - (x.st === 'fazendo') || y.p - x.p);
    const V = L.filter((x) => filtro === 'todas' || (filtro === 'feitas' ? x.st === 'feito' : x.st !== 'feito'));
    const cont = (s) => L.filter((x) => x.st === s).length;
    return head('Plano de ações', 'O que a empresa pode fazer para crescer nos próximos anos. Cada ação mostra a pesquisa por trás e a prioridade, calculada com os números da sua empresa.') + `
    <div class="kpis">
      <div class="kpi hl"><span class="k"><i class="ki">${ico('alert')}</i>Prioridade alta</span><span class="v">${L.filter((x) => x.p === 3 && x.st !== 'feito').length}</span><span class="d">ações para começar primeiro</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('clipboard')}</i>A fazer</span><span class="v">${cont('afazer')}</span><span class="d">de ${L.length} ações</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('clock')}</i>Fazendo</span><span class="v">${cont('fazendo')}</span><span class="d">em andamento</span></div>
      <div class="kpi"><span class="k"><i class="ki">${ico('check')}</i>Feitas</span><span class="v">${cont('feito')}</span><span class="d">${L.length ? pct(cont('feito') / L.length) : ''} do plano</span></div>
    </div>
    <div class="filters">${G.seg(filtro, [['abertas', 'A fazer e fazendo'], ['feitas', 'Feitas'], ['todas', 'Todas']], 'itAcaoF')}</div>
    <div class="it-acoes">${V.length ? V.map((x) => { const e = estado(x.id), seu = x.seu ? x.seu(n) : ''; return `<article class="it-acao ${x.st === 'feito' ? 'feito' : ''}">
      <div class="t"><div><h4>${esc(x.t)}</h4><div class="tags" style="margin-top:6px"><span class="it-prio p${x.p}">${x.p === 3 ? 'PRIORIDADE ALTA' : x.p === 2 ? 'PRIORIDADE MÉDIA' : 'QUANDO DER'}</span><span class="tag">${esc(x.area)}</span><span class="tag">Esforço ${esc(x.esforco.toLowerCase())}</span><span class="tag">${esc(x.custo)}</span></div></div>
        ${pode() ? G.seg(x.st, ST, 'itSt').replace(/data-a="itSt"/g, `data-a="itSt" data-id="${x.id}"`) : chip(x.st === 'feito' ? 'ok' : x.st === 'fazendo' ? 'info' : 'neu', (ST.find((s) => s[0] === x.st) || [])[1])}</div>
      <div class="por"><p><b>Por quê:</b> ${esc(x.por)}</p>${fonte(...x.fs)}</div>
      ${seu ? `<div class="seu"><b>Na sua empresa:</b> ${esc(seu)}</div>` : ''}
      <div><b style="font-size:13.5px">Como fazer</b><ol style="margin-top:4px">${x.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></div>
      <div class="rod"><span class="meta">${e.resp ? `Responsável: <b>${esc(e.resp)}</b>` : ''}${e.prazo ? ` · prazo ${fdate(e.prazo)}` : ''}${e.nota ? ` · ${esc(e.nota)}` : ''}${e.atualizadoEm ? ` · atualizado em ${fdate(e.atualizadoEm.slice(0, 10))}` : ''}</span>
        ${pode() ? `<button class="btn sm ghost" data-a="itAcaoEd" data-id="${x.id}">${ico('edit')}Responsável e prazo</button>` : ''}</div>
    </article>`; }).join('') : '<div class="empty">Nenhuma ação aqui.</div>'}</div>`;
  };
  ACT.itAcaoF = (x) => { S.f.itAcao = x.dataset.k; render(); };
  ACT.itSt = (x) => { if (!pode()) return; const id = x.dataset.id; dhxSalvar('inteligencia', 'acao-' + id, { ...estado(id), tipo: 'acao', status: x.dataset.k, atualizadoEm: new Date().toISOString() }); render(); toast(x.dataset.k === 'feito' ? 'Ação concluída.' : 'Ação atualizada.'); };
  ACT.itAcaoEd = (x) => {
    const id = x.dataset.id, e = estado(id), ac = ACOES.find((y) => y.id === id); if (!ac) return;
    const nomes = [...new Set([...(typeof EQUIPE !== 'undefined' ? EQUIPE.map((p) => p.nome) : []), (A || {}).nome].filter(Boolean))];
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('check')}</span><div><span class="muted">Plano de ações</span><h2>${esc(ac.t)}</h2></div></div>
      <div class="fields">
        <div class="field"><label for="ia-r">Responsável</label><input id="ia-r" list="ia-rl" value="${esc(e.resp || '')}"><datalist id="ia-rl">${nomes.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <div class="field"><label for="ia-p">Prazo</label><input id="ia-p" type="date" value="${esc(e.prazo || '')}"></div>
        <div class="field" style="grid-column:1/-1"><label for="ia-n">Anotação</label><input id="ia-n" value="${esc(e.nota || '')}" placeholder="Ex.: cartão de indicação encomendado"></div>
      </div>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="itAcaoSalvar" data-id="${id}">Salvar</button></div>`);
  };
  ACT.itAcaoSalvar = (x) => {
    const id = x.dataset.id;
    dhxSalvar('inteligencia', 'acao-' + id, { ...estado(id), tipo: 'acao', status: estado(id).status || 'afazer', resp: $('#ia-r').value.trim(), prazo: $('#ia-p').value, nota: $('#ia-n').value.trim(), atualizadoEm: new Date().toISOString() });
    fecharDlg(); render(); toast('Ação atualizada.');
  };

  // desenha o menu com o novo setor (a tela já foi montada antes deste script)
  try { render(); } catch (e) { /* a tela se redesenha na próxima ação */ }
})();
