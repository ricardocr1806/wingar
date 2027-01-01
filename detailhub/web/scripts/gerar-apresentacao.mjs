// Gera src/generated/apresentacao.ts com a versão de apresentação de cada empresa (arquivos em private/<slug>.html).
// Esses arquivos têm dados de clientes: ficam fora do Git (.gitignore) e só são servidos com login.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('../', import.meta.url).pathname;
const dir = raiz + 'private/';
const paginas = {};

// Liga a versão de apresentação ao acesso real: quando a página recebe window.DH_ACESSO (pessoa logada),
// mostra só as áreas liberadas para o cargo dela, troca o "Acessando como" pelo nome real e põe o atalho de Configurações.
const TROCAS = [
  ['input[type=text],input[type=date],input[type=email],input[type=tel],input:not([type]),select,textarea{', 'input[type=text],input[type=password],input[type=date],input[type=email],input[type=tel],input:not([type]),select,textarea{'],
  // Contas a pagar recorrentes
  ["<div class=\"field\"><label for=\"np-x\">Valor (R$)</label><input id=\"np-x\" class=\"num\" inputmode=\"decimal\" placeholder=\"0,00\"></div>", "<div class=\"field\"><label for=\"np-x\">Valor (R$)</label><input id=\"np-x\" class=\"num\" inputmode=\"decimal\" placeholder=\"0,00\"></div>\n      <div class=\"field\"><label for=\"np-r\">Recorrência</label>${window.dhOpcRecorrencia ? window.dhOpcRecorrencia('np-r') : ''}</div>"],
  ["<td class=\"mono\">${fdate(p.venc)}</td><td>${esc(p.desc)}</td>", "<td class=\"mono\">${fdate(p.venc)}</td><td>${esc(p.desc)}${p.serieId ? ` <span class=\"tag\" title=\"Conta recorrente: mês ${p.parte} de ${p.total}\">Mensal ${p.parte}/${p.total}</span>` : ''}</td>"],
  // Datas (dez/2026): data de lançamento escolhida no topo, data da venda editável, data de pagamento certa
  ["    <span class=\"datechip\">${ico('calendar')} ${new Date(HOJE+'T12:00:00Z').toLocaleDateString('pt-BR',{weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'UTC'})}</span>", "    <button type=\"button\" class=\"datechip ${window.DH_HOJE_REAL && HOJE!==window.DH_HOJE_REAL?'outra':''}\" data-a=\"dataLancamento\" title=\"Clique para lançar com outra data\">${ico('calendar')} ${window.DH_HOJE_REAL && HOJE!==window.DH_HOJE_REAL?'Lançando em ':''}${new Date(HOJE+'T12:00:00Z').toLocaleDateString('pt-BR',{weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'UTC'})}</button>"],
  ["    <button class=\"bell\" data-a=\"sino\" aria-label=\"Avisos\">${ico('bell')}<i></i></button>", "    ${window.dhBotaoTema ? dhBotaoTema() : ''}\n    <button class=\"bell\" data-a=\"sino\" aria-label=\"Avisos\">${ico('bell')}<i></i></button>"],
  ["  return `<div class=\"topbar\">", "  return `${window.DH_HOJE_REAL && HOJE!==window.DH_HOJE_REAL ? `<div class=\"data-outra\">${ico('calendar')}<span>Você está lançando com a data <b>${fdate(HOJE)}</b>. Vendas, pagamentos e contas lançados agora nesta aba usam essa data.</span><button type=\"button\" class=\"btn sm\" data-a=\"dataHoje\">Voltar para hoje</button></div>` : ''}<div class=\"topbar\">"],
  ["<input id=\"dl-dt\" type=\"date\" value=\"${HOJE}\">", "<input id=\"dl-dt\" type=\"date\" value=\"${t.venc && t.venc < HOJE ? t.venc : HOJE}\" max=\"${window.DH_HOJE_REAL || HOJE}\">"],
  ["por:DEPTS[S.dept].user}); fecharDlg(); render();", "por:(window.DH_ACESSO||{}).nome||DEPTS[S.dept].user}); fecharDlg(); render();"],
  ["<button class=\"btn sm ghost\" data-a=\"pagEstornar\" data-id=\"${r.id}\" data-i=\"${i}\">Estornar</button>", "<button class=\"btn sm ghost\" data-a=\"pagData\" data-id=\"${r.id}\" data-i=\"${i}\">Alterar data</button><button class=\"btn sm ghost\" data-a=\"pagEstornar\" data-id=\"${r.id}\" data-i=\"${i}\">Estornar</button>", true],
  ["<div class=\"field\"><label for=\"i-ori\">Origem do cliente</label>", "<div class=\"field\"><label for=\"i-dv\">Data da venda</label><input id=\"i-dv\" type=\"date\" data-b=\"data\" data-rr=\"1\" value=\"${r.data}\" max=\"${window.DH_HOJE_REAL || HOJE}\" ${r.hist?'disabled':''}><span class=\"faint\" style=\"font-size:12px\">Para lançar uma venda de outro dia, troque a data aqui.</span></div>\n        <div class=\"field\"><label for=\"i-ori\">Origem do cliente</label>"],
  [".datechip{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:0 12px;min-height:40px;white-space:nowrap}", ".datechip{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:0 12px;min-height:40px;white-space:nowrap}\nbutton.datechip{cursor:pointer;font:inherit;font-size:13px}\nbutton.datechip:hover{border-color:var(--acc);color:var(--fg)}\n.datechip.outra{border-color:var(--warn);color:var(--warn);font-weight:600;background:color-mix(in srgb,var(--warn) 10%,var(--surface))}\n.data-outra{position:sticky;top:0;z-index:9;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border-radius:12px;background:color-mix(in srgb,var(--warn) 14%,var(--surface));border:1px solid color-mix(in srgb,var(--warn) 45%,var(--line));color:var(--fg);font-size:13.5px}\n.data-outra svg.i{color:var(--warn)}\n.data-outra span{flex:1 1 260px}"],
  // Card do pátio: botões Avançar / Voltar em destaque, imprimir ao lado do Abrir OS
  ["    <button class=\"btn sm open-os\" data-a=\"open\" data-d=\"operacional\" data-v=\"os\" data-id=\"${r.id}\">${ico('clipboard')}Abrir OS ${r.os}</button>\n    <div class=\"acts\"><span style=\"display:flex;gap:4px\">${i>0?`<button class=\"btn sm back\" data-a=\"voltar\" data-id=\"${r.id}\" title=\"Voltar para ${PATIO[i-1][1]}\" aria-label=\"Voltar para ${PATIO[i-1][1]}\">${ico('back')}</button>`:''}<button class=\"btn sm ghost\" data-a=\"imprimir\" data-id=\"${r.id}\" data-t=\"os\" title=\"Imprimir OS ${r.os}\" aria-label=\"Imprimir OS ${r.os}\">${ico('print')}</button></span>\n      ${i<PATIO.length-1?`<button class=\"btn sm\" data-a=\"avancar\" data-id=\"${r.id}\" title=\"Mover para ${PATIO[i+1][1]}\">${PATIO[i+1][1]} ${ico('arrow')}</button>`:''}</div>", "    <div class=\"oc-os\"><button class=\"btn sm open-os\" data-a=\"open\" data-d=\"operacional\" data-v=\"os\" data-id=\"${r.id}\">${ico('clipboard')}Abrir OS ${r.os}</button><button class=\"btn sm oc-print\" data-a=\"imprimir\" data-id=\"${r.id}\" data-t=\"os\" title=\"Imprimir OS ${r.os}\" aria-label=\"Imprimir OS ${r.os}\">${ico('print')}</button></div>\n    <div class=\"mover ${i>0?'':'so-frente'} ${i<PATIO.length-1?'':'so-tras'}\">\n      ${i>0?`<button class=\"mv mv-tras\" data-a=\"voltar\" data-id=\"${r.id}\" title=\"Voltar para ${PATIO[i-1][1]}\" aria-label=\"Voltar para ${PATIO[i-1][1]}\">${ico('back')}<span class=\"mv-tx\">Voltar</span></button>`:''}\n      ${i<PATIO.length-1?`<button class=\"mv mv-frente\" data-a=\"avancar\" data-id=\"${r.id}\" title=\"Avançar para ${PATIO[i+1][1]}\" aria-label=\"Avançar para ${PATIO[i+1][1]}\"><span><small>Avançar para</small><b>${PATIO[i+1][1]}</b></span><i>${ico('arrow')}</i></button>`:''}</div>"],
  [".ocard .chip{white-space:normal}", ".ocard .chip{white-space:normal}\n.ocard .oc-os{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}\n.ocard .oc-print{padding:5px 10px;color:var(--muted)}\n.ocard .mover{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;border-top:1px solid var(--line);padding-top:10px}\n.ocard .mover.so-frente,.ocard .mover.so-tras{grid-template-columns:minmax(0,1fr)}\n.ocard .mv{display:flex;align-items:center;gap:8px;min-width:0;min-height:46px;padding:6px 10px;border-radius:11px;cursor:pointer;text-align:left;font:inherit;transition:transform .12s,filter .15s,border-color .15s,background .15s}\n.ocard .mv span{display:flex;flex-direction:column;min-width:0;line-height:1.15}\n.ocard .mv small{font-size:10.5px;font-weight:500;opacity:.8;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ocard .mv-tras{order:2;justify-content:center;min-height:34px;padding:4px 12px}\n.ocard .mv-tras .mv-tx{font-size:12.5px;font-weight:600;flex-direction:row}\n.ocard .mv b{font-size:12.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.ocard .mv svg.i{width:16px;height:16px;flex:none}\n.ocard .mv:active{transform:translateY(1px)}\n.ocard .mv-tras{background:var(--surface);border:1px solid var(--line-2);color:var(--muted)}\n.ocard .mv-tras:hover{color:var(--fg);border-color:color-mix(in srgb,var(--fg) 30%,var(--line-2))}\n.ocard .mv-frente{justify-content:space-between;border:0;color:var(--on-acc);background:linear-gradient(180deg,color-mix(in srgb,var(--acc) 88%,#fff),var(--acc));box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 6px 14px color-mix(in srgb,var(--acc) 28%,transparent)}\n.ocard .mv-frente:hover{filter:brightness(1.07)}\n.ocard .mv-frente i{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.2);flex:none}\n.ocard .mv-frente small{opacity:.85}"],
  ["const QUEM = {corte:['Lucas Pereira','Diego Martins'],", "const QUEM = {aguardando:['Rogério Lima','William Santos'], corte:['Lucas Pereira','Diego Martins'],"],
  // Pátio (dez/2026): coluna Carros agendados, relógio já nas Entradas, checklist sem foto/assinatura não trava o Kanban
  ["const PATIO = [['aguardando','Aguardando entrada'],", "const PATIO = [['agendado','Carros agendados'],['aguardando','Entradas'],"],
  ["const ETAPAS_T = ['corte','lavagem','aplicacao','finalizacao'];", "const ETAPAS_T = ['aguardando','corte','lavagem','aplicacao','finalizacao'];"],
  ["const TEMPO_IDEAL = {corte:1.5, lavagem:1.5, aplicacao:6, finalizacao:1.5};", "const TEMPO_IDEAL = {aguardando:0.5, corte:1.5, lavagem:1.5, aplicacao:6, finalizacao:1.5};"],
  ["ETAPAS_T.forEach((e,ei)=>{ let h = hs[ei] * (.7 + rnd()*.75)", "ETAPAS_T.forEach((e,ei)=>{ let h = (e==='aguardando' ? .4 : hs[ei-1]) * (.7 + rnd()*.75)"],
  ["r.op = {etapa:'aguardando',", "r.op = {etapa:(r.ag && r.ag.entrada && r.ag.entrada > HOJE) ? 'agendado' : 'aguardando',"],
  ["if (a.dataset.k==='chkIn' && r.op.etapa==='aguardando') r.op.etapa = PATIO[1][0];", "if (a.dataset.k==='chkIn' && ['agendado','aguardando'].includes(r.op.etapa)) r.op.etapa = 'corte';"],
  ["  if (etapa!=='aguardando' && !r.op.chkIn.concluido) return toast(`Faça o checklist de entrada da OS ${r.os} antes de mover o veículo.`,'bad');\n  if (etapa==='entregue' && !r.op.chkOut.concluido) return toast(`Entrega bloqueada: falta o checklist de saída da OS ${r.os}.`,'bad');\n", "  const avisoChk = (etapa!=='agendado' && etapa!=='aguardando' && !r.op.chkIn.concluido) ? ' Checklist de entrada ainda pendente (fotos e assinatura podem ser anexadas depois).' : (etapa==='entregue' && !r.op.chkOut.concluido) ? ' Checklist de saída ainda pendente.' : '';\n"],
  ["toast((i<de ? `OS ${r.os} voltou para ${PATIO[i][1]}.` : `OS ${r.os} agora está em ${PATIO[i][1]}.`) + nota, i<de?'warn':'');", "toast((i<de ? `OS ${r.os} voltou para ${PATIO[i][1]}.` : `OS ${r.os} agora está em ${PATIO[i][1]}.`) + nota + avisoChk, i<de||avisoChk?'warn':'');"],
  ["quem:DEPTS[S.dept].user,", "quem:(window.DH_ACESSO||{}).nome||DEPTS[S.dept].user,"],
  ["x.op.etapa==='aguardando'?'neu'", "['agendado','aguardando'].includes(x.op.etapa)?'neu'"],
  ["r.op.etapa==='aguardando'?'neu'", "['agendado','aguardando'].includes(r.op.etapa)?'neu'"],
  ["${PATIO.slice(0,6).map(([k,n])=>{", "${PATIO.slice(0,7).map(([k,n])=>{"],
  [".kanban{display:grid;grid-template-columns:repeat(6,minmax(250px,1fr));", ".kanban{display:grid;grid-template-columns:repeat(7,minmax(255px,1fr));"],
  ["const STAGE_C = {aguardando:'var(--faint)',", "const STAGE_C = {agendado:'var(--line-2)', aguardando:'var(--faint)',"],
  ["A entrega só é liberada depois do checklist de saída e da liberação do Financeiro.", "Carros agendados são as vendas fechadas cujo carro ainda vai chegar. O relógio de cada etapa mede o tempo da equipe. A entrega só é liberada depois da liberação do Financeiro."],
  // Ajustes pedidos pela equipe (dez/2026): entrada parcelada no cartão, Bobinas (material, motorista PPF, sem tarefa),
  // Home (superfícies, quantidade, material), unidade de cada serviço
  ["(r.linha==='bobina' ? x.linha==='bobina' : x.linha!=='bobina')", "dhLinhaOk(r,x)", true],
  ["if (e>0) t.push({desc:'Entrada', valor:e, forma:r.pag.formaEntrada, venc:r.pag.dataEntrada||r.data, recebido:!!r.pag.entradaPaga, dataRec:r.pag.entradaPaga?(r.pag.dataEntrada||r.data):''});", "if (e>0){ const ne = r.pag.formaEntrada==='Cartão de crédito' ? Math.max(1, +r.pag.parcEntrada||1) : 1, d0 = r.pag.dataEntrada||r.data;\n    if (ne===1) t.push({desc:'Entrada', valor:e, forma:r.pag.formaEntrada, venc:d0, recebido:!!r.pag.entradaPaga, dataRec:r.pag.entradaPaga?d0:''});\n    else { const pe = Math.floor(e/ne*100)/100; for (let i=0;i<ne;i++){ const v = i===ne-1 ? Math.round((e-pe*(ne-1))*100)/100 : pe, vc = addMes(d0,i), ok = !!r.pag.entradaPaga && vc<=HOJE; t.push({desc:`Entrada ${i+1}/${ne}`, valor:v, forma:'Cartão de crédito', venc:vc, recebido:ok, dataRec:ok?vc:''}); } } }"],
  ["t.desc==='Entrada'", "/^Entrada/.test(t.desc)", true],
  ["<div class=\"field\"><label for=\"i-fe\">Forma da entrada</label><select id=\"i-fe\" data-b=\"pag.formaEntrada\" ${dis}>${opt(FORMAS,r.pag.formaEntrada)}</select></div>", "<div class=\"field\"><label for=\"i-fe\">Forma da entrada</label><select id=\"i-fe\" data-b=\"pag.formaEntrada\" data-rr=\"1\" ${dis}>${opt(FORMAS,r.pag.formaEntrada)}</select></div>\n          ${r.pag.formaEntrada==='Cartão de crédito' ? `<div class=\"field\"><label for=\"i-pe\">Parcelas da entrada no cartão</label><select id=\"i-pe\" data-b=\"pag.parcEntrada\" data-t=\"n\" data-rr=\"1\" ${dis}>${Array.from({length:12},(_,i)=>`<option value=\"${i+1}\" ${(+r.pag.parcEntrada||1)===i+1?'selected':''}>${i+1}x de ${fmt((+r.pag.entrada||0)/(i+1))}</option>`).join('')}</select></div>` : ''}"],
  ["<div class=\"field\"><label for=\"i-et\">Tarefa atual</label><select id=\"i-et\" data-b=\"etapa\">${ETAPAS.map((e,i)=>`<option value=\"${e}\" ${r.etapa===e?'selected':''}>${i+1}. ${e}</option>`).join('')}</select></div>", "${r.linha==='bobina' ? '' : `<div class=\"field\"><label for=\"i-et\">Tarefa atual</label><select id=\"i-et\" data-b=\"etapa\">${ETAPAS.map((e,i)=>`<option value=\"${e}\" ${r.etapa===e?'selected':''}>${i+1}. ${e}</option>`).join('')}</select></div>`}"],
  ["const BOB_ENT = ['Retirada na loja','Transportadora','Motoboy','Correios'];", "const BOB_ENT = ['Retirada na loja','Motorista PPF','Transportadora','Motoboy','Correios'];"],
  ["${sel('largura','Largura da bobina',['1,52 m','1,22 m','0,91 m','0,61 m'])}", "${sel('material','Material',['PPF','Vidro'])}"],
  ["${f('metros','Metragem total (m)','text','Ex.: 75')}", "${f('metros','Metragem (m) · só venda por metro avulso','text','Ex.: 15')}"],
  ["const HOME_SUP = ['Vidro comum','Vidro temperado','Vidro laminado','Box / divisória','Fachada','Espelho','Outro'];", "const HOME_SUP = ['Tampo de mesa - madeira','Tampo de mesa - mármore/pedra','Tampo de mesa - vidro','Pia / bancada','Janelas','Eletrodoméstico','Detalhes','Móveis','Outro'];"],
  ["const HOME_OBJ = ['Controle solar','Privacidade','Segurança','Decoração','Proteção UV'];", "const HOME_OBJ = ['PPF Gloss','PPF Matte','PPF Black','Película de vidro','Antivandalismo','Outros'];"],
  ["<span class=\"flabel\">Objetivo da película</span>", "<span class=\"flabel\">Material que será utilizado</span>"],
  ["${f('qtd','Qtd. de vidros / janelas','text','Ex.: 6')}", "${f('qtd','Quantidade','text','Ex.: 6')}"],
  ["const cod = String(Math.max(...CATALOGO.map(c=>+c.cod))+1); CATALOGO.push({cod, desc:n, valor:v, linha:'servico', descricao:$('#ns-d').value.trim()});", "const cod = String(Math.max(0, ...CATALOGO.map(c=>+c.cod).filter(Number.isFinite))+1); CATALOGO.push({cod, desc:n, valor:v, linha:($('#ns-l')||{}).value||'servico', descricao:$('#ns-d').value.trim()});"],
  ["<div class=\"field\"><label for=\"ns-v\">Preço de tabela (R$)</label><input id=\"ns-v\" class=\"num\" inputmode=\"decimal\" placeholder=\"0,00\"></div>", "<div class=\"field\"><label for=\"ns-v\">Preço de tabela (R$)</label><input id=\"ns-v\" class=\"num\" inputmode=\"decimal\" placeholder=\"0,00\"></div>\n      <div class=\"field\"><label for=\"ns-l\">Unidade</label><select id=\"ns-l\">${[['servico','Carros'],['home','Home'],...(CATALOGO.some(c=>c.linha==='bobina')?[['bobina','Bobinas']]:[])].map(([v,n])=>`<option value=\"${v}\" ${S.f.catLin===v?'selected':''}>${n}</option>`).join('')}</select></div>"],
  // Equipe da operação: quem edita o Operacional altera nome, função e pessoas; custo por hora só o administrador
  ["value=\"${(+p.custo||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}\" ${adm?'':'disabled'}>", "value=\"${(+p.custo||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}\" ${adm===true?'':'disabled'}>"],
  ["equipeEditar: () => { const adm = S.perfil==='admin';", "equipeEditar: () => { const adm = S.perfil==='admin' ? true : dhPode('operacional') ? 'op' : false;"],
  ["Só administradores alteram a equipe e o custo por hora.</span>`}", "Só administradores alteram a equipe e o custo por hora.</span>`}${adm==='op'?`<span class=\"faint\" style=\"font-size:12.5px\">${ico('lock')} O custo por hora só o administrador altera.</span>`:''}"],
  ["eqLinha({nome:'', funcao:'Aplicador', custo:CUSTO_PADRAO}, i, true)", "eqLinha({nome:'', funcao:'Aplicador', custo:CUSTO_PADRAO}, i, S.perfil==='admin' ? true : 'op')"],
  ["eqSalvar: () => { if (S.perfil!=='admin') return fecharDlg();", "eqSalvar: () => { if (S.perfil!=='admin' && !dhPode('operacional')) return fecharDlg();"],
  // Período personalizado (de uma data a outra)
  ["['tudo','Todo o período'], ...ms.map(m=>[m, mesNome(m)])];", "['tudo','Todo o período'], ...ms.map(m=>[m, mesNome(m)]), ...(/^r:\\d{4}-\\d{2}-\\d{2}:\\d{4}-\\d{2}-\\d{2}$/.test(S.f.periodo||'') ? [[S.f.periodo, dhNomeRange(S.f.periodo)]] : [])];"],
  // Data real de hoje (horário de Brasília) em todas as empresas
  ["const HOJE = '2026-11-03';", "let HOJE = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo'}).format(new Date()); window.DH_DATA_REAL = true; window.DH_HOJE_REAL = HOJE; try { const dt = sessionStorage.getItem('dh_data_lancamento'); if (/^\\d{4}-\\d{2}-\\d{2}$/.test(dt || '') && dt <= HOJE) HOJE = dt; } catch (e) {}"],
  // Filtro de período: Hoje e Ontem (data real, horário de Brasília)
  ["  return [['12m','Últimos 12 meses'], ...anos", "  return [['hoje','Hoje'], ['ontem','Ontem'], ['12m','Últimos 12 meses'], ...anos"],
  ["function noPeriodo(d, p){\n  if (p==='tudo') return true;", "function noPeriodo(d, p){\n  if (p==='tudo') return true;\n  if (p==='hoje' || p==='ontem') return String(d||'').startsWith(dhDia(p==='hoje' ? 0 : -1));"],
  ["function periodoAnterior(p){\n", "function periodoAnterior(p){\n  if (p==='hoje') return dhDia(-1);\n  if (p==='ontem') return dhDia(-2);\n  if (/^r:\\d{4}-\\d{2}-\\d{2}:\\d{4}-\\d{2}-\\d{2}$/.test(p)){ const [,a,b] = p.split(':'), n = Math.round((Date.parse(b)-Date.parse(a))/864e5); return 'r:'+dhSomaDia(a,-n)+':'+a; }\n"],
  ["const nomePeriodo = p => (periodoOpts().find(o=>o[0]===p)||[,p])[1];", "const nomePeriodo = p => (periodoOpts().find(o=>o[0]===p)||[,/^\\d{4}-\\d{2}-\\d{2}$/.test(p) ? p.split('-').reverse().join('/') : /^r:\\d{4}-\\d{2}-\\d{2}:\\d{4}-\\d{2}-\\d{2}$/.test(p) ? dhNomeRange(p) : p])[1];"],
  ["function mesesDoPeriodo(p){\n", "function mesesDoPeriodo(p){\n  if (p==='hoje' || p==='ontem') return [dhDia(p==='hoje' ? 0 : -1).slice(0,7)];\n  if (/^r:\\d{4}-\\d{2}-\\d{2}:\\d{4}-\\d{2}-\\d{2}$/.test(p)){ const [,a,b] = p.split(':'), fim = dhSomaDia(b,-1).slice(0,7), ms = []; for (let m = a.slice(0,7); m <= fim && ms.length < 240; m = addMes(m+'-01',1).slice(0,7)) ms.push(m); return ms; }\n"],
  // Valores em reais: leitura no formato brasileiro (2.000,50) e campo Valor total na proposta
  ["if (el.dataset.t==='n') v = parseFloat(String(v).replace(',','.')) || 0;", "if (el.dataset.t==='n') v = dhNum(v);"],
  ["c[f] = el.dataset.t==='n' ? (parseFloat(String(el.value).replace(',','.'))||0) : el.value; return; }", "c[f] = el.dataset.t==='n' ? dhNum(el.value) : el.value; return; }"],
  ["${x.cod===s.cod?'selected':''}>${x.cod} · ${esc(x.desc)}</option>", "${x.cod===s.cod?'selected':''}>${x.cod==='000' && x.cod===s.cod && s.dhTotal ? esc(s.desc) : x.cod+' · '+esc(x.desc)}</option>"],
  ["<input id=\"i-desc\" class=\"num\" data-b=\"desconto\" data-t=\"n\" value=\"${r.desconto}\" ${dis}>", "<input id=\"i-desc\" class=\"num\" data-b=\"desconto\" data-t=\"n\" value=\"${r.desconto}\" inputmode=\"decimal\" ${dis}>\n          <label class=\"muted\" for=\"dh-total\" style=\"align-self:center\">Valor total (R$)</label><input id=\"dh-total\" class=\"num\" inputmode=\"decimal\" placeholder=\"Digite o total\" aria-label=\"Definir o valor total da proposta\" ${dis}>"],
  ["let nextOS = 1, nextId = 1;", "const dhLinhaOk = (r, x) => r.linha==='bobina' ? x.linha==='bobina' : r.linha==='home' ? (x.linha==='home' || (x.linha==='servico' && !CATALOGO.some(c=>c.linha==='home' && c.ativo!==false))) : (x.linha!=='bobina' && x.linha!=='home'); const dhConsultorPadrao = () => { const L = typeof CONSULTORES_ATIVOS!=='undefined' && CONSULTORES_ATIVOS.length ? CONSULTORES_ATIVOS : CONSULTORES, eu = String((window.DH_ACESSO||{}).nome||'').trim().split(' ')[0].toLowerCase(); return (eu && L.find(n=>n.toLowerCase().startsWith(eu))) || L[0] || ''; }; const dhPode = m => !!(window.DH_ACESSO && (window.DH_ACESSO.editar || []).includes(m)); const dhSomaDia = (d, n) => new Date(Date.parse(d+'T12:00:00Z') + n*864e5).toISOString().slice(0,10); const dhNomeRange = p => { const [,a,b] = p.split(':'), f = d => d.split('-').reverse().join('/'); return f(a)+' a '+f(dhSomaDia(b,-1)); }; const dhDia = n => new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo'}).format(new Date(Date.now() + n*864e5)); const dhNum = v => { let t = String(v ?? '').trim().replace(/[R$\\s]/g, ''); if (!t) return 0; if (t.includes(',')) t = t.replace(/\\./g, '').replace(',', '.'); else if (/^-?\\d{1,3}(\\.\\d{3})+$/.test(t)) t = t.replace(/\\./g, ''); return parseFloat(t) || 0; }; const dhNovoId = p => p + (Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5)).toUpperCase(); let nextOS = 1, nextId = 1;"],
  ["'A'+String(nextId++).padStart(2,'0')", "dhNovoId('A')", true],
  ["const novoCli = () => ({id:'C'+String(nextCli++).padStart(4,'0'),", "const novoCli = () => ({id:dhNovoId('C'),"],
  // Centros de custo da Wingard (contas a pagar e DRE)
  ["const CATS_PAGAR = ['Materiais','Pessoal','Ocupação','Marketing','Administrativo','Impostos','Financeiro','Outros'];",
   "const CATS_PAGAR = ['Diretoria','Operacional','Marketing','Comercial','CMV','Cartão de Crédito','Escritório Central'];"],
  [`const REGRAS_CAT = [
  ['Impostos',['das','simples','imposto','iss','icms','irpj','csll','pis','cofins','darf','inss','fgts','taxa municipal','iptu']],
  ['Pessoal',['folha','salario','comissao','pro-labore','pro labore','ferias','13','vale transporte','vale refeicao','beneficio','rescisao']],
  ['Ocupação',['aluguel','condominio','energia','luz','enel','agua','sabesp','internet','telefone','limpeza','seguranca','manutencao predial']],
  ['Materiais',['ppf','pelicula','bobina','rolo','material','produto','vonixx','filme','vinil','ferramenta','insumo']],
  ['Marketing',['anuncio','meta ads','facebook','instagram','google ads','marketing','publicidade','agencia','brinde','evento']],
  ['Financeiro',['tarifa','juros','emprestimo','financiamento','iof','maquininha','taxa de cartao','banco']],
  ['Administrativo',['contab','honorario','sistema','software','assinatura','escritorio','advogad','juridico','correios']],
];`,
   `const REGRAS_CAT = [
  ['Cartão de Crédito',['cartao de credito','fatura do cartao','fatura cartao','nubank','itaucard','bradescard','cartao corporativo','anuidade']],
  ['CMV',['ppf','pelicula','bobina','rolo','material','produto','vonixx','filme','vinil','insumo','mercadoria']],
  ['Marketing',['anuncio','meta ads','meta','facebook','instagram','google ads','google','marketing','publicidade','agencia','trafego','brinde','evento']],
  ['Comercial',['comissao','vendedor','vendas','crm','prospeccao','representante']],
  ['Diretoria',['pro-labore','pro labore','prolabore','retirada','socio','diretoria','distribuicao de lucro']],
  ['Operacional',['folha','salario','ferias','13','vale transporte','vale refeicao','beneficio','rescisao','ferramenta','equipamento','manutencao','combustivel','frete','lavagem','aplicador']],
  ['Escritório Central',['aluguel','condominio','energia','luz','enel','agua','sabesp','internet','telefone','limpeza','seguranca','contab','honorario','sistema','software','assinatura','escritorio','advogad','juridico','correios','das','simples','imposto','iss','icms','darf','inss','fgts','iptu','tarifa','juros','emprestimo','financiamento','iof','maquininha','taxa de cartao','banco']],
];`],
  ["  return 'Outros';\n}\nconst assinatura", "  return 'Escritório Central';\n}\nconst assinatura"],
  ["  const mat = cat('Materiais'), lucroB = liq-mat;\n  const desp = CATS_PAGAR.filter(c=>c!=='Materiais').map(c=>[c, cat(c)]);",
   "  const mat = cat('CMV'), lucroB = liq-mat;\n  const desp = [...CATS_PAGAR, ...new Set(dhPG().filter(p=>!CATS_PAGAR.includes(p.cat) && noPeriodo(p.venc, per)).map(p=>p.cat))].filter(c=>c!=='CMV').map(c=>[c, cat(c)]);"],
  // saídas do Caixa da empresa e Custos do dia a dia entram na DRE junto com as contas a pagar
  ["  const cat = c => PAGAR.filter(p=>p.cat===c && noPeriodo(p.venc, per)).reduce((s,p)=>s+p.valor,0);",
   "  const cat = c => dhPG().filter(p=>p.cat===c && noPeriodo(p.venc, per)).reduce((s,p)=>s+p.valor,0);"],
  ["const gastosDe = p => PAGAR.filter(x=>noPeriodo(x.venc, p));",
   "const dhPG = () => (window.dhGastosExtra ? PAGAR.concat(window.dhGastosExtra()) : PAGAR);\nconst gastosDe = p => dhPG().filter(x=>noPeriodo(x.venc, p));"],
  ["${G.length ? `${G.length} conta${G.length===1?'':'s'} a pagar no período` : 'nenhuma conta a pagar lançada'}",
   "${G.length ? `${G.length} lançamento${G.length===1?'':'s'} no período` : 'nenhum gasto lançado'}"],
  ["line('Materiais aplicados (PPF, películas, produtos)', mat, 'ind', true)", "line('CMV · custo da mercadoria vendida (PPF, películas, produtos)', mat, 'ind', true)"],
  ["validaLinha({desc:'', forn:'', cat:'Outros',", "validaLinha({desc:'', forn:'', cat:'Escritório Central',"],
  ['<label for="np-c">Categoria</label>', '<label for="np-c">Centro de custo</label>'],
  ['<h3>Gastos por categoria</h3>', '<h3>Gastos por centro de custo</h3>'],
  ['<th>Categoria</th>', '<th>Centro de custo</th>', true],
  ['<td>${p.pago?`<button class="btn sm ghost" data-a="pagar" data-i="${i}">Desfazer</button>`:`<button class="btn sm" data-a="pagar" data-i="${i}">Marcar como paga</button>`}</td></tr>`',
   '<td style="white-space:nowrap">${p.pago?`<button class="btn sm ghost" data-a="pagar" data-i="${i}">Desfazer</button>`:`<button class="btn sm" data-a="pagar" data-i="${i}">Marcar como paga</button>`} <button class="btn sm ghost" data-a="pgEditar" data-i="${i}" aria-label="Editar conta">${ico(\'edit\')}Editar</button></td></tr>`'],
  ['<span class="av solid" title="${d.user}">${ini(d.user)}</span>',
   '<span class="av solid" title="${esc((window.DH_ACESSO || window.DH_VITRINE || {}).nome || d.user)}">${ini((window.DH_ACESSO || window.DH_VITRINE || {}).nome || d.user)}</span>'],
  // aviso interno do protótipo: não aparece para o cliente
  ['<div class="demo"><b>Protótipo</b>Histórico real importado do CRM (1.031 negócios). O que for alterado aqui não é salvo.</div>', ''],
  ['/* ---------- registros ---------- */',
   `if (window.DH_ACESSO) { for (const k of Object.keys(DEPTS)) if (!window.DH_ACESSO.modulos.includes(k)) delete DEPTS[k]; }
/* ---------- registros ---------- */`],
  ['function go(dept, view, sel){',
   `function go(dept, view, sel){
  if (dept && !DEPTS[dept]) { toast('Seu acesso não inclui essa área.', 'bad'); return; }`],
  ['function renderNav(){',
   `if (window.DH_ACESSO) { const k0 = Object.keys(DEPTS)[0]; if (k0 && !DEPTS[S.dept]) { S.dept = k0; S.view = DEPTS[k0].menu[0][0]; } S.perfil = window.DH_ACESSO.admin ? 'admin' : 'equipe'; }
function renderNav(){`],
  ["  $('#who').innerHTML = `<span class=\"av solid\">${ini(d.user)}</span><div><b>${d.user}</b><span>${d.papel}</span></div>`;",
   `  $('#who').innerHTML = \`<span class="av solid">\${ini(d.user)}</span><div><b>\${d.user}</b><span>\${d.papel}</span></div>\`;
  if (window.DH_ACESSO) { const A = window.DH_ACESSO;
    $('#perfil').innerHTML = \`<button class="btn sm" data-a="cfgAbrir" style="width:100%;justify-content:center">\${ico('engrenagem')} Configurações</button><form action="/sair" method="post" style="margin-top:8px"><button class="btn sm ghost" style="width:100%">Sair</button></form>\`;
    $('#who').innerHTML = \`<span class="av solid">\${ini(A.nome)}</span><div><b>\${esc(A.nome)}</b><span>\${esc(A.cargo)}</span></div>\`; }
  else if (window.DH_VITRINE) { const V = window.DH_VITRINE; $('#perfil').innerHTML = \`<button class="btn sm" data-a="cfgAbrir" style="width:100%;justify-content:center">\${ico('engrenagem')} Configurações</button>\`; $('#who').innerHTML = \`<span class="av solid">\${ini(V.nome)}</span><div><b>\${esc(V.nome)}</b><span>\${esc(V.cargo)}</span></div>\`; }`],
  // Projeção das vendas logo abaixo do gráfico "Valor vendido por mês" (Comercial)
  ['<div style="overflow-x:auto">${linhaMensal(vals)}</div>\n    <span class="faint" style="font-size:12px">Valor vendido por mês. Os pontos destacados são os meses do período escolhido.</span></section>', '<div style="overflow-x:auto">${linhaMensal(vals)}</div>\n    <span class="faint" style="font-size:12px">Valor vendido por mês. Os pontos destacados são os meses do período escolhido.</span>${window.dhProjecaoVendas ? window.dhProjecaoVendas(vals, base) : \'\'}</section>'],
  // o último mês do gráfico não fica com o rótulo em cima do anterior
  ['i%each===0||i===vals.length-1?', '(i===vals.length-1||(i%each===0&&vals.length-1-i>=Math.max(2,Math.ceil(each*0.7))))?'],
];
// Só no sistema da Wingard: produtos atuais e colaboradores ativos
const WINGARD = [
  ["const CATALOGO = HISTDATA.cat.map(([cod,desc,valor,l])=>({cod, desc, valor, linha:l==='b'?'bobina':'servico', descricao:''}));", "const CATALOGO = HISTDATA.cat.map(([cod,desc,valor,l])=>({cod, desc, valor, linha:l==='b'?'bobina':'servico', descricao:''}));\n// Produtos e serviços atuais (lista da equipe, dez/2026). Os produtos de bobina antigos saem da venda, mas ficam no histórico.\nCATALOGO.forEach(c=>{ if (c.linha==='bobina') c.ativo = false; });\nCATALOGO.push(...[{\"cod\": \"B101\", \"desc\": \"Bobina PPF Gloss - P10A\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B102\", \"desc\": \"Bobina PPF Gloss - P10\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B103\", \"desc\": \"Bobina PPF Matte - Satin\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B104\", \"desc\": \"Bobina PPF Matte - Fosco\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B105\", \"desc\": \"Bobina PPF Black Gloss\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B106\", \"desc\": \"Bobina PPF Black Matte\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B107\", \"desc\": \"PPF Gloss Metro Avulso 1,52 m\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B108\", \"desc\": \"PPF Gloss Metro Avulso 1,80 m\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B109\", \"desc\": \"PPF Matte Metro Avulso 1,52 m\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B110\", \"desc\": \"PPF Matte Metro Avulso 1,80 m\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B111\", \"desc\": \"PPF Black Matte Metro Avulso\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B112\", \"desc\": \"PPF Black Gloss Metro Avulso\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B113\", \"desc\": \"Bobina Antitrinco para-brisa\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B114\", \"desc\": \"Antitrinco para-brisa Avulso\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B115\", \"desc\": \"Película de Privacidade\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"B116\", \"desc\": \"Película de Privacidade Avulso\", \"valor\": 0, \"linha\": \"bobina\", \"descricao\": \"\"}, {\"cod\": \"H01\", \"desc\": \"PPF Gloss\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H02\", \"desc\": \"PPF Matte\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H03\", \"desc\": \"PPF Black\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H04\", \"desc\": \"Antitrinco\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H05\", \"desc\": \"Película de privacidade\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H06\", \"desc\": \"Redução de calor\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}, {\"cod\": \"H07\", \"desc\": \"Antivandalismo\", \"valor\": 0, \"linha\": \"home\", \"descricao\": \"\"}]);"],
  ["const ORIGENS = [", "const CONSULTORES_ATIVOS = ['Sabrina Fatel','Tainá Tomé','Nicolle Aguilar','Nicolas França','Danielle Peres','Letícia Siciliano','Tatiane Carla','Weslen Medeiros','Financeiro','Recepção'];\nconst ORIGENS = ["],
  ["${opt(CONSULTORES,r.consultor)}", "${opt([...new Set([...CONSULTORES_ATIVOS, ...(r.consultor ? [r.consultor] : [])])], r.consultor)}"],
  ["consultor:CONSULTORES[0],", "consultor:dhConsultorPadrao(),"],
  ["[['todas','Todos'],['servico','Carros'],['bobina','Bobinas']]", "[['todas','Todos'],['servico','Carros'],['home','Home'],['bobina','Bobinas']]"],
];
function adaptar(html, extras = [], scriptsExtras = []) {
  for (const [de, para, todos] of [...TROCAS, ...extras]) {
    if (!html.includes(de)) { console.warn('Aviso: trecho não encontrado na apresentação:', de.slice(0, 60)); continue; }
    html = todos ? html.split(de).join(para) : html.replace(de, para);
  }
  const extra = ['config-na-apresentacao.js', 'pagar-na-apresentacao.js', 'graficos-na-apresentacao.js', 'caixa-na-apresentacao.js', 'estoque-na-apresentacao.js', 'sincronizar-na-apresentacao.js', 'dre-pdf-na-apresentacao.js', 'valores-na-apresentacao.js', 'custos-na-apresentacao.js', 'projecao-na-apresentacao.js', 'projecao-vendas-na-apresentacao.js', 'relogio-na-apresentacao.js', 'historico-na-apresentacao.js', 'datas-na-apresentacao.js', 'tema-na-apresentacao.js', ...scriptsExtras].map((f) => readFileSync(raiz + 'scripts/' + f, 'utf8')).join('\n');
  return html + `\n<script>\n${extra}\n</script>\n`;
}
if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith('.html')) {
  const corpo = adaptar(readFileSync(dir + f, 'utf8'), f === 'wingard.html' ? WINGARD : []);
  paginas[f.replace(/\.html$/, '')] = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><!--DH_ACESSO--></head><body>${corpo}</body></html>`;
}
// Versão padrão para toda empresa nova criada no painel: o mesmo sistema, com o nome da empresa
// (trocado na hora de abrir) e sem nenhum dado da Wingard (histórico, clientes, catálogo, equipe).
if (existsSync(dir + 'wingard.html')) {
  const base = readFileSync(dir + 'wingard.html', 'utf8');
  const hist = /HISTDATA = \{.*\};/.exec(base)[0];
  const equipe = /const EQUIPE = \[.*?\];/.exec(base)[0];
  const PADRAO = [
    [hist, 'HISTDATA = {"cat":[["000","Produto não informado",0,"s"]],"cli":[],"neg":[],"osmax":0};'],
    ["const APLICADORES = ['Diego Martins','Felipe Souza','Lucas Pereira','Rogério Lima'];\nconst TECNICOS = ['William Santos','Diego Martins'];", "const APLICADORES = []; const TECNICOS = [];"],
    [equipe, "const EQUIPE = []; function dhEquipe(){ const n = EQUIPE.map(p=>p.nome), t = EQUIPE.filter(p=>/t[ée]cnic|respons/i.test(p.funcao)).map(p=>p.nome); APLICADORES.splice(0, APLICADORES.length, ...n); TECNICOS.splice(0, TECNICOS.length, ...(t.length ? t : n)); }"],
    ["[...TECNICOS,...APLICADORES.slice(1)]", "EQUIPE.map(p=>p.nome)", true],
    ["EQUIPE.splice(0, EQUIPE.length, ...L); fecharDlg();", "EQUIPE.splice(0, EQUIPE.length, ...L); dhEquipe(); fecharDlg();"],
    ["relIniciar: a => { const r = DB.find", "relIniciar: a => { if (!EQUIPE.length){ toast('Cadastre primeiro a equipe da operação.','warn'); return ACT.equipeEditar(); } const r = DB.find"],
    ["${S.prodDemo ? '' : `<button class=\"btn pri\" data-a=\"prodDemo\">", "${S.prodDemo || window.DH_ACESSO ? '' : `<button class=\"btn pri\" data-a=\"prodDemo\">"],
    ["user:'Letícia Siciliano', papel:'Consultora'", "user:'Equipe Comercial', papel:'Comercial'"],
    ["user:'William Santos', papel:'Responsável técnico'", "user:'Equipe Operacional', papel:'Operacional'"],
    ["user:'Tatiane Moura', papel:'Financeiro'", "user:'Equipe Financeiro', papel:'Financeiro'"],
    ["const ORIGENS = [", "if (!CONSULTORES.length) CONSULTORES.push(((window.DH_ACESSO||window.DH_VITRINE||{}).nome) || 'Consultor');\nconst ORIGENS = ["],
    ["dhLinhaOk(r,x));", "dhLinhaOk(r,x)); if (!c) return toast('Cadastre primeiro um serviço no menu Serviços.','warn');"],
    // Bobinas são só da Wingard: as outras empresas não têm essa unidade
    [",['bobina','Bobinas','Venda de bobinas','layers']", ""],
    [",['bobina','Bobinas','layers','Empresa, nº de bobinas, metragem e entrega.']", ""],
    ["['bobinas','Bobinas','layers'],", ""],
    ["${bobSel ? '' : `<button class=\"bob-strip\" data-a=\"funilBob\">", "${true ? '' : `<button class=\"bob-strip\" data-a=\"funilBob\">"],
    ["<option value=\"bobina\" ${r.linha==='bobina'?'selected':''}>Wingard Bobinas</option>", ""],
    [",['bobina','Wingard Bobinas']", ""],
    ["[['todas','Todos'],['servico','Carros'],['bobina','Bobinas']]", "[['todas','Todos'],['servico','Carros'],['home','Home']]"],
    ["${CATALOGO.length-1} itens vindos do histórico. O preço de referência é a mediana das vendas com um produto só.", "${CATALOGO.length-1} serviço${CATALOGO.length===2?'':'s'} cadastrado${CATALOGO.length===2?'':'s'}."],
    [",['__bob','Bobinas']", ""],
    [" Escolha “Bobinas” no filtro de funis para ver só as bobinas.", ""],
    ["[['todas','Todas as vendas'],['servico','Carros'],['home','Home'],['bobina','Bobinas']]", "[['todas','Todas as vendas'],['servico','Carros'],['home','Home']]"],
    ["[['todas','Todas as unidades'],['servico','Carros'],['home','Home'],['bobina','Bobinas']]", "[['todas','Todas as unidades'],['servico','Carros'],['home','Home']]"],
    ["Carros ${fmt(x.sv)} · Bobinas ${fmt(x.bb)} · Home ${fmt(x.hm||0)}", "Carros ${fmt(x.sv)} · Home ${fmt(x.hm||0)}"],
    ["'Receita bruta (carros + bobinas + home)'", "'Receita bruta (carros + home)'"],
  ];
  // dados fictícios só no link de apresentação (sem login) das empresas novas
  let h = adaptar(base, PADRAO, ['demo-na-apresentacao.js']);
  h = h.split('https://wingard.detailhub.com.br/').join('https://__DH_SLUG__.detailhub.com.br/')
       .split('wingard_modelos_pagar').join('dh_modelos_pagar')
       .split('Wingard').join('__DH_EMPRESA__').split('WINGARD').join('__DH_EMPRESA_M__');
  if (/wingard/i.test(h.replace(/__DH_[A-Z_]+__/g, ''))) console.warn('Aviso: a versão padrão ainda cita a Wingard');
  paginas._padrao = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><!--DH_ACESSO--></head><body>${h}</body></html>`;
}
mkdirSync(raiz + 'src/generated', { recursive: true });
// Versão desta publicação: as abas abertas comparam com a do servidor e se atualizam sozinhas.
const VERSAO = new Date().toISOString();
for (const k of Object.keys(paginas)) paginas[k] = paginas[k].replace('<!--DH_ACESSO-->', `<script>window.DH_VERSAO=${JSON.stringify(VERSAO)}</script><!--DH_ACESSO-->`);
// Módulos liberados só para algumas empresas (o servidor coloca o script na página delas; as outras não recebem nada).
const MODULOS = Object.fromEntries(['inteligencia', 'performance', 'assistente', 'mensalidade'].map((m) => [m, readFileSync(raiz + `scripts/${m}-na-apresentacao.js`, 'utf8').split('</script').join('<\\/script')]));
writeFileSync(raiz + 'src/generated/apresentacao.ts', `// Gerado por scripts/gerar-apresentacao.mjs. Não editar.\nexport const VERSAO = ${JSON.stringify(VERSAO)};\nexport const APRESENTACAO: Record<string, string> = ${JSON.stringify(paginas)};\nexport const MODULOS: Record<string, string> = ${JSON.stringify(MODULOS)};\n`);
console.log('Apresentações:', Object.keys(paginas).join(', ') || 'nenhuma');
