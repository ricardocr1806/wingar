// Som do relógio do pátio: confirma quando começa e pausa, lembra a cada 15 minutos que há relógio rodando
// e dá um alarme quando a etapa passa do tempo ideal. Cada aparelho liga ou desliga o som (fica lembrado nele).
(function () {
  const CHAVE = 'dh_som_relogio', LEMBRETE_MS = 15 * 60 * 1000;
  let somLigado = true;
  try { somLigado = localStorage.getItem(CHAVE) !== 'nao'; } catch { /* sem armazenamento */ }
  let ctx = null;
  const audio = () => {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  // o navegador só libera som depois de um clique: prepara o áudio no primeiro clique
  document.addEventListener('click', () => { if (somLigado) audio(); }, { capture: true });

  function bip(vezes = 1, freq = 880, dur = 0.14, volume = 0.18) {
    if (!somLigado) return;
    const a = audio(); if (!a) return;
    for (let i = 0; i < vezes; i++) {
      const t0 = a.currentTime + i * (dur + 0.09), o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(volume, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    }
  }

  // botão de som no topo do pátio e dos tempos
  const estilo = document.createElement('style');
  estilo.textContent = `.dh-som{display:inline-flex;align-items:center;gap:6px}
    .rel.on .rel-i{animation:dhPulso 1.4s ease-in-out infinite}
    @keyframes dhPulso{0%,100%{opacity:1}50%{opacity:.35}}
    @media (prefers-reduced-motion:reduce){ .rel.on .rel-i{animation:none} }`;
  document.head.appendChild(estilo);
  function botaoSom() {
    if (!['patio', 'produtividade', 'os'].includes(S.view)) return;
    const alvo = document.querySelector('#main .phead-r') || document.querySelector('#main .phead');
    if (!alvo || alvo.querySelector('.dh-som')) return;
    alvo.insertAdjacentHTML('beforeend', `<button class="btn sm ghost dh-som" type="button" data-dhsom="1" aria-pressed="${somLigado}" title="Bipes do relógio: ao iniciar, a cada 15 minutos e quando passar do tempo ideal">${ico('clock')}Som do relógio: ${somLigado ? 'ligado' : 'desligado'}</button>`);
  }
  new MutationObserver(botaoSom).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-dhsom]'); if (!b) return;
    somLigado = !somLigado;
    try { localStorage.setItem(CHAVE, somLigado ? 'sim' : 'nao'); } catch { /* */ }
    b.setAttribute('aria-pressed', String(somLigado)); b.lastChild.textContent = `Som do relógio: ${somLigado ? 'ligado' : 'desligado'}`;
    if (somLigado) bip(1, 990);
  });

  // bipes ao iniciar e pausar
  const contaRodando = () => ordens().reduce((t, r) => t + rodando(r).length, 0);
  for (const [nome, vezes, freq] of [['relConfirma', 2, 990], ['relParar', 1, 520]]) {
    const original = ACT[nome];
    if (typeof original !== 'function') continue;
    ACT[nome] = (...args) => {
      const antes = contaRodando(); const ret = original(...args);
      if (contaRodando() !== antes) { bip(vezes, freq); if (nome === 'relConfirma') ultimoLembrete = Date.now(); }
      return ret;
    };
  }

  // lembrete e alarme de tempo ideal
  let ultimoLembrete = Date.now();
  const alertados = new Set();
  setInterval(() => {
    const rodam = ordens().filter((r) => rodando(r).length);
    if (!rodam.length) { ultimoLembrete = Date.now(); return; }
    if (Date.now() - ultimoLembrete >= LEMBRETE_MS) { bip(1, 740, 0.12, 0.12); ultimoLembrete = Date.now(); }
    for (const r of rodam) {
      const et = r.op.etapa; if (!ETAPAS_T.includes(et) || !rodando(r, et).length) continue;
      const chave = r.id + '|' + et, ideal = (+TEMPO_IDEAL[et] || 0) * HR;
      if (ideal && msEtapa(r, et) > ideal && !alertados.has(chave)) {
        alertados.add(chave); bip(3, 1180, 0.16, 0.22);
        toast(`OS ${r.os} (${r.veiculo.modelo || 'veículo'}): ${patioNome(et)} passou do tempo ideal de ${fH(TEMPO_IDEAL[et])}.`, 'warn');
      }
    }
  }, 20000);
})();
