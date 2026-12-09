'use client';
import { useEffect, useState } from 'react';

export type Tema = 'light' | 'dark' | '';

const lido = (): Tema => {
  const m = typeof document === 'undefined' ? null : document.cookie.match(/(?:^|; )dh_tema=(light|dark)/);
  return m ? (m[1] as Tema) : '';
};
const escuroNoAparelho = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;

/** Guarda a escolha num cookie do DetailHub (vale no painel e no endereço da empresa). '' = seguir o aparelho. */
export function escolherTema(t: Tema) {
  const dominio = /(^|\.)detailhub\.com\.br$/.test(location.hostname) ? '; Domain=.detailhub.com.br' : '';
  document.cookie = t ? `dh_tema=${t}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${dominio}` : `dh_tema=; Path=/; Max-Age=0; SameSite=Lax; Secure${dominio}`;
  if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
  window.dispatchEvent(new Event('dh-tema'));
}

function useTema() {
  const [t, setT] = useState<Tema>('');
  const [escuro, setEscuro] = useState(false);
  useEffect(() => {
    const ler = () => { const v = lido(); setT(v); setEscuro(v ? v === 'dark' : escuroNoAparelho()); };
    ler();
    window.addEventListener('dh-tema', ler);
    return () => window.removeEventListener('dh-tema', ler);
  }, []);
  return { t, escuro };
}

const Sol = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>;
const Lua = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>;

/** Botão no canto de cima: alterna entre claro e escuro. */
export function BotaoTema() {
  const { escuro } = useTema();
  return (
    <button type="button" className="tema-btn" onClick={() => escolherTema(escuro ? 'light' : 'dark')}
      aria-label={escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'} title={escuro ? 'Tema claro' : 'Tema escuro'}>
      {escuro ? <Sol /> : <Lua />}
    </button>
  );
}

/** As três opções, para a tela de Configurações. */
export function OpcoesTema() {
  const { t } = useTema();
  const op: [Tema, string][] = [['light', 'Claro'], ['dark', 'Escuro'], ['', 'Automático']];
  return (
    <div className="tema-opcoes" role="group" aria-label="Aparência">
      {op.map(([v, nome]) => <button key={nome} type="button" aria-pressed={t === v} onClick={() => escolherTema(v)}>{nome}</button>)}
    </div>
  );
}
