// Tema: seletor Claro | Escuro | Automático no topo do sistema (ao lado do sino).
// A escolha fica num cookie do DetailHub (vale no endereço da empresa e no painel); sem escolha, segue o aparelho.
(function () {
  const dominio = /(^|\.)detailhub\.com\.br$/.test(location.hostname) ? '; Domain=.detailhub.com.br' : '';
  const lido = () => { const m = document.cookie.match(/(?:^|; )dh_tema=(light|dark)/); return m ? m[1] : ''; };
  const aplicar = (t) => { if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); };
  const efetivo = () => document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  aplicar(lido());
  ICONS.sol = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  ICONS.lua = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  ICONS.tela = '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>';
  // Seletor Claro | Escuro | Automático, sempre visível no topo do sistema.
  if (!document.getElementById('dh-tema-css')) {
    const st = document.createElement('style'); st.id = 'dh-tema-css';
    st.textContent = `.tema-seg{display:inline-flex;gap:2px;padding:3px;min-height:40px;align-items:stretch;background:var(--surface);border:1px solid var(--line);border-radius:12px}
.tema-seg button{display:inline-flex;align-items:center;gap:6px;border:0;background:none;border-radius:9px;padding:0 10px;font:inherit;font-size:12.5px;font-weight:550;color:var(--muted);cursor:pointer;white-space:nowrap}
.tema-seg button svg{width:15px;height:15px}
.tema-seg button:hover{color:var(--fg)}
.tema-seg button[aria-pressed="true"]{background:var(--surface-3);color:var(--fg);box-shadow:var(--shadow)}
@media (max-width:1280px){.tema-seg button span{display:none}.tema-seg button{padding:0 8px}}`;
    document.head.appendChild(st);
  }
  window.dhBotaoTema = () => {
    const t = lido();
    const op = [['light', 'sol', 'Claro'], ['dark', 'lua', 'Escuro'], ['', 'tela', 'Automático']];
    return `<div class="tema-seg" role="group" aria-label="Tema da tela">${op.map(([v, i, n]) =>
      `<button type="button" data-a="tema" data-t="${v}" aria-pressed="${t === v}" title="${n}">${ico(i)}<span>${n}</span></button>`).join('')}</div>`;
  };
  ACT.tema = (el) => {
    const novo = el && el.dataset ? el.dataset.t || '' : '';
    document.cookie = novo ? `dh_tema=${novo}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${dominio}` : `dh_tema=; Path=/; Max-Age=0; SameSite=Lax; Secure${dominio}`;
    aplicar(novo); render();
  };
  // Configurações da conta (senha, nome, tema): ficam no endereço principal; volta para esta tela depois.
  window.dhLinkConfig = () => {
    const aqui = /\.detailhub\.com\.br$/.test(location.hostname) && location.hostname !== 'www.detailhub.com.br' ? location.origin + '/' : location.pathname + location.search;
    const base = location.hostname.endsWith('detailhub.com.br') ? 'https://detailhub.com.br' : '';
    return `${base}/conta?volta=${encodeURIComponent(aqui)}`;
  };
  try { if (typeof renderNav === 'function') renderNav(); render(); } catch { /* a tela ainda não montou: o próximo render já mostra o botão */ }
  addEventListener('pageshow', () => { const t = lido(); if ((document.documentElement.getAttribute('data-theme') || '') !== t) { aplicar(t); render(); } });
})();
