// Aviso da mensalidade da plataforma (em teste, só nas empresas listadas em src/lib/pagina-empresa.ts).
// O servidor só manda os dados (window.DH_ACESSO.mensalidade) para quem vê o Financeiro e quando faltam 3 dias
// ou menos para o vencimento (ou já venceu). Ao entrar no sistema aparece o aviso com um "plup", o valor,
// o QR Code do Pix e a chave. "Já paguei" avisa o dono da plataforma, que confirma o recebimento no painel.
(function () {
  const A = window.DH_ACESSO, M = A && A.mensalidade;
  if (!M) return;
  const slug = A.slug || '';
  const chaveSessao = 'dh_mens_' + slug + '_' + M.competencia;
  const brl = (v) => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const br = (d) => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const d = M.dias;
  const tom = d < 0 ? 'bad' : d === 0 ? 'hoje' : 'warn';
  const titulo = d < 0 ? `A mensalidade venceu há ${-d} dia${d === -1 ? '' : 's'}`
    : d === 0 ? 'Hoje é o dia do pagamento'
    : d === 1 ? 'Falta 1 dia para o pagamento' : `Faltam ${d} dias para o pagamento`;
  const frase = d < 0 ? 'Pague hoje para não acumular juros e manter o sistema liberado.'
    : d === 0 ? 'Não deixe vencer: depois de hoje entram juros.'
    : 'Cuide dos juros: pague até o vencimento.';

  const css = document.createElement('style');
  css.textContent = `
    .dhm-fundo{position:fixed;inset:0;z-index:2147483000;background:rgba(10,12,18,.55);display:grid;place-items:center;padding:16px;animation:dhmF .2s ease}
    .dhm{width:min(460px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--surface,#fff);color:var(--fg,#111);border-radius:22px;box-shadow:0 24px 70px rgba(0,0,0,.35);font-family:var(--f-body,system-ui,sans-serif);animation:dhmE .28s cubic-bezier(.2,1.3,.4,1)}
    .dhm-topo{padding:22px 24px 16px;display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:14px;align-items:start;border-radius:22px 22px 0 0}
    .dhm-topo.warn{background:color-mix(in srgb,var(--warn,#D48800) 14%,transparent)} .dhm-topo.hoje{background:color-mix(in srgb,var(--warn,#D48800) 22%,transparent)} .dhm-topo.bad{background:color-mix(in srgb,var(--bad,#D33) 16%,transparent)}
    .dhm-ic{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;background:var(--warn,#D48800)} .dhm-topo.bad .dhm-ic{background:var(--bad,#D33)}
    .dhm-ic svg{width:22px;height:22px} .dhm-topo.hoje .dhm-ic{animation:dhmP 1.4s ease-in-out infinite}
    .dhm-topo h3{margin:2px 0 4px;font-size:19px;line-height:1.25} .dhm-topo p{margin:0;font-size:14px;line-height:1.45;color:var(--muted,#555)}
    .dhm-x{border:0;background:none;color:var(--muted,#555);font-size:22px;line-height:1;cursor:pointer;padding:2px 4px}
    .dhm-corpo{padding:18px 24px 22px;display:flex;flex-direction:column;gap:14px}
    .dhm-valor{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap}
    .dhm-valor span{font-size:13px;color:var(--muted,#555);display:block} .dhm-valor b{font-size:30px;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
    .dhm-valor .venc{text-align:right} .dhm-valor .venc b{font-size:16px;letter-spacing:0}
    .dhm-qr{display:grid;place-items:center;gap:8px;padding:14px;border:1px solid var(--line,#e5e5e5);border-radius:16px}
    .dhm-qr .img{width:210px;height:210px;background:#fff;border-radius:10px;padding:6px} .dhm-qr .img svg{width:100%;height:100%;display:block}
    .dhm-qr small{font-size:12.5px;color:var(--muted,#555);text-align:center}
    .dhm-sem{padding:18px;text-align:center;font-size:13.5px;color:var(--muted,#555);border:1px dashed var(--line,#ddd);border-radius:14px}
    .dhm-campo{display:flex;flex-direction:column;gap:5px} .dhm-campo label{font-size:12.5px;font-weight:700;color:var(--muted,#555)}
    .dhm-campo div{display:flex;gap:8px} .dhm-campo input{flex:1;min-width:0;border:1px solid var(--line,#ddd);border-radius:10px;padding:9px 11px;font:13.5px ui-monospace,Menlo,Consolas,monospace;background:var(--surface-3,#f5f5f5);color:inherit}
    .dhm-b{border:1px solid var(--line,#ddd);background:var(--surface,#fff);color:inherit;border-radius:10px;padding:9px 14px;font:700 13.5px var(--f-body,system-ui);cursor:pointer;white-space:nowrap}
    .dhm-b.pri{background:var(--fg,#111);color:var(--surface,#fff);border-color:var(--fg,#111)} .dhm-b:disabled{opacity:.6;cursor:default}
    .dhm-acoes{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;padding-top:4px}
    .dhm-ok{padding:12px 14px;border-radius:12px;background:color-mix(in srgb,var(--ok,#1a9a5c) 14%,transparent);font-size:14px;line-height:1.45}
    .dhm-previa{font-size:12px;text-align:center;color:var(--muted,#555)}
    .dhm-pilula{position:fixed;right:18px;bottom:18px;z-index:2147482000;border:0;border-radius:999px;padding:10px 16px;font:700 13px var(--f-body,system-ui);color:#fff;background:var(--warn,#D48800);box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}
    .dhm-pilula.bad{background:var(--bad,#D33)}
    @keyframes dhmF{from{opacity:0}} @keyframes dhmE{from{opacity:0;transform:translateY(14px) scale(.96)}}
    @keyframes dhmP{50%{transform:scale(1.1)}}
    @media (max-width:520px){.dhm-topo,.dhm-corpo{padding-left:18px;padding-right:18px}.dhm-qr .img{width:180px;height:180px}}`;
  document.head.appendChild(css);

  // "plup": dois tons curtos gerados no navegador. Se o navegador bloquear o som antes do primeiro clique,
  // ele toca no primeiro toque/tecla na página.
  function plup() {
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = new C();
      const toca = () => {
        [0, 0.11].forEach((t0, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
          o.type = 'sine'; o.frequency.setValueAtTime(i ? 880 : 620, t); o.frequency.exponentialRampToValueAtTime(i ? 1320 : 980, t + 0.09);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.25);
        });
      };
      if (ctx.state === 'running') return toca();
      ctx.resume().then(() => { if (ctx.state === 'running') toca(); else esperar(); }).catch(esperar);
      function esperar() {
        const vai = () => { ['pointerdown', 'keydown'].forEach((e) => document.removeEventListener(e, vai, true)); ctx.resume().then(toca).catch(() => {}); };
        ['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, vai, true));
      }
    } catch (e) {}
  }

  const sino = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  let pilula = null;
  function mostrarPilula() {
    if (pilula || informado) return;
    pilula = document.createElement('button');
    pilula.className = 'dhm-pilula' + (d < 0 ? ' bad' : '');
    pilula.textContent = d < 0 ? 'Mensalidade vencida · pagar' : d === 0 ? 'Mensalidade vence hoje · pagar' : `Mensalidade vence em ${d} dia${d === 1 ? '' : 's'}`;
    pilula.onclick = () => { pilula.remove(); pilula = null; abrir(false); };
    document.body.appendChild(pilula);
  }

  let informado = false;
  function abrir(comSom) {
    const P = M.pix;
    const f = document.createElement('div');
    f.className = 'dhm-fundo'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'dhm-t');
    f.innerHTML = `<div class="dhm">
      <div class="dhm-topo ${tom}"><span class="dhm-ic">${sino}</span><div><h3 id="dhm-t">${esc(titulo)}</h3><p>${esc(frase)}</p></div><button class="dhm-x" data-x aria-label="Fechar">×</button></div>
      <div class="dhm-corpo">
        <div class="dhm-valor"><div><span>Mensalidade DetailHub · ${esc(M.mes)}</span><b>${brl(M.valor)}</b></div><div class="venc"><span>Vencimento</span><b>${br(M.venc)}</b></div></div>
        ${P ? `<div class="dhm-qr"><div class="img">${P.qr}</div><small>Abra o app do banco, escolha Pix e leia o QR Code. O valor já vem preenchido.</small></div>
        <div class="dhm-campo"><label>Chave Pix${P.nome ? ' · ' + esc(P.nome) : ''}</label><div><input readonly value="${esc(P.chave)}" aria-label="Chave Pix"><button class="dhm-b" data-copiar="${esc(P.chave)}">Copiar</button></div></div>
        <div class="dhm-campo"><label>Pix copia e cola (com o valor)</label><div><input readonly value="${esc(P.copia)}" aria-label="Pix copia e cola"><button class="dhm-b" data-copiar="${esc(P.copia)}">Copiar</button></div></div>`
        : `<div class="dhm-sem">O QR Code e a chave Pix aparecem aqui assim que forem cadastrados.</div>`}
        <div data-res></div>
        <div class="dhm-acoes"><button class="dhm-b" data-x>Lembrar depois</button><button class="dhm-b pri" data-pago>Já paguei</button></div>
        ${M.previa ? '<div class="dhm-previa">Prévia para o dono da plataforma: nada foi cobrado nem salvo.</div>' : ''}
      </div></div>`;
    const fechar = () => { f.remove(); document.removeEventListener('keydown', tecla, true); mostrarPilula(); };
    const tecla = (e) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla, true);
    f.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b && e.target === f) return fechar();
      if (!b) return;
      if (b.hasAttribute('data-x')) return fechar();
      if (b.dataset.copiar) {
        try { await navigator.clipboard.writeText(b.dataset.copiar); } catch (er) { const i = b.previousElementSibling; i.select(); document.execCommand('copy'); }
        b.textContent = 'Copiado'; setTimeout(() => (b.textContent = 'Copiar'), 1600); return;
      }
      if (b.hasAttribute('data-pago')) {
        const res = f.querySelector('[data-res]');
        if (M.previa) { res.innerHTML = '<div class="dhm-ok">Na prévia o botão não registra nada. Na empresa, aqui você recebe o aviso de que o pagamento foi informado.</div>'; return; }
        b.disabled = true; b.textContent = 'Registrando...';
        try {
          const r = await fetch(`/api/empresas/${encodeURIComponent(slug)}/mensalidade`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ competencia: M.competencia }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.erro || 'Não foi possível registrar agora.');
          informado = true;
          res.innerHTML = '<div class="dhm-ok"><b>Obrigado!</b> Avisamos que o pagamento foi feito. Assim que o recebimento for confirmado, este aviso não aparece mais.</div>';
          b.remove(); f.querySelector('.dhm-acoes [data-x]').textContent = 'Fechar';
        } catch (er) { b.disabled = false; b.textContent = 'Já paguei'; res.innerHTML = `<div class="dhm-sem">${esc(er.message)}</div>`; }
      }
    });
    document.body.appendChild(f);
    if (comSom) plup();
    const foco = f.querySelector('[data-pago]'); if (foco) setTimeout(() => foco.focus(), 50);
  }

  const inicio = () => {
    let visto = false;
    try { visto = sessionStorage.getItem(chaveSessao) === '1' && !M.previa; sessionStorage.setItem(chaveSessao, '1'); } catch (e) {}
    if (visto) mostrarPilula(); else setTimeout(() => abrir(true), 600);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicio); else inicio();
})();
