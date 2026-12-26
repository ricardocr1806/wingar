// 7º setor: Assistente do dono (em teste, só para as empresas listadas em src/lib/pagina-empresa.ts).
// Lê o sistema inteiro (comercial, operação, financeiro, tráfego e estoque), dá uma nota de 0 a 10 para cada área,
// aponta os gargalos e o que fazer, e responde perguntas do dono numa conversa no estilo de um agente.
// Toda semana (ao abrir a aba na semana nova) guarda o relatório da semana anterior na coleção "assistente"
// (só administrador), para comparar uma semana com a outra. Por enquanto as respostas saem dos números do próprio
// sistema, sem custo; a conversa livre com IA entra quando o dono escolher a opção (ver "Como funciona").
(function () {
  const A = window.DH_ACESSO;
  if (A && !A.admin) return;
  if (!window.dhG || typeof DEPTS === 'undefined') return;
  const G = window.dhG;
  window.DHX = window.DHX || {};
  if (!DHX.assistente) DHX.assistente = {};
  const pode = () => !A || !!A.admin;

  const css = document.createElement('style');
  css.textContent = `
    :root{--ass:#BE185D} :root[data-theme="dark"]{--ass:#F472B6}
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--ass:#F472B6} }
    .app[data-dept="assistente"],.dlg[data-dept="assistente"]{--acc:var(--ass)}
    .dept.d7{--dc:var(--ass)}
    .as-wrap{display:grid;grid-template-columns:310px minmax(0,1fr);border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--surface);min-height:640px}
    .as-lado{border-right:1px solid var(--line);padding:16px 10px;display:flex;flex-direction:column;gap:2px;min-width:0}
    .as-lado h4{margin:0 8px 2px;font-size:15px}
    .as-lado .sub{margin:0 8px 12px;font-size:12.5px;color:var(--muted)}
    .as-lado .rot{margin:8px 8px 6px;font-size:12px;font-weight:700;color:var(--muted)}
    .as-conv{display:grid;grid-template-columns:42px minmax(0,1fr);gap:10px;align-items:center;text-align:left;width:100%;border:0;background:none;padding:9px 8px;border-radius:12px;cursor:pointer;color:inherit;font:inherit}
    .as-conv:hover{background:color-mix(in srgb,var(--fg) 5%,transparent)}
    .as-conv[aria-current="true"]{background:color-mix(in srgb,var(--acc) 10%,transparent)}
    .as-conv b{font-size:14.5px} .as-conv b small{font-weight:500;color:var(--muted);font-size:12.5px;margin-left:5px}
    .as-conv span.l{display:block;font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .as-av{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;position:relative}
    .as-av svg{width:19px;height:19px}
    .as-av i{position:absolute;right:-2px;bottom:-2px;min-width:18px;height:18px;border-radius:9px;padding:0 4px;font:800 10.5px/18px var(--f-body);font-style:normal;text-align:center;background:var(--surface);border:1.5px solid currentColor}
    .as-chat{display:flex;flex-direction:column;min-width:0}
    .as-cab{display:flex;gap:12px;align-items:center;padding:14px 22px;border-bottom:1px solid var(--line)}
    .as-cab b{display:block;font-size:15.5px} .as-cab span{font-size:12.5px;color:var(--muted)}
    .as-msgs{flex:1;overflow:auto;padding:20px 24px;display:flex;flex-direction:column;gap:20px;max-height:600px;min-height:360px}
    .as-m.eu{align-self:flex-end;background:color-mix(in srgb,var(--acc) 12%,var(--surface));border-radius:16px 16px 4px 16px;padding:10px 14px;max-width:78%;font-size:14.5px;line-height:1.5;white-space:pre-wrap}
    .as-m.ia .txt{font-size:14.5px;line-height:1.62;max-width:820px}
    .as-m.ia .txt p{margin:0 0 10px} .as-m.ia .txt ul,.as-m.ia .txt ol{margin:0 0 12px;padding-left:20px} .as-m.ia .txt li{margin-bottom:6px}
    .as-m.ia .txt b{font-variant-numeric:tabular-nums}
    .as-m .quem{font-size:12px;color:var(--muted);margin-top:2px}
    .as-sug{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
    .as-sug button{border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:999px;padding:6px 12px;font:600 12.5px var(--f-body);cursor:pointer}
    .as-sug button:hover{border-color:var(--acc);color:var(--acc)}
    .as-env{padding:12px 22px 16px;border-top:1px solid var(--line)}
    .as-env form{display:flex;gap:10px;align-items:flex-end;border:1.5px solid var(--line);border-radius:18px;padding:8px 8px 8px 16px;background:var(--surface)}
    .as-env form:focus-within{border-color:var(--acc)}
    .as-env textarea{flex:1;border:0!important;outline:0;box-shadow:none!important;resize:none;background:transparent!important;color:inherit;font:15px/1.5 var(--f-body);min-height:26px;max-height:140px;padding:6px 0}
    .as-env button.ir{width:40px;height:40px;border-radius:50%;border:0;background:var(--fg);color:var(--surface);display:grid;place-items:center;cursor:pointer;flex:0 0 auto}
    .as-env button.ir svg{width:17px;height:17px;transform:rotate(-90deg)}
    .as-env .dica{font-size:12px;color:var(--muted);text-align:center;margin-top:8px}
    @media (max-width:900px){ .as-wrap{grid-template-columns:minmax(0,1fr)} .as-lado{border-right:0;border-bottom:1px solid var(--line);flex-direction:row;overflow-x:auto;gap:6px;padding:10px} .as-lado h4,.as-lado .sub,.as-lado .rot{display:none}
      .as-conv{grid-template-columns:42px;width:auto;flex:0 0 auto;justify-items:center;padding:6px} .as-conv > span:last-child{display:none} .as-msgs{padding:16px 14px;max-height:none} .as-cab{padding:12px 14px} .as-env{padding:10px 12px 14px} }
    .as-areas{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
    .as-area{border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--surface);display:flex;flex-direction:column;gap:10px;min-width:0}
    .as-area .top{display:flex;gap:12px;align-items:center}
    .as-area .top b{font-size:15.5px;display:block} .as-area .top span{font-size:12.5px;color:var(--muted)}
    .as-nota{font:800 30px/1 var(--f-body);font-variant-numeric:tabular-nums;margin-left:auto;text-align:right}
    .as-nota small{font-size:13px;color:var(--muted);font-weight:600}
    .as-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px}
    .as-nums div{background:var(--surface-3);border-radius:10px;padding:8px 10px;min-width:0}
    .as-nums .k{display:block;font-size:11.5px;color:var(--muted);line-height:1.3}
    .as-nums .v{display:block;font:800 15px/1.3 var(--f-body);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    .as-ach{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.45}
    .as-ach li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px}
    .as-ach li::before{content:'';width:8px;height:8px;border-radius:50%;margin-top:6px;background:var(--warn)}
    .as-ach li.s3::before{background:var(--bad)} .as-ach li.s1::before{background:var(--faint)}
    .as-ach li span{color:var(--muted);display:block;font-size:12.5px}
    .as-hero{display:grid;grid-template-columns:auto minmax(0,1fr);gap:24px;align-items:center}
    @media (max-width:700px){ .as-hero{grid-template-columns:minmax(0,1fr)} .as-nums{grid-template-columns:repeat(2,minmax(0,1fr))} }
    .as-gauge{width:170px;height:170px;position:relative}
    .as-gauge svg{width:170px;height:170px;transform:rotate(-90deg)}
    .as-gauge div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
    .as-gauge b{font:800 44px/1 var(--f-body);font-variant-numeric:tabular-nums} .as-gauge span{font-size:12.5px;color:var(--muted);margin-top:4px}
    .as-barras{display:flex;flex-direction:column;gap:10px}
    .as-barras > div{display:grid;grid-template-columns:110px minmax(0,1fr) 54px;gap:12px;align-items:center;font-size:13.5px}
    .as-barras .br{height:12px;border-radius:6px;background:var(--surface-3);overflow:hidden}
    .as-barras .br b{display:block;height:100%;border-radius:6px}
    .as-barras .vl{text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
    .as-demo{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px dashed color-mix(in srgb,var(--acc) 55%,transparent);background:color-mix(in srgb,var(--acc) 8%,transparent);border-radius:14px;padding:10px 14px;font-size:13.5px;margin-bottom:14px}
    .as-pre{width:100%;min-height:320px;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace}
    .as-op{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
    .as-op > div{border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:6px;background:var(--surface)}
    .as-op b.p{font:800 20px var(--f-body)} .as-op .m{font-size:12.5px;color:var(--muted);line-height:1.45}`;
  document.head.appendChild(css);

  DEPTS.assistente = { n: 7, icon: 'layout', nome: 'Assistente', etapa: 'Etapa 7 · Visão do dono', user: (A || window.DH_VITRINE || {}).nome || 'Diretoria', papel: 'Diretoria',
    menu: [['asConversa', 'Conversa', 'doc'], ['asSemana', 'Relatório da semana', 'clipboard'], ['asGargalos', 'Gargalos por área', 'alert'], ['asComo', 'Como funciona', 'layers']] };

  // ======================= utilidades =======================
  const n0 = (v) => Math.round(+v || 0).toLocaleString('pt-BR');
  const pc = (v, c = 0) => ((+v || 0) * 100).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }) + '%';
  const div = (a, b) => (b ? a / b : 0);
  const dia = (d, k) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
  const difDias = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  const hoje = () => window.DH_HOJE_REAL || HOJE;
  const ddmm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const dt = (r) => String(r.data || '').slice(0, 10);
  const em = (d, a, b) => !!d && d >= a && d <= b;
  const val = (r) => (r._v != null ? r._v : typeof total === 'function' ? total(r) : 0);
  const tit = (r) => (r.fin && Array.isArray(r.fin.titulos) ? r.fin.titulos : []);
  const segunda = (d) => { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return dia(d, -((w + 6) % 7)); };
  const media = (L) => (L.length ? L.reduce((t, v) => t + v, 0) / L.length : 0);
  const nomeCli = (r) => ((r.cliente || {}).nome || 'Cliente sem nome');
  const carro = (r) => ((r.veiculo || {}).modelo || '');
  const ch = (a, b) => (b ? a / b - 1 : null);
  const varTx = (d) => (d == null ? '' : (d >= 0 ? '+' : '−') + pc(Math.abs(d)));

  const AREAS = [
    ['geral', 'Assistente', 'Empresa inteira', 'layout'],
    ['comercial', 'Comercial', 'Vendas, conversão e consultores', 'briefcase'],
    ['operacao', 'Operação', 'Pátio, prazos e técnicos', 'car'],
    ['financeiro', 'Financeiro', 'Caixa, a receber e a pagar', 'wallet'],
    ['trafego', 'Tráfego', 'Anúncios e leads', 'trend'],
    ['estoque', 'Estoque', 'Material acabando', 'layers'],
  ];
  const corArea = (k) => (k === 'geral' ? 'var(--acc)' : G.cor(AREAS.findIndex((a) => a[0] === k) - 1));
  const nomeArea = (k) => (AREAS.find((a) => a[0] === k) || [k, k])[1];
  const estado = (n) => (n == null ? ['neu', 'Sem dados'] : n >= 8 ? ['ok', 'Bem'] : n >= 6 ? ['warn', 'Atenção'] : ['bad', 'Gargalo']);
  const av = (k, nota) => `<span class="as-av" style="background:color-mix(in srgb,${corArea(k)} 16%,transparent);color:${corArea(k)}">${ico((AREAS.find((a) => a[0] === k) || [])[3] || 'layout')}${nota != null ? `<i>${nota}</i>` : ''}</span>`;

  // ======================= dados =======================
  // Sem atendimentos próprios, a tela abre com o exemplo (com a faixa avisando). Quem escolher decide.
  const auto = () => { if (S.asEscolha == null) S.asDemo = !(DB || []).length; };
  let demoC = null;
  function demo() {
    const h = hoje();
    if (demoC && demoC.hoje === h) return demoC;
    let s = 73313; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pega = (a) => a[Math.floor(r() * a.length)], entre = (a, b) => Math.round(a + r() * (b - a));
    const CONS = [['Mariana Costa', 0.52], ['Rafael Oliveira', 0.46], ['Juliana Prado', 0.2]], ORIG = ['Instagram', 'Instagram', 'Google', 'Indicação', 'Cliente de carteira', 'Lead', 'Fachada'];
    const NOMES = ['Ricardo Almeida', 'Fernanda Ribeiro', 'Gustavo Martins', 'Patrícia Gomes', 'Eduardo Carvalho', 'Camila Duarte', 'Leonardo Freitas', 'Beatriz Nogueira', 'Marcelo Teixeira', 'Aline Barros', 'Rodrigo Pires', 'Vanessa Moreira', 'Daniel Azevedo', 'Larissa Mendes', 'Felipe Cardoso', 'Renata Lopes', 'Gabriel Monteiro', 'Tatiana Rezende', 'Henrique Dias', 'Natália Campos'];
    const CARROS = ['BMW X5', 'Porsche Macan', 'Volvo XC60', 'Toyota Corolla Cross', 'Jeep Compass', 'Audi Q5', 'Mercedes GLC 300', 'BYD Song Plus', 'Honda Civic', 'Range Rover Evoque', 'Tesla Model Y'];
    const VAL = [1200, 2400, 3200, 3200, 6900, 6900, 9800, 17490, 21900];
    const MOT = ['Preço', 'Preço', 'Preço', 'Fechou com concorrente', 'Sem retorno do cliente', 'Prazo de entrega', 'Desistiu do serviço'];
    const at = []; let id = 0;
    for (let d = -180; d <= -1; d++) {
      const data = dia(h, d), qtd = (d >= -7 ? 1.1 : 1.45) * (r() + r()), n = Math.floor(qtd + 0.3);
      for (let k = 0; k < n; k++) {
        const [cons, pc0] = pega(CONS), idade = -d, x = { id: 'X' + ++id, data, consultor: cons, origem: pega(ORIG), cliente: { nome: pega(NOMES) }, veiculo: { modelo: pega(CARROS) }, _v: pega(VAL) };
        const u = r();
        if (idade > 12) { x.status = u < pc0 ? 'Ganho' : u < pc0 + (1 - pc0) * 0.95 ? 'Perdido' : 'Andamento'; }
        else x.status = u < pc0 * 0.8 ? 'Ganho' : u < pc0 * 0.8 + 0.12 ? 'Perdido' : 'Andamento';
        x.etapa = x.status === 'Ganho' ? 'Fechamento' : x.status === 'Perdido' ? pega(['Tratativa', 'Potencial de compra', 'Follow-up']) : pega(['1º Contato', 'Tratativa', 'Potencial de compra', 'Follow-up']);
        if (x.status === 'Perdido') x.motivo = pega(MOT);
        if (x.status === 'Ganho') {
          const ent = dia(data, entre(0, 3)), sai = dia(ent, entre(3, 7));
          x.ag = { entrada: ent, saida: sai };
          let et = 'entregue';
          if (ent > h) et = 'agendado';
          else if (sai >= h) et = pega(['aguardando', 'corte', 'lavagem', 'aplicacao', 'aplicacao', 'finalizacao', 'pronto']);
          else if (difDias(sai, h) <= 8 && r() < 0.6) et = pega(['aplicacao', 'aplicacao', 'finalizacao', 'pronto']);
          x.op = { etapa: et, tecnico: pega(['William Santos', 'Diego Martins', 'Diego Martins']) };
          const e = Math.round(x._v * 0.5);
          x.fin = { titulos: [{ desc: 'Entrada', valor: e, venc: data, recebido: true, dataRec: data }, { desc: 'Saldo', valor: x._v - e, venc: sai, recebido: sai < h && (difDias(sai, h) > 25 || r() < 0.7), dataRec: sai }] };
          if (!x.fin.titulos[1].recebido) x.fin.titulos[1].dataRec = '';
        }
        at.push(x);
      }
    }
    const pagar = [];
    for (let m = -3; m <= 1; m++) {
      const b = new Date(h + 'T12:00:00Z'); b.setUTCDate(1); b.setUTCMonth(b.getUTCMonth() + m); const ym = b.toISOString().slice(0, 7);
      [['Aluguel do galpão', 'Imobiliária Centro', 'Aluguel', 6500, 5], ['Folha de pagamento', 'Equipe', 'Folha', 18400, 5], ['Energia', 'Enel', 'Contas de consumo', 1180, 10], ['Meta Ads', 'Meta', 'Marketing', 3000, 15],
        ['Bobinas de PPF', 'Distribuidora PPF', 'Material', 7800, 20], ['Contabilidade', 'Escritório Fiscal', 'Serviços', 900, 10], ['Sistema e software', 'DetailHub', 'Serviços', 300, 12]]
        .forEach(([desc, forn, cat, v, dd]) => { const venc = ym + '-' + String(dd).padStart(2, '0'); pagar.push({ desc, forn, cat, valor: Math.round(v * (0.94 + r() * 0.12)), venc, pago: venc < dia(h, -9) || (venc < h && desc !== 'Bobinas de PPF' && desc !== 'Energia') }); });
    }
    const perf = [];
    for (let d = -28; d <= -1; d++) { const gasto = 95 + r() * 20, cpl = d >= -7 ? 21 + r() * 4 : 15 + r() * 3; perf.push({ tipo: 'metrica', data: dia(h, d), anuncio: 'Exemplo', gasto, leads: Math.round(gasto / cpl), imp: 4200, cli: 40 }); }
    const est = [{ tipo: 'item', nome: 'PPF Gloss (bobina 15 m)', _pct: 0.11, minimo: 15 }, { tipo: 'item', nome: 'Película nano cerâmica', _pct: 0.07, minimo: 15 }, { tipo: 'item', nome: 'Vitrificador 9H', _pct: 0.42, minimo: 20 }, { tipo: 'item', nome: 'Shampoo neutro (galão)', _pct: 0.6, minimo: 15 }];
    demoC = { hoje: h, at, pagar, perf, est, demo: true };
    return demoC;
  }
  function fonte() {
    if (S.asDemo) return demo();
    const L = typeof dhPG === 'function' ? dhPG() : (typeof PAGAR !== 'undefined' ? PAGAR : []);
    return { hoje: hoje(), at: (DB || []).filter((r) => r && r.data), pagar: (L || []).filter(Boolean), perf: Object.values(DHX.performance || {}).filter(Boolean), est: typeof dhxLista === 'function' ? dhxLista('estoque') : [], demo: false };
  }

  // ======================= análise =======================
  // fim = último dia fechado da semana analisada (por padrão, ontem). A régua é a própria empresa (as 4 semanas antes).
  function diagnostico(F, fimIn) {
    const fim = fimIn || dia(F.hoje, -1), ini = dia(fim, -6), ref = dia(fim, 1);
    const sem = (k) => [dia(ini, -7 * k), dia(fim, -7 * k)];
    const at = F.at, Z = { ini, fim, areas: {} };
    const add = (k, o) => (Z.areas[k] = { k, nome: nomeArea(k), ...o });

    // ---------- comercial ----------
    {
      const naSem = (a, b) => at.filter((r) => em(dt(r), a, b));
      const novos = naSem(ini, fim).length, novosB = media([1, 2, 3, 4].map((k) => naSem(...sem(k)).length));
      const ganhos = naSem(ini, fim).filter((r) => r.status === 'Ganho'), vend = ganhos.reduce((t, r) => t + val(r), 0);
      const vendB = media([1, 2, 3, 4].map((k) => naSem(...sem(k)).filter((r) => r.status === 'Ganho').reduce((t, r) => t + val(r), 0)));
      const dec = (a, b) => at.filter((r) => em(dt(r), a, b) && (r.status === 'Ganho' || r.status === 'Perdido'));
      const conv = (L) => (L.length >= 5 ? L.filter((r) => r.status === 'Ganho').length / L.length : null);
      const d30 = dia(fim, -29), c30 = conv(dec(d30, fim)), c30a = conv(dec(dia(d30, -30), dia(d30, -1)));
      const parados = at.filter((r) => r.status === 'Andamento' && dt(r) <= dia(fim, -10) && dt(r) >= dia(fim, -120)), potencial = parados.reduce((t, r) => t + val(r), 0);
      const d60 = dia(fim, -59), perd = at.filter((r) => r.status === 'Perdido' && em(dt(r), d60, fim));
      const mot = {}; perd.forEach((r) => { const m = r.motivo || 'Sem motivo anotado'; mot[m] = (mot[m] || 0) + 1; });
      const motivos = Object.entries(mot).sort((a, b) => b[1] - a[1]);
      const grupo = (campo) => { const g = {}; dec(d60, fim).forEach((r) => { const c = r[campo] || 'Não informado'; const x = (g[c] = g[c] || { n: 0, g: 0, v: 0 }); x.n++; if (r.status === 'Ganho') { x.g++; x.v += val(r); } }); return Object.entries(g).map(([nome, x]) => ({ nome, ...x, conv: x.g / x.n })).sort((a, b) => b.v - a.v); };
      const cons = grupo('consultor'), orig = grupo('origem');
      const consOk = cons.filter((c) => c.n >= 5), melhor = [...consOk].sort((a, b) => b.conv - a.conv)[0], pior = [...consOk].sort((a, b) => a.conv - b.conv)[0];
      const ticket = div(vend, ganhos.length);
      const ach = []; let n = 10;
      if (!at.length) add('comercial', { nota: null, nums: [], ach: [], semDados: 'Nenhum atendimento lançado.' });
      else {
        if (novosB >= 3 && novos < novosB * 0.75) { n -= 2; ach.push({ s: 2, t: `Entraram ${n0(novos)} atendimentos na semana, contra ${n0(novosB)} por semana antes`, a: 'Ver no Tráfego se o anúncio perdeu força e cobrar indicação dos clientes entregues.' }); }
        if (c30 != null && c30a != null && c30 < c30a * 0.85) { n -= 2; ach.push({ s: 2, t: `Conversão caiu para ${pc(c30)} nos últimos 30 dias (era ${pc(c30a)})`, a: 'Revisar os orçamentos perdidos da semana com a equipe e ajustar a abordagem.' }); }
        if (vendB > 0 && vend < vendB * 0.7) { n -= 1.5; ach.push({ s: 2, t: `Vendas da semana em ${fmt(vend)}, abaixo da média de ${fmt(vendB)}`, a: 'Atacar os negócios parados: são o caminho mais rápido para recuperar a semana.' }); }
        if (parados.length >= 4) { n -= parados.length >= 10 ? 2.5 : 1.5; ach.push({ s: parados.length >= 10 ? 3 : 2, t: `${n0(parados.length)} negócios parados há mais de 10 dias, somando ${fmt(potencial)}`, a: 'Fazer uma rodada de follow-up hoje: ligar ou mandar mensagem para cada um e dar um próximo passo com data.' }); }
        if (melhor && pior && melhor !== pior && pior.conv < melhor.conv * 0.55) { n -= 1; ach.push({ s: 2, t: `${pior.nome} converte ${pc(pior.conv)}; ${melhor.nome} converte ${pc(melhor.conv)}`, a: `Colocar ${pior.nome.split(' ')[0]} para acompanhar os atendimentos de ${melhor.nome.split(' ')[0]} por uma semana e revisar juntos os perdidos.` }); }
        if (motivos[0] && perd.length >= 5 && motivos[0][1] / perd.length >= 0.35) ach.push({ s: 1, t: `Motivo de perda mais comum: "${motivos[0][0]}" (${motivos[0][1]} de ${perd.length})`, a: motivos[0][0] === 'Preço' ? 'Mostrar valor antes do preço: antes e depois, garantia e parcelamento. Ter uma opção de entrada mais barata.' : 'Anotar o motivo em todos os perdidos e tratar o mais comum na reunião da semana.' });
        add('comercial', { nota: Math.max(1, Math.round(n)), nums: [['Vendas na semana', fmt(vend), vendB ? varTx(ch(vend, vendB)) + ' vs média' : ''], ['Conversão 30 dias', c30 == null ? '—' : pc(c30), c30a != null && c30 != null ? 'era ' + pc(c30a) : ''], ['Negócios parados', n0(parados.length), parados.length ? fmt(potencial) : '']],
          ach, ex: { novos, novosB, vend, vendB, ganhos: ganhos.length, ticket, c30, c30a, parados, potencial, motivos, perd: perd.length, cons, orig, melhor, pior } });
      }
    }

    // ---------- operação ----------
    {
      const pat = at.filter((r) => r.status === 'Ganho' && r.op && r.op.etapa && r.op.etapa !== 'entregue' && r.op.etapa !== 'agendado');
      const atras = pat.filter((r) => r.ag && r.ag.saida && r.ag.saida < ref && r.op.etapa !== 'pronto');
      const prontos = pat.filter((r) => r.op.etapa === 'pronto' && r.ag && r.ag.saida && r.ag.saida < ref);
      const porEt = {}; pat.forEach((r) => { porEt[r.op.etapa] = (porEt[r.op.etapa] || 0) + 1; });
      const et = Object.entries(porEt).sort((a, b) => b[1] - a[1]);
      const ent = at.filter((r) => r.op && r.op.etapa === 'entregue' && r.ag && r.ag.entrada && r.ag.saida && em(r.ag.saida, dia(fim, -59), fim));
      const tempo = media(ent.map((r) => difDias(r.ag.entrada, r.ag.saida)));
      const tec = {}; pat.forEach((r) => { const t = r.op.tecnico || 'Sem técnico'; tec[t] = (tec[t] || 0) + 1; });
      const tecs = Object.entries(tec).sort((a, b) => b[1] - a[1]);
      const ach = []; let n = 10;
      if (!pat.length && !ent.length) add('operacao', { nota: null, nums: [], ach: [], semDados: 'Nenhuma ordem de serviço no pátio.' });
      else {
        if (atras.length) { n -= Math.min(5, atras.length * 1.2); ach.push({ s: atras.length >= 3 ? 3 : 2, t: `${n0(atras.length)} carro(s) passaram da data de entrega`, a: 'Avisar cada cliente hoje com a nova data e ver com o responsável técnico o que está travando.' }); }
        if (prontos.length >= 2) { n -= 1; ach.push({ s: 1, t: `${n0(prontos.length)} carro(s) prontos esperando o cliente retirar`, a: 'Ligar para agendar a retirada: carro parado ocupa vaga e segura o recebimento do saldo.' }); }
        if (et[0] && pat.length >= 4 && et[0][1] / pat.length >= 0.45) { n -= 1; ach.push({ s: 2, t: `Fila em "${et[0][0]}": ${et[0][1]} de ${pat.length} carros estão nessa etapa`, a: 'Remanejar alguém da equipe para essa etapa até a fila andar.' }); }
        if (tecs.length >= 2 && tecs[0][1] >= 2 * Math.max(1, tecs[tecs.length - 1][1]) && tecs[0][1] >= 4) { n -= 0.5; ach.push({ s: 1, t: `${tecs[0][0]} está com ${tecs[0][1]} carros; ${tecs[tecs.length - 1][0]} com ${tecs[tecs.length - 1][1]}`, a: 'Equilibrar os próximos carros entre os técnicos.' }); }
        add('operacao', { nota: Math.max(1, Math.round(n)), nums: [['No pátio', n0(pat.length), ''], ['Atrasados', n0(atras.length), atras.length ? 'passaram da entrega' : 'nenhum'], ['Tempo médio', ent.length ? n0(tempo) + ' dias' : '—', 'da entrada à entrega']], ach, ex: { pat, atras, prontos, et, tempo, tecs } });
      }
    }

    // ---------- financeiro ----------
    {
      const T = at.flatMap((r) => tit(r).map((t) => ({ ...t, r })));
      const venc = T.filter((t) => !t.recebido && t.venc && t.venc < ref), vencV = venc.reduce((t, x) => t + (+x.valor || 0), 0);
      const rec30 = T.filter((t) => !t.recebido && em(t.venc, ref, dia(ref, 29))).reduce((t, x) => t + (+x.valor || 0), 0);
      const recSem = T.filter((t) => t.recebido && em(t.dataRec, ini, fim)).reduce((t, x) => t + (+x.valor || 0), 0);
      const P = F.pagar.filter((p) => !p.pago), pVenc = P.filter((p) => p.venc && p.venc < ref), pVencV = pVenc.reduce((t, p) => t + (+p.valor || 0), 0);
      const pag7 = P.filter((p) => em(p.venc, ref, dia(ref, 6))), pag30 = P.filter((p) => em(p.venc, ref, dia(ref, 29))).reduce((t, p) => t + (+p.valor || 0), 0);
      const saldo30 = rec30 - pag30 - pVencV;
      const mes = ref.slice(0, 7), dMes = +ref.slice(8, 10), mesA = dia(ref.slice(0, 8) + '01', -1).slice(0, 7);
      const fatM = at.filter((r) => r.status === 'Ganho' && dt(r).slice(0, 7) === mes && +dt(r).slice(8, 10) < dMes).reduce((t, r) => t + val(r), 0);
      const fatA = at.filter((r) => r.status === 'Ganho' && dt(r).slice(0, 7) === mesA && +dt(r).slice(8, 10) < dMes).reduce((t, r) => t + val(r), 0);
      const ach = []; let n = 10;
      if (!T.length && !F.pagar.length) add('financeiro', { nota: null, nums: [], ach: [], semDados: 'Nada lançado em contas a receber ou a pagar.' });
      else {
        if (venc.length) { n -= venc.length >= 5 ? 2.5 : 1.5; ach.push({ s: venc.length >= 5 ? 3 : 2, t: `${fmt(vencV)} vencidos a receber, em ${n0(venc.length)} parcela(s)`, a: 'Cobrar hoje, do maior para o menor valor. Carro com saldo em aberto só sai depois do pagamento.' }); }
        if (pVenc.length) { n -= 2; ach.push({ s: 3, t: `${n0(pVenc.length)} conta(s) a pagar vencida(s): ${fmt(pVencV)}`, a: 'Pagar ou renegociar hoje para não pagar juros nem travar fornecedor.' }); }
        if (saldo30 < 0) { n -= 2; ach.push({ s: 3, t: `Nos próximos 30 dias sai ${fmt(-saldo30)} a mais do que entra`, a: 'Antecipar recebimentos (entrada maior nas vendas novas) e segurar gastos que podem esperar.' }); }
        if (fatA > 0 && fatM < fatA * 0.8) { n -= 1.5; ach.push({ s: 2, t: `Faturamento do mês em ${fmt(fatM)}, ${pc(1 - fatM / fatA)} abaixo do mesmo ponto do mês passado`, a: 'Ver os negócios parados no Comercial: são a venda mais perto de fechar.' }); }
        add('financeiro', { nota: Math.max(1, Math.round(n)), nums: [['Vencido a receber', fmt(vencV), venc.length ? n0(venc.length) + ' parcela(s)' : 'nada vencido'], ['Recebido na semana', fmt(recSem), ''], ['Saldo próximos 30 dias', fmt(saldo30), 'a receber − a pagar']],
          ach, ex: { venc, vencV, rec30, recSem, pVenc, pVencV, pag7, pag30, saldo30, fatM, fatA } });
      }
    }

    // ---------- tráfego ----------
    {
      const M = F.perf.filter((x) => x.tipo === 'metrica');
      const s = (a, b) => { const L = M.filter((x) => em(x.data, a, b)); const g = L.reduce((t, x) => t + (+x.gasto || 0), 0), l = L.reduce((t, x) => t + (+x.leads || 0), 0); return { g, l, cpl: div(g, l), n: L.length }; };
      const crmL = (a, b) => at.filter((r) => em(dt(r), a, b) && ['Instagram', 'Google', 'Lead'].includes(r.origem));
      const ach = []; let n = 10;
      if (M.length) {
        const a = s(ini, fim), b = s(...sem(1));
        if (!a.n) add('trafego', { nota: null, nums: [], ach: [], semDados: 'Sem dados de anúncio na semana (importe a planilha em Performance).' });
        else {
          if (a.g > 0 && !a.l) { n -= 4; ach.push({ s: 3, t: `${fmt(a.g)} investidos na semana sem nenhum lead`, a: 'Conferir se o formulário ou o WhatsApp do anúncio está funcionando.' }); }
          if (b.cpl && a.cpl > b.cpl * 1.2) { n -= 2; ach.push({ s: 2, t: `Custo por lead subiu para ${fmt(a.cpl)} (era ${fmt(b.cpl)})`, a: 'Abrir Performance > Gancho, corpo e CTA: trocar o gancho do anúncio que está cansando.' }); }
          if (b.l && a.l < b.l * 0.75) { n -= 2; ach.push({ s: 2, t: `Leads da semana caíram para ${n0(a.l)} (eram ${n0(b.l)})`, a: 'Ver em Performance qual anúncio perdeu força e se a verba foi reduzida.' }); }
          add('trafego', { nota: Math.max(1, Math.round(n)), nums: [['Investido na semana', fmt(a.g), ''], ['Leads', n0(a.l), b.l ? varTx(ch(a.l, b.l)) + ' vs semana anterior' : ''], ['Custo por lead', a.l ? fmt(a.cpl) : '—', b.cpl ? 'era ' + fmt(b.cpl) : '']], ach, ex: { fonte: 'anúncios', a, b } });
        }
      } else {
        const a = crmL(ini, fim).length, bm = media([1, 2, 3, 4].map((k) => crmL(...sem(k)).length));
        if (!a && !bm) add('trafego', { nota: null, nums: [], ach: [], semDados: 'Sem leads de Instagram, Google ou Lead no CRM e sem planilha de anúncios.' });
        else {
          if (bm >= 3 && a < bm * 0.7) { n -= 2.5; ach.push({ s: 2, t: `Chegaram ${n0(a)} leads do digital na semana, contra ${n0(bm)} por semana antes`, a: 'Importar a planilha do Gerenciador em Performance para ver qual anúncio perdeu força.' }); }
          ach.push({ s: 1, t: 'Sem a planilha dos anúncios, não dá para ver custo por lead', a: 'Importar em Performance > Importar dados, uma vez por semana.' });
          add('trafego', { nota: Math.max(1, Math.round(n)), nums: [['Leads do digital', n0(a), bm ? varTx(ch(a, bm)) + ' vs média' : ''], ['Média por semana', n0(bm), 'últimas 4'], ['Custo por lead', '—', 'importe os anúncios']], ach, ex: { fonte: 'crm', a, bm } });
        }
      }
    }

    // ---------- estoque ----------
    {
      const I = F.est.filter((x) => x.tipo === 'item' && !x.arquivado), U = F.est.filter((x) => x.tipo === 'uso');
      const pct = (it) => { if (it._pct != null) return it._pct; const q = +it.qtd || 0, u = U.filter((x) => x.item === it.id).reduce((t, x) => t + (+x.qtd || 0), 0); return q ? Math.max(0, q - u) / q : 0; };
      const L = I.map((it) => ({ nome: it.nome, p: pct(it), min: (+it.minimo || 15) / 100 }));
      const zer = L.filter((x) => x.p <= 0), acab = L.filter((x) => x.p > 0 && x.p <= x.min);
      if (!I.length) add('estoque', { nota: null, nums: [], ach: [], semDados: 'Nenhum material cadastrado no Estoque.' });
      else {
        const ach = []; let n = 10 - acab.length * 1.5 - zer.length * 2.5;
        if (zer.length) ach.push({ s: 3, t: `Acabou: ${zer.map((x) => x.nome).join(', ')}`, a: 'Comprar antes de agendar serviço que usa esse material.' });
        if (acab.length) ach.push({ s: 2, t: `Acabando: ${acab.map((x) => `${x.nome} (${pc(x.p)})`).join(', ')}`, a: 'Fazer o pedido nesta semana, contando o prazo de entrega do fornecedor.' });
        add('estoque', { nota: Math.max(1, Math.round(n)), nums: [['Itens no estoque', n0(L.length), ''], ['Acabando', n0(acab.length), ''], ['Zerados', n0(zer.length), '']], ach, ex: { L, zer, acab } });
      }
    }

    const notas = Object.values(Z.areas).filter((a) => a.nota != null);
    Z.nota = notas.length ? Math.round(media(notas.map((a) => a.nota))) : null;
    Z.gargalos = Object.values(Z.areas).flatMap((a) => a.ach.map((x) => ({ ...x, area: a.k }))).sort((a, b) => b.s - a.s || (Z.areas[a.area].nota || 10) - (Z.areas[b.area].nota || 10));
    return Z;
  }

  // ======================= respostas =======================
  const P = (t) => `<p>${t}</p>`, UL = (L) => (L.length ? `<ul>${L.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''), OL = (L) => (L.length ? `<ol>${L.map((x) => `<li>${x}</li>`).join('')}</ol>` : '');
  const juntar = (L) => (L.length <= 1 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1]);
  function frase(Z) {
    const L = Object.values(Z.areas).filter((a) => a.nota != null).sort((a, b) => b.nota - a.nota);
    if (!L.length) return 'Ainda não há dados suficientes para avaliar a empresa.';
    const bons = L.filter((a) => a.nota >= 8), ruins = L.filter((a) => a.nota < 6);
    if (!ruins.length && bons.length === L.length) return 'A empresa está bem em todas as áreas que dá para medir.';
    const b = bons.length ? `${juntar(bons.map((a) => a.nome.toLowerCase()))} ${bons.length > 1 ? 'vão' : 'vai'} bem` : 'nenhuma área está folgada';
    const r = (ruins.length ? ruins : L.slice(-1)).map((a) => `${a.nome.toLowerCase()} (${a.nota})`); const rr = juntar(r);
    return `${b[0].toUpperCase() + b.slice(1)}, mas a empresa trava em ${rr}.`;
  }
  const geral = (Z) => {
    const ok = Object.values(Z.areas).filter((a) => a.nota != null && a.nota >= 8), gar = Z.gargalos.filter((g) => g.s >= 2).slice(0, 5);
    return { html: P(`<b>Nota ${Z.nota ?? '—'} de 10.</b> ${frase(Z)}`) + (ok.length ? P('Quem está bem:') + UL(ok.map((a) => `<b>${a.nome}</b> (nota ${a.nota}): ${a.nums.slice(0, 2).map(([k, v]) => `${k.toLowerCase()} ${v}`).join(', ')}.`)) : '')
      + (gar.length ? P('Onde trava:') + UL(gar.map((g) => `<b>${nomeArea(g.area)}:</b> ${esc(g.t)}.`)) : '')
      + (Z.gargalos.length ? P('Para subir a nota:') + OL(Z.gargalos.slice(0, 3).map((g) => esc(g.a))) : '')
      + P(gar.length ? `Quer que eu abra o detalhe de ${nomeArea(gar[0].area).toLowerCase()}?` : 'Quer ver alguma área em detalhe?'),
      sug: [gar[0] ? 'Detalhe de ' + nomeArea(gar[0].area).toLowerCase() : 'Como está o comercial?', 'Quem vende mais?', 'O que está vencido a receber?', 'Carros atrasados'] };
  };
  const areaR = (Z, k, extra = '') => {
    const a = Z.areas[k]; if (!a) return { html: P('Não achei essa área.'), sug: [] };
    if (a.nota == null) return { html: P(`<b>${a.nome}: sem dados ainda.</b> ${esc(a.semDados || '')}`) + P('Assim que isso for lançado no sistema, eu passo a acompanhar.'), sug: ['Como está a empresa?'] };
    return { html: P(`<b>${a.nome}: nota ${a.nota} de 10.</b> ${a.ach.length ? 'O que mais pesa: ' + esc(a.ach[0].t).replace(/^[A-ZÀ-Ý](?=[a-zà-ÿ ])/, (c) => c.toLowerCase()) + '.' : 'Nada fora do normal nesta semana.'}`)
      + P('Os números:') + UL(a.nums.map(([k2, v, s]) => `${k2}: <b>${v}</b>${s ? ` <span class="faint">(${s})</span>` : ''}`)) + extra
      + (a.ach.length ? P('O que fazer:') + OL(a.ach.map((x) => esc(x.a))) : ''), sug: SUG[k] || [] };
  };
  const SUG = { comercial: ['Quem vende mais?', 'Por que estamos perdendo?', 'Negócios parados'], operacao: ['Carros atrasados', 'Carros prontos esperando'], financeiro: ['O que está vencido a receber?', 'Contas a pagar da semana'], trafego: ['Como está o custo por lead?'], estoque: ['O que está acabando?'] };
  function responder(q, area) {
    const Z = diagnostico(fonte()), t = norm(q), tem = (re) => re.test(t), C = Z.areas.comercial || {}, O = Z.areas.operacao || {}, Fi = Z.areas.financeiro || {};
    if (tem(/^(oi|ola|bom dia|boa tarde|boa noite|e ai|opa)\b/)) return { html: P('Oi! Eu leio o sistema inteiro: vendas, pátio, contas, anúncios e estoque. Pergunte o que quiser saber da empresa, ou comece por um destes:'), sug: ['Como está a empresa?', 'Onde estão os gargalos?', 'Qual a nota de cada área?'] };
    if (tem(/gargalo|trava|problema|pior|prioridad|urgente/)) return { html: P(Z.gargalos.length ? `Achei <b>${Z.gargalos.length}</b> ponto(s). Do mais grave para o menos:` : 'Nenhum gargalo nesta semana.') + OL(Z.gargalos.slice(0, 6).map((g) => `<b>${nomeArea(g.area)}:</b> ${esc(g.t)}. <span class="faint">${esc(g.a)}</span>`)), sug: ['O que eu faço primeiro?', 'Qual a nota de cada área?'] };
    if (tem(/\bnota|notas\b/)) return { html: P(`<b>Nota geral: ${Z.nota ?? '—'} de 10.</b>`) + UL(Object.values(Z.areas).map((a) => `${a.nome}: <b>${a.nota ?? 'sem dados'}</b>${a.nota != null ? ' · ' + estado(a.nota)[1].toLowerCase() : ''}`)), sug: ['Onde estão os gargalos?'] };
    if (tem(/o que (eu )?faco|por onde comec|o que fazer|acoes|primeiro|subir a nota/)) return { html: P('Na ordem, para esta semana:') + OL(Z.gargalos.slice(0, 5).map((g) => `${esc(g.a)} <span class="faint">(${nomeArea(g.area).toLowerCase()})</span>`)), sug: ['Onde estão os gargalos?'] };
    if (tem(/consultor|vendedor|vendedora|quem vende|ranking|equipe comercial/) && C.ex) return { html: P('Últimos 60 dias, por consultor:') + UL(C.ex.cons.map((c) => `<b>${esc(c.nome)}</b>: ${fmt(c.v)} vendidos, ${c.g} de ${c.n} negócios decididos (${pc(c.conv)})`)) + (C.ex.pior && C.ex.melhor && C.ex.pior !== C.ex.melhor ? P(`A maior diferença é entre ${esc(C.ex.melhor.nome)} e ${esc(C.ex.pior.nome)}.`) : ''), sug: ['Por que estamos perdendo?'] };
    if (tem(/motivo|perd|perdendo|nao fecha/) && C.ex) return { html: P(`Nos últimos 60 dias foram <b>${C.ex.perd}</b> negócios perdidos:`) + UL(C.ex.motivos.slice(0, 6).map(([m, k]) => `${esc(m)}: <b>${k}</b> (${pc(k / C.ex.perd)})`)) + (C.ex.motivos[0] && C.ex.motivos[0][0] === 'Preço' ? P('Preço lidera. Normalmente é o valor que não ficou claro, não o preço em si: antes e depois, garantia e parcelamento ajudam.') : ''), sug: ['Quem vende mais?', 'Negócios parados'] };
    if (tem(/parad|follow|esquecid/) && C.ex) return { html: P(`<b>${C.ex.parados.length}</b> negócios em andamento há mais de 10 dias (${fmt(C.ex.potencial)}):`) + UL(C.ex.parados.sort((a, b) => val(b) - val(a)).slice(0, 8).map((r) => `${esc(nomeCli(r))}${carro(r) ? ' · ' + esc(carro(r)) : ''}: ${fmt(val(r))}, desde ${fdate(dt(r))}, com ${esc(r.consultor || '—')}`)), sug: ['Quem vende mais?'] };
    if (tem(/pronto/) && O.ex) return { html: P(O.ex.prontos.length ? `<b>${O.ex.prontos.length}</b> carro(s) prontos esperando retirada:` : 'Nenhum carro pronto esperando.') + UL(O.ex.prontos.map((r) => `${esc(nomeCli(r))} · ${esc(carro(r))}: pronto desde ${fdate(r.ag.saida)}`)), sug: ['Carros atrasados'] };
    if (tem(/atras|patio|carro|entrega|tecnico|ordem|\bos\b|operac|produc/)) return areaR(Z, 'operacao', O.ex && O.ex.atras.length ? P('Atrasados:') + UL(O.ex.atras.map((r) => `${esc(nomeCli(r))} · ${esc(carro(r))}: entrega era ${fdate(r.ag.saida)} (${difDias(r.ag.saida, hoje())} dia(s)), está em "${esc(r.op.etapa)}"${r.op.tecnico ? ', com ' + esc(r.op.tecnico) : ''}`)) : '');
    if (tem(/receber|vencid|inadimpl|devendo|cobra/) && Fi.ex) return { html: P(Fi.ex.venc.length ? `<b>${fmt(Fi.ex.vencV)}</b> vencidos a receber:` : 'Nada vencido a receber.') + UL(Fi.ex.venc.sort((a, b) => b.valor - a.valor).slice(0, 10).map((x) => `${esc(nomeCli(x.r))}: ${fmt(x.valor)}, venceu ${fdate(x.venc)}`)) + P(`Para os próximos 30 dias estão previstos <b>${fmt(Fi.ex.rec30)}</b> a receber.`), sug: ['Contas a pagar da semana', 'Como está o caixa?'] };
    if (tem(/pagar|conta|boleto|fornecedor|despesa/) && Fi.ex) return { html: (Fi.ex.pVenc.length ? P(`<b>Vencidas: ${fmt(Fi.ex.pVencV)}</b>`) + UL(Fi.ex.pVenc.map((p) => `${esc(p.desc)} · ${esc(p.forn || '')}: ${fmt(p.valor)}, venceu ${fdate(p.venc)}`)) : P('Nenhuma conta vencida.')) + P(`Próximos 7 dias: <b>${fmt(Fi.ex.pag7.reduce((t, p) => t + (+p.valor || 0), 0))}</b>`) + UL(Fi.ex.pag7.map((p) => `${fdate(p.venc)} · ${esc(p.desc)}: ${fmt(p.valor)}`)), sug: ['O que está vencido a receber?', 'Como está o caixa?'] };
    if (tem(/caixa|financ|saldo|dinheiro|lucro|fluxo/)) return areaR(Z, 'financeiro');
    if (tem(/trafego|anuncio|lead|cpl|custo por lead|marketing|instagram|meta|google|digital/)) return areaR(Z, 'trafego');
    if (tem(/estoque|material|produto|pelicula|ppf|acaband|comprar/)) return areaR(Z, 'estoque');
    if (tem(/fatur|vend|ticket|convers|comercial|fech|orcament/)) return areaR(Z, 'comercial', C.ex ? P(`Na semana: <b>${C.ex.ganhos}</b> venda(s), ticket médio de <b>${fmt(C.ex.ticket)}</b> e <b>${C.ex.novos}</b> atendimento(s) novo(s).`) : '');
    if (tem(/semana|relatorio|resumo|como (esta|ta)|geral|empresa|tudo|visao/)) return area === 'geral' ? geral(Z) : areaR(Z, area);
    if (/^detalhe de /.test(t)) { const k = AREAS.find((a) => norm(a[1]) === t.slice(11).trim()); if (k) return areaR(Z, k[0]); }
    if (area !== 'geral' && tem(/como|esta|numero|resumo/)) return areaR(Z, area);
    return { html: P('Essa eu ainda não sei responder sozinho. Por enquanto eu leio os números do sistema; quando a IA de conversa for ligada, dá para perguntar qualquer coisa.') + P('Posso falar sobre:') + UL(['como está a empresa e a nota de cada área', 'gargalos e o que fazer primeiro', 'vendas, conversão, consultores, motivos de perda e negócios parados', 'carros no pátio, atrasados e prontos', 'vencidos a receber, contas a pagar e caixa', 'anúncios e custo por lead', 'material acabando']), sug: ['Como está a empresa?', 'Onde estão os gargalos?'] };
  }

  // ======================= relatório da semana =======================
  function relatorio(F, fim) {
    const Z = diagnostico(F, fim);
    return { tipo: 'semana', de: Z.ini, ate: Z.fim, nota: Z.nota, notas: Object.fromEntries(Object.values(Z.areas).map((a) => [a.k, a.nota])),
      frase: frase(Z), gargalos: Z.gargalos.slice(0, 6).map((g) => ({ area: g.area, s: g.s, t: g.t, a: g.a })), nums: Object.fromEntries(Object.values(Z.areas).map((a) => [a.k, a.nums])) };
  }
  // Ao abrir a aba numa semana nova, guarda o relatório da semana anterior (segunda a domingo). Só com dados de verdade.
  function guardarSemana() {
    if (S.asDemo || !pode() || !(DB || []).length || typeof dhxSalvar !== 'function') return;
    const seg = segunda(hoje()), id = 'sem-' + dia(seg, -7);
    if (DHX.assistente[id]) return;
    dhxSalvar('assistente', id, { ...relatorio(fonte(), dia(seg, -1)), criadoEm: new Date().toISOString(), auto: true });
  }
  function semanas() {
    if (S.asDemo) { const F = demo(), seg = segunda(F.hoje); return [0, 1, 2, 3, 4, 5, 6, 7].map((k) => relatorio(F, dia(seg, -1 - 7 * k))); }
    return Object.values(DHX.assistente).filter((x) => x && x.tipo === 'semana').sort((a, b) => (b.de > a.de ? 1 : -1));
  }
  const textoSemana = (r) => `RELATÓRIO DA SEMANA · ${fdate(r.de)} a ${fdate(r.ate)}\nNota geral: ${r.nota ?? '—'} de 10\n${r.frase}\n\nNotas por área:\n${AREAS.slice(1).map((a) => `- ${a[1]}: ${r.notas[a[0]] ?? 'sem dados'}`).join('\n')}\n\nGargalos:\n${r.gargalos.map((g, i) => `${i + 1}. ${nomeArea(g.area)}: ${g.t}.\n   O que fazer: ${g.a}`).join('\n') || '- Nenhum.'}`;

  // ======================= partes da tela =======================
  const faixa = () => (S.asDemo ? `<div class="as-demo"><span><b>Você está vendo dados de exemplo.</b> São inventados, só para mostrar como a tela fica. Nada foi salvo.</span>${(DB || []).length ? '<button class="btn sm" data-a="asDemo" data-k="0">Voltar aos meus dados</button>' : ''}</div>` : '');
  const dir = () => (pode() ? `<button class="btn sm ghost" data-a="asDemo" data-k="${S.asDemo ? 0 : 1}">${S.asDemo ? 'Sair do exemplo' : 'Ver com dados de exemplo'}</button>` : '');
  ACT.asDemo = (x) => { S.asDemo = x.dataset.k === '1'; S.asEscolha = true; S.asMsgs = {}; render(); };
  const gauge = (n, sub) => { const p = n == null ? 0 : n / 10, R = 70, C = 2 * Math.PI * R, k = estado(n)[0], cor = k === 'neu' ? 'var(--faint)' : `var(--${k})`;
    return `<div class="as-gauge"><svg viewBox="0 0 170 170" role="img" aria-label="Nota ${n ?? 'sem dados'} de 10"><circle cx="85" cy="85" r="${R}" fill="none" stroke="var(--surface-3)" stroke-width="14"/><circle cx="85" cy="85" r="${R}" fill="none" stroke="${cor}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}"/></svg><div><b>${n ?? '—'}</b><span>${sub}</span></div></div>`; };
  const barrasNotas = (notas) => `<div class="as-barras">${AREAS.slice(1).map(([k, nm]) => { const n = notas[k], e = estado(n); return `<div><span>${nm}</span><span class="br"><b style="width:${n == null ? 0 : n * 10}%;background:${e[0] === 'neu' ? 'var(--faint)' : 'var(--' + e[0] + ')'}"></b></span><span class="vl">${n ?? '—'}</span></div>`; }).join('')}</div>`;

  // ======================= CONVERSA =======================
  const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  function msgs(area) {
    S.asMsgs = S.asMsgs || {};
    if (!S.asMsgs[area]) { const Z = diagnostico(fonte()), r = area === 'geral' ? geral(Z) : areaR(Z, area); S.asMsgs[area] = [{ de: 'ia', ...r, hora: hora() }]; }
    return S.asMsgs[area];
  }
  VIEWS.asConversa = () => {
    auto(); guardarSemana();
    const F = fonte(), Z = diagnostico(F), area = S.asArea || 'geral', a = AREAS.find((x) => x[0] === area), M = msgs(area), ult = semanas()[0];
    const linha = (k) => { if (k === 'geral') return `Nota ${Z.nota ?? '—'} de 10. ${frase(Z)}`; const x = Z.areas[k]; return x && x.nota != null ? `Nota ${x.nota}. ${x.ach[0] ? x.ach[0].t : 'Sem problema na semana'}` : 'Sem dados ainda'; };
    return head('Assistente da empresa', 'Pergunte como está a empresa. Ele lê o sistema inteiro e aponta onde trava: comercial, operação, financeiro, tráfego e estoque.', dir()) + faixa()
      + (ult ? `<div class="it-aviso" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><span><b>Relatório da semana ${fdate(ult.de)} a ${fdate(ult.ate)}:</b> nota ${ult.nota ?? '—'} de 10. ${esc(ult.frase)}</span><button class="btn sm" data-a="asIr" data-v="asSemana">Abrir relatório</button></div>` : '')
      + `<div class="as-wrap dhx">
      <div class="as-lado"><h4>Assistente e áreas</h4><p class="sub">Converse com o geral ou com uma área</p><span class="rot">Conversas</span>
        ${AREAS.map(([k, nm, sub]) => `<button class="as-conv" data-a="asArea" data-k="${k}" aria-current="${k === area}" title="${esc(nm)}">${av(k, k === 'geral' ? Z.nota : (Z.areas[k] || {}).nota)}<span><b>${nm}<small>${sub}</small></b><span class="l">${esc(linha(k))}</span></span></button>`).join('')}</div>
      <div class="as-chat">
        <div class="as-cab">${av(area)}<div><b>${a[1]}</b><span>${area === 'geral' ? 'Assistente principal · lê o sistema inteiro' : a[2]}</span></div></div>
        <div class="as-msgs" id="as-msgs">${M.map((m, i) => (m.de === 'eu' ? `<div class="as-m eu">${esc(m.t)}</div>` : `<div class="as-m ia"><div class="txt">${m.html}</div><div class="quem">${a[1]} · ${m.hora}</div>${i === M.length - 1 && m.sug && m.sug.length ? `<div class="as-sug">${m.sug.map((s) => `<button data-a="asPerg" data-k="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}</div>`)).join('')}</div>
        <div class="as-env"><form onsubmit="return false"><textarea id="as-q" rows="1" placeholder="Escreva para ${a[1] === 'Assistente' ? 'o assistente' : a[1]}..." aria-label="Pergunta"></textarea><button type="button" class="ir" data-a="asEnviar" aria-label="Enviar">${ico('arrow')}</button></form>
          <div class="dica">Enter envia, Shift + Enter quebra a linha. As respostas saem dos números do sistema${F.demo ? ' (aqui, do exemplo)' : ''}.</div></div>
      </div></div>`;
  };
  ACT.asIr = (x) => go('assistente', x.dataset.v);
  ACT.asArea = (x) => { S.asArea = x.dataset.k; render(); rolar(); };
  const perguntar = (t) => { t = String(t || '').trim(); if (!t) return; const area = S.asArea || 'geral', M = msgs(area); M.push({ de: 'eu', t }); M.push({ de: 'ia', ...responder(t, area), hora: hora() }); render(); rolar(true); };
  ACT.asPerg = (x) => perguntar(x.dataset.k);
  ACT.asEnviar = () => perguntar(($('#as-q') || {}).value);
  const rolar = (foco) => setTimeout(() => { const m = document.getElementById('as-msgs'); if (m) m.scrollTop = m.scrollHeight; if (foco) { const q = document.getElementById('as-q'); if (q) q.focus(); } }, 0);
  document.addEventListener('keydown', (e) => { if (e.target && e.target.id === 'as-q' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); perguntar(e.target.value); } });

  // ======================= RELATÓRIO DA SEMANA =======================
  VIEWS.asSemana = () => {
    auto(); guardarSemana();
    const L = semanas(), cab = head('Relatório da semana', 'Toda semana o assistente fecha a semana anterior (segunda a domingo): nota de cada área, gargalos e o que fazer. Um relatório fica guardado por semana, para comparar.', dir());
    const agora = relatorio(fonte());
    if (!L.length) return cab + faixa() + `<section class="card dhx"><div class="empty" style="padding:26px">O primeiro relatório sai na próxima segunda-feira, quando alguém abrir esta aba. Enquanto isso, a leitura dos últimos 7 dias:</div></section>` + relCard(agora, null, 'Últimos 7 dias (prévia)');
    const ult = L[0], ant = L[1];
    return cab + faixa() + relCard(ult, ant, `Semana de ${fdate(ult.de)} a ${fdate(ult.ate)}`) + `
    ${L.length >= 2 ? `<section class="card dhx"><div class="card-h"><div><h3>Nota semana a semana</h3>${S.asDemo ? '<span class="faint" style="font-size:12.5px">Exemplo</span>' : ''}</div></div>
      <div class="gx-scroll">${G.linhas({ rotulos: [...L].reverse().map((r) => ddmm(r.de)), series: [{ nome: 'Nota geral', cor: 'var(--acc)', valores: [...L].reverse().map((r) => r.nota) }], alto: 220, fmtEixo: (v) => n0(v), fmtV: (v) => n0(v) + ' de 10', rotuloA: (r) => 'Semana de ' + r })}</div></section>` : ''}
    <section class="card dhx"><div class="card-h"><div><h3>Semanas anteriores</h3></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Semana</th><th class="n">Nota</th>${AREAS.slice(1).map((a) => `<th class="n">${a[1]}</th>`).join('')}<th>Principal gargalo</th></tr></thead><tbody>
        ${L.map((r) => `<tr><td style="white-space:nowrap">${fdate(r.de)} a ${fdate(r.ate)}</td><td class="n"><b>${r.nota ?? '—'}</b></td>${AREAS.slice(1).map((a) => `<td class="n">${r.notas[a[0]] ?? '—'}</td>`).join('')}<td style="min-width:220px">${r.gargalos[0] ? esc(nomeArea(r.gargalos[0].area) + ': ' + r.gargalos[0].t) : '—'}</td></tr>`).join('')}
      </tbody></table></div></section>`;
  };
  function relCard(r, ant, titulo) {
    const d = ant && ant.nota != null && r.nota != null ? r.nota - ant.nota : null;
    return `<section class="card dhx"><div class="card-h" style="flex-wrap:wrap;gap:10px"><div><h3>${titulo}</h3><span class="faint" style="font-size:12.5px">${d == null ? '' : d === 0 ? 'Mesma nota da semana anterior' : `${d > 0 ? '↑ subiu' : '↓ caiu'} ${Math.abs(d)} ponto(s) contra a semana anterior`}</span></div>
      <button class="btn sm ghost" data-a="asCopiar" data-k="${esc(r.de)}">${ico('doc')}Copiar para WhatsApp</button></div>
      <div class="as-hero">${gauge(r.nota, 'nota geral')}<div><p class="pf-veredito" style="font-size:15px;line-height:1.55;margin:0 0 14px">${esc(r.frase)}</p>${barrasNotas(r.notas)}</div></div>
      ${r.gargalos.length ? `<h4 style="margin:18px 0 8px;font-size:14.5px">Gargalos e o que fazer</h4><ul class="as-ach">${r.gargalos.map((g) => `<li class="s${g.s}"><div><b>${nomeArea(g.area)}:</b> ${esc(g.t)}.<span>${esc(g.a)}</span></div></li>`).join('')}</ul>` : '<div class="empty" style="margin-top:14px">Nenhum gargalo nesta semana.</div>'}
    </section>`;
  }
  ACT.asCopiar = (x) => {
    const L = semanas(), r = L.find((s) => s.de === x.dataset.k) || relatorio(fonte());
    dialogo(`<div class="dlg-h"><h3>Relatório em texto</h3><span class="faint" style="font-size:12.5px">Para mandar no WhatsApp ou no e-mail.</span></div><textarea id="as-rel" class="as-pre" readonly>${esc(textoSemana(r))}</textarea><div class="dlg-acts"><button class="btn ghost" data-a="dlgFechar">Fechar</button><button class="btn pri" data-a="asCopiarOk">Copiar</button></div>`);
  };
  ACT.asCopiarOk = () => { const t = document.getElementById('as-rel'); if (!t) return; t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } toast('Copiado.'); };

  // ======================= GARGALOS POR ÁREA =======================
  VIEWS.asGargalos = () => {
    auto();
    const Z = diagnostico(fonte());
    return head('Gargalos por área', `Últimos 7 dias fechados (${fdate(Z.ini)} a ${fdate(Z.fim)}), comparados com as 4 semanas antes. O dia de hoje não entra.`, dir()) + faixa() + `
    <section class="card dhx"><div class="as-hero">${gauge(Z.nota, 'nota geral')}<div><p style="font-size:15px;line-height:1.55;margin:0 0 14px">${esc(frase(Z))}</p>${barrasNotas(Object.fromEntries(Object.values(Z.areas).map((a) => [a.k, a.nota])))}</div></div></section>
    <div class="as-areas dhx">${AREAS.slice(1).map(([k]) => { const a = Z.areas[k], e = estado(a.nota); return `<article class="as-area"><div class="top">${av(k)}<div><b>${a.nome}</b><span>${chip(e[0], e[1])}</span></div><span class="as-nota">${a.nota ?? '—'}<small> /10</small></span></div>
      ${a.nota == null ? `<div class="empty">${esc(a.semDados || 'Sem dados.')}</div>` : `<div class="as-nums">${a.nums.map(([kk, v, s]) => `<div title="${esc(s || '')}"><span class="k">${kk}</span><span class="v">${v}</span></div>`).join('')}</div>
      ${a.ach.length ? `<ul class="as-ach">${a.ach.map((x) => `<li class="s${x.s}"><div>${esc(x.t)}.<span>${esc(x.a)}</span></div></li>`).join('')}</ul>` : '<span class="faint" style="font-size:13px">Nada fora do normal.</span>'}
      <button class="btn sm ghost" style="align-self:flex-start" data-a="asPergArea" data-k="${k}">Perguntar sobre ${a.nome.toLowerCase()}</button>`}</article>`; }).join('')}</div>`;
  };
  ACT.asPergArea = (x) => { S.asArea = x.dataset.k; go('assistente', 'asConversa'); rolar(); };

  // ======================= COMO FUNCIONA =======================
  VIEWS.asComo = () => {
    auto();
    return head('Como funciona', 'O que o assistente lê, como calcula a nota e o que falta para ele conversar livremente.', '') + `
    <section class="card dhx"><div class="card-h"><div><h3>O que ele lê</h3></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Área</th><th>De onde vem</th><th>O que derruba a nota</th></tr></thead><tbody>
        <tr><td><b>Comercial</b></td><td>Atendimentos (status, etapa, origem, consultor, motivo de perda)</td><td>Menos atendimentos que a média, conversão caindo, vendas abaixo da média, negócios parados há mais de 10 dias, consultor muito abaixo do melhor</td></tr>
        <tr><td><b>Operação</b></td><td>Pátio e ordens de serviço (etapa, técnico, datas de entrada e entrega)</td><td>Carro que passou da entrega, carro pronto sem retirar, fila acumulada numa etapa, técnico sobrecarregado</td></tr>
        <tr><td><b>Financeiro</b></td><td>Contas a receber (parcelas das vendas) e contas a pagar</td><td>Parcela vencida sem receber, conta vencida, saldo negativo nos próximos 30 dias, faturamento do mês abaixo do mês passado</td></tr>
        <tr><td><b>Tráfego</b></td><td>Planilha dos anúncios (aba Performance) ou, sem ela, leads de Instagram, Google e Lead no CRM</td><td>Custo por lead subindo, leads caindo, verba sem lead</td></tr>
        <tr><td><b>Estoque</b></td><td>Materiais e usos lançados no Estoque</td><td>Material acabando (abaixo do aviso) ou zerado</td></tr>
      </tbody></table></div>
      <p style="font-size:13.5px;margin:12px 0 0;line-height:1.55">Cada área começa com 10 e perde pontos pelo que está fora do normal. A régua é a própria empresa: a semana é comparada com as 4 semanas anteriores. A nota geral é a média das áreas que têm dados.</p></section>
    <section class="card dhx"><div class="card-h"><div><h3>Toda semana, sozinho</h3></div></div>
      <ul class="it-lista">
        <li><span class="ic">${ico('calendar')}</span><span><b>Segunda-feira</b>Na primeira vez que a aba é aberta na semana, ele fecha a semana anterior e guarda o relatório. Não apaga nada e não mexe em nenhum lançamento.</span></li>
        <li><span class="ic">${ico('clipboard')}</span><span><b>Comparação</b>Cada relatório fica guardado, com a nota de cada área, para ver se a empresa está melhorando.</span></li>
        <li><span class="ic">${ico('doc')}</span><span><b>WhatsApp</b>O botão "Copiar para WhatsApp" monta o texto pronto. Envio automático por WhatsApp ou e-mail é o próximo passo.</span></li>
      </ul></section>
    <section class="card dhx"><div class="card-h"><div><h3>Para conversar livremente (IA)</h3><span class="faint" style="font-size:12.5px">Hoje ele responde as perguntas mais comuns a partir dos números. Para perguntar qualquer coisa, é preciso ligar um modelo de IA.</span></div></div>
      <div class="as-op">
        <div><b>Como está hoje</b><b class="p">R$ 0/mês</b><span class="m">Respostas prontas a partir dos números do sistema. Não entende pergunta fora da lista.</span></div>
        <div><b>IA econômica (Claude Haiku)</b><b class="p">R$ 3 a 5/mês</b><span class="m">Conversa livre sobre os números. Bom para perguntas do dia a dia. Estimativa para ~10 perguntas por dia.</span></div>
        <div><b>IA intermediária (Claude Sonnet)</b><b class="p">R$ 50 a 70/mês</b><span class="m">Análises mais cuidadosas e planos de ação. Mesma estimativa de uso.</span></div>
        <div><b>IA mais forte (Claude Opus)</b><b class="p">R$ 100 a 140/mês</b><span class="m">Raciocínio mais profundo para decisões grandes. Mesma estimativa de uso.</span></div>
      </div>
      <span class="faint" style="font-size:12px;display:block;margin-top:10px">Valores aproximados, com o dólar a R$ 5,60 e cerca de 300 perguntas e 4 relatórios por mês. Pagos direto à Anthropic, conforme o uso. Nada é ligado sem a sua escolha.</span></section>`;
  };

  try { render(); } catch (e) {}
})();
