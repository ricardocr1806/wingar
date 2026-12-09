// Tela "Configurações" dentro do sistema da empresa: aba "Minha conta" (todos: nome e senha)
// e aba "Colaboradores" (só o administrador).
// É anexada à versão de apresentação por scripts/gerar-apresentacao.mjs e usa as funções dela (VIEWS, ACT, S, render…).
(function () {
  const A = window.DH_ACESSO, V = window.DH_VITRINE;
  if (!A && !V) return;
  ICONS.engrenagem = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>';
  const ADMIN = !!(V || (A && A.admin));
  // Link de visualização (sem login): a tela aparece com os dados de exemplo e pede login para salvar.
  const VITRINE = !A && !!V;
  const API = VITRINE ? '' : `/api/empresas/${A.slug}/config`;
  S.cfg = null; S.cfgNovo = null; S.cfgAba = ADMIN ? 'colab' : 'conta'; S.conta = null; S.contaMsg = {};
  const DEMO = V && {
    empresa: 'Wingard', dono: false, limite: 5, usados: 0, livres: 5,
    areas: [
      { id: 'adm', nome: 'Administrador', admin: true, descricao: 'Vê tudo e gerencia os colaboradores' },
      { id: 'fin', nome: 'Financeiro', admin: false, descricao: 'Vê Comercial, Operacional e Financeiro' },
      { id: 'com', nome: 'Comercial', admin: false, descricao: 'Vê só o Comercial' },
      { id: 'ope', nome: 'Operacional', admin: false, descricao: 'Vê só o Operacional' },
    ],
    pessoas: [{ user_id: 'w', nome: V.nome, email: '', cargo_id: 'adm', cargo: V.cargo, admin: true, ativo: true, ultimo_acesso: new Date().toISOString(), eu: true }],
    pendentes: [],
  };
  function pedirLogin() {
    dialogo(`<div class="dlg-h"><div><h2>Entre como administrador</h2><p class="muted">Este é o link de apresentação. Para adicionar colaboradores de verdade, entre com a conta de administrador da Wingard.</p></div></div>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Agora não</button><a class="btn pri" href="/entrar?next=/">Entrar</a></div>`);
  }

  async function carregarConta() {
    if (VITRINE) { S.conta = { nome: V.nome, email: '', temSenha: true, duasEtapas: false }; if (S.view === 'config') render(); return; }
    try { const r = await fetch('/api/conta', { credentials: 'same-origin', cache: 'no-store' }); const j = await r.json(); S.conta = r.ok ? j : { erro: j.erro || 'Não foi possível carregar.' }; }
    catch { S.conta = { erro: 'Sem conexão. Tente de novo.' }; }
    if (S.view === 'config') render();
  }
  async function carregar() {
    if (!ADMIN) return;
    if (VITRINE) { S.cfg = DEMO; if (S.view === 'config') render(); return; }
    try {
      const r = await fetch(API, { credentials: 'same-origin', cache: 'no-store' });
      const j = await r.json();
      S.cfg = r.ok ? j : { erro: j.erro || 'Não foi possível carregar.' };
    } catch { S.cfg = { erro: 'Sem conexão. Tente de novo.' }; }
    if (S.view === 'config') render();
  }
  async function enviar(corpo) {
    if (VITRINE) { pedirLogin(); return null; }
    try {
      const r = await fetch(API, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(j.erro || 'Não foi possível salvar.', 'bad'); return null; }
      return j;
    } catch { toast('Sem conexão. Tente de novo.', 'bad'); return null; }
  }
  const quando = (s) => { if (!s) return 'Ainda não entrou'; const d = Math.floor((Date.now() - new Date(s).getTime()) / 864e5); return d <= 0 ? 'Hoje' : d === 1 ? 'Ontem' : `Há ${d} dias`; };

  VIEWS.config = () => {
    const C = S.cfg;
    const abas = ADMIN ? `<div class="tabs" role="tablist" style="margin-bottom:16px">${[['colab', 'Colaboradores', 'users'], ['conta', 'Minha conta', 'lock']].map(([k, nm, ic]) =>
      `<button role="tab" data-a="cfgAba" data-t="${k}" aria-selected="${S.cfgAba === k}" style="display:inline-flex;gap:8px;align-items:center">${ico(ic)}${nm}</button>`).join('')}</div>` : '';
    const topo = `<header class="phead"><div><div class="eyebrow"><span class="dot"></span>Configurações</div><h1>Configurações</h1>
      <p class="sub">${ADMIN ? 'Seus dados e senha, e quem acessa o sistema. A aba Colaboradores só o administrador vê.' : 'Seu nome e sua senha de acesso.'}</p></div></header>` + abas;
    if (S.cfgAba === 'conta') return topo + vConta();
    if (!C) return topo + `<div class="card"><p class="muted">Carregando…</p></div>`;
    if (C.erro) return topo + `<div class="card"><p class="muted">${esc(C.erro)}</p></div>`;
    const areas = C.areas.filter((x) => C.dono || !x.admin);
    const opt = (sel) => areas.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.nome)}</option>`).join('');
    const novo = S.cfgNovo;
    return topo + `
      <div class="kpis">
        <div class="kpi hl"><span class="k">Colaboradores no plano</span><span class="v">${C.usados} de ${C.limite}</span><span class="d">${C.livres ? `${C.livres} vaga${C.livres === 1 ? '' : 's'} livre${C.livres === 1 ? '' : 's'}` : 'todas as vagas em uso'} · administradores não contam</span></div>
        <div class="kpi"><span class="k">Seu acesso</span><span class="v" style="font-size:22px">${C.dono ? 'Administrador total' : 'Administrador do sistema'}</span><span class="d">${C.dono ? 'Dono da plataforma' : esc(C.empresa)}</span></div>
      </div>
      <section class="card"><h3>Áreas de acesso</h3>
        <div class="fields">${C.areas.map((x) => `<div class="field"><b>${esc(x.nome)}</b><span class="faint" style="font-size:13px">${esc(x.descricao)}</span></div>`).join('')}</div>
      </section>
      <section class="card"><div class="card-h"><h3>Colaboradores</h3>${chip('neu', String(C.pessoas.length))}</div>
        <div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Colaborador</th><th>Área</th><th>Acesso</th><th>Último acesso</th><th></th></tr></thead><tbody>
        ${C.pessoas.map((p) => {
          const fixo = p.eu || (!C.dono && p.admin);
          return `<tr><td class="cl"><b>${esc(p.nome || p.email)}${p.eu ? ' · você' : ''}</b><span>${esc(p.email)}</span></td>
            <td>${fixo ? esc(p.cargo) : `<select data-k="cargo" aria-label="Área">${opt(p.cargo_id)}</select>`}</td>
            <td>${fixo ? (p.ativo ? chip('ok', 'Ativo') : chip('bad', 'Bloqueado')) : `<select data-k="ativo" aria-label="Acesso"><option value="1" ${p.ativo ? 'selected' : ''}>Ativo</option><option value="0" ${p.ativo ? '' : 'selected'}>Bloqueado</option></select>`}</td>
            <td>${quando(p.ultimo_acesso)}</td>
            <td>${fixo ? '' : `<button class="btn sm" data-a="cfgSalvar" data-u="${p.user_id}">Salvar</button>`}</td></tr>`;
        }).join('') || `<tr><td colspan="5" class="muted">Ninguém ainda.</td></tr>`}
        </tbody></table></div>
        ${C.pendentes.length ? `<div><span class="faint" style="font-size:12.5px">Adicionados que ainda não entraram</span>
          <table class="tbl"><tbody>${C.pendentes.map((x) => `<tr><td class="cl"><b>${esc(x.nome || x.email || 'Link de acesso')}</b><span>${esc(x.email || '')}</span></td><td>${esc(x.area)}</td>
            <td style="text-align:right"><button class="btn sm" data-a="cfgCancelar" data-c="${x.id}">Cancelar</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      </section>
      <section class="card"><h3>Adicionar colaborador</h3>
        ${C.livres > 0 || C.dono ? `<div class="fields">
            <div class="field"><label for="cfg-nome">Nome</label><input id="cfg-nome" placeholder="Nome do colaborador" autocomplete="off"></div>
            <div class="field"><label for="cfg-email">E-mail</label><input id="cfg-email" type="email" placeholder="pessoa@empresa.com.br" autocomplete="off"></div>
            <div class="field"><label for="cfg-area">Área</label><select id="cfg-area">${opt(areas.find((x) => x.nome === 'Comercial')?.id)}</select></div>
          </div>
          <div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap">
            <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="cfg-enviar" checked> Mandar o acesso por e-mail agora</label>
            <button class="btn pri" data-a="cfgAdd">Adicionar colaborador</button></div>`
          : `<p class="muted">Todas as ${C.limite} vagas do plano estão em uso. Bloqueie um colaborador para liberar uma vaga ou fale com o DetailHub para aumentar o plano.</p>`}
        ${novo ? `<div class="note ok"><b>${esc(novo.nome)} foi adicionado</b>${novo.enviado ? `O acesso foi enviado para ${esc(novo.email)}. ` : ''}${novo.aviso ? esc(novo.aviso) + ' ' : ''}Se preferir, mande este link pelo WhatsApp (vale 7 dias):
          <div style="display:flex;gap:8px;margin-top:8px"><input id="cfg-link" readonly value="${esc(novo.link)}" style="flex:1"><button class="btn sm" data-a="cfgCopiar">Copiar</button></div></div>` : ''}
      </section>`;
  };

  ACT.cfgAbrir = () => { S.view = 'config'; S.cfg = null; S.cfgNovo = null; S.contaMsg = {}; render(); window.scrollTo(0, 0); carregar(); carregarConta(); };
  ACT.cfgAba = (a) => { S.cfgAba = a.dataset.t; render(); };
  const msg = (k) => { const m = S.contaMsg[k]; return m ? `<div class="note ${m.erro ? 'bad' : 'ok'}" role="${m.erro ? 'alert' : 'status'}" style="margin-top:4px">${esc(m.erro || m.ok)}</div>` : ''; };
  function vConta() {
    const U = S.conta;
    if (!U) return `<div class="card"><p class="muted">Carregando…</p></div>`;
    if (U.erro) return `<div class="card"><p class="muted">${esc(U.erro)}</p></div>`;
    const campo = (id, rot, ac) => `<div class="field"><label for="${id}">${rot}</label><input id="${id}" type="password" autocomplete="${ac}" autocapitalize="none" spellcheck="false"></div>`;
    const config = window.dhLinkConfig ? dhLinkConfig() : '/conta';
    return `
      <section class="card"><h3>Seus dados</h3>
        <div class="fields"><div class="field"><label for="ct-nome">Seu nome</label><input id="ct-nome" value="${esc(U.nome)}" maxlength="80" autocomplete="name"></div>
        </div>
        <div style="display:flex;justify-content:flex-end"><button class="btn" data-a="contaNome">Salvar nome</button></div>${msg('nome')}
      </section>
      <section class="card"><h3>E-mail de acesso</h3>
        <p class="muted" style="margin:0">Hoje você entra com <b>${esc(U.email)}</b>.${U.emailNovo ? ` Aguardando a confirmação de <b>${esc(U.emailNovo)}</b>: abra o link que enviamos para ele.` : ''}</p>
        <div class="fields"><div class="field"><label for="ct-email">E-mail novo</label><input id="ct-email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="novo@email.com"></div>
          ${U.temSenha ? campo('ct-esenha', 'Sua senha atual', 'current-password') : ''}</div>
        <div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span class="faint" style="font-size:12.5px">Mandamos um link para o e-mail novo. A troca só vale depois de abrir o link.</span>
          <button class="btn" data-a="contaEmail">Trocar e-mail</button></div>${msg('email')}
      </section>
      <section class="card"><h3>${U.temSenha ? 'Trocar senha' : 'Criar senha'}</h3>
        ${U.temSenha ? '' : '<p class="muted" style="margin:0">Você entra com o Google. Crie uma senha para entrar também com e-mail e senha.</p>'}
        <div class="fields">${U.temSenha ? campo('ct-atual', 'Senha atual', 'current-password') : ''}${campo('ct-nova', 'Senha nova', 'new-password')}${campo('ct-conf', 'Repita a senha nova', 'new-password')}</div>
        <div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span class="faint" style="font-size:12.5px">Pelo menos 8 caracteres, com letras e números.</span>
          <button class="btn pri" data-a="contaSenha">${U.temSenha ? 'Trocar senha' : 'Criar senha'}</button></div>${msg('senha')}
      </section>
      <section class="card"><h3>Verificação em duas etapas</h3>
        <p class="muted" style="margin:0">${U.duasEtapas ? 'Ativada: depois da senha, o login pede o código do aplicativo no celular.' : 'Desativada. Ative para o login pedir também um código do celular.'}</p>
        <div><a class="btn" href="${config}" style="text-decoration:none;color:inherit">${U.duasEtapas ? 'Gerenciar' : 'Ativar'}</a></div>
      </section>`;
  }
  async function enviarConta(corpo, k) {
    if (VITRINE) { pedirLogin(); return; }
    try {
      const r = await fetch('/api/conta', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      S.contaMsg[k] = j.erro || j.ok ? j : { erro: 'Não foi possível salvar.' };
      if (j.ok) toast(j.ok);
      return !!j.ok;
    } catch { S.contaMsg[k] = { erro: 'Sem conexão. Tente de novo.' }; return false; }
  }
  ACT.contaNome = async () => {
    const nome = $('#ct-nome').value;
    if (await enviarConta({ acao: 'nome', nome }, 'nome')) { S.conta.nome = nome.trim(); if (A) A.nome = nome.trim(); }
    render();
  };
  ACT.contaEmail = async () => {
    const email = $('#ct-email').value;
    if (await enviarConta({ acao: 'email', email, senha: $('#ct-esenha')?.value || '' }, 'email')) S.conta.emailNovo = email.trim().toLowerCase();
    render();
  };
  ACT.contaSenha = async (b) => {
    b.disabled = true;
    const ok = await enviarConta({ acao: 'senha', atual: $('#ct-atual')?.value || '', senha: $('#ct-nova').value, confirmar: $('#ct-conf').value }, 'senha');
    if (ok) S.conta.temSenha = true;
    render();
  };
  ACT.cfgSalvar = async (a) => {
    const tr = a.closest('tr');
    const j = await enviar({ acao: 'salvar', user_id: a.dataset.u, cargo_id: tr.querySelector('[data-k=cargo]').value, ativo: tr.querySelector('[data-k=ativo]').value === '1' });
    if (j) { toast('Acesso atualizado.'); carregar(); }
  };
  ACT.cfgCancelar = async (a) => { const j = await enviar({ acao: 'cancelar', convite_id: a.dataset.c }); if (j) { toast('Acesso cancelado.'); carregar(); } };
  ACT.cfgAdd = async () => {
    const j = await enviar({ acao: 'adicionar', nome: $('#cfg-nome').value, email: $('#cfg-email').value, cargo_id: $('#cfg-area').value, enviar: $('#cfg-enviar').checked });
    if (j) { S.cfgNovo = j; toast(`${j.nome} foi adicionado.`); carregar(); }
  };
  ACT.cfgCopiar = async () => { const el = $('#cfg-link'); try { await navigator.clipboard.writeText(el.value); toast('Link copiado.'); } catch { el.select(); } };
})();
