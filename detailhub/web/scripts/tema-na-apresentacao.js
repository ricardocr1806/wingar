// Tema claro/escuro: botão no topo do sistema (ao lado do sino) e opção em Configurações.
// A escolha fica num cookie do DetailHub (vale no endereço da empresa e no painel); sem escolha, segue o aparelho.
(function () {
  const dominio = /(^|\.)detailhub\.com\.br$/.test(location.hostname) ? '; Domain=.detailhub.com.br' : '';
  const lido = () => { const m = document.cookie.match(/(?:^|; )dh_tema=(light|dark)/); return m ? m[1] : ''; };
  const aplicar = (t) => { if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); };
  const efetivo = () => document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  aplicar(lido());
  ICONS.sol = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  ICONS.lua = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  window.dhBotaoTema = () => {
    const escuro = efetivo() === 'dark';
    return `<button class="bell" data-a="tema" aria-label="${escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}" title="${escuro ? 'Tema claro' : 'Tema escuro'}">${ico(escuro ? 'sol' : 'lua')}</button>`;
  };
  ACT.tema = () => {
    const novo = efetivo() === 'dark' ? 'light' : 'dark';
    document.cookie = `dh_tema=${novo}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${dominio}`;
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
