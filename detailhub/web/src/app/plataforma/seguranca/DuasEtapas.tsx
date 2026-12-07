'use client';
import { useActionState, useState, useTransition } from 'react';
import { confirmarCadastro, desativar, iniciarCadastro, type EstadoCadastro } from './actions';

export function DuasEtapas({ ativa, depois }: { ativa: boolean; depois?: { href: string; texto: string } }) {
  const [inicio, setInicio] = useState<EstadoCadastro>({});
  const [carregando, start] = useTransition();
  const [e, confirmar, conferindo] = useActionState<EstadoCadastro, FormData>((prev, f) => confirmarCadastro({ ...inicio, ...prev, fatorId: inicio.fatorId }, f), {});
  const [aviso, setAviso] = useState<string>('');

  if (e.ok) return (<div className="campos"><p className="msg ok" role="status" style={{ margin: 0 }}>Pronto! A verificação em duas etapas está ativa. Nos próximos logins, depois da senha, o DetailHub vai pedir o código do aplicativo.</p>{depois && <a className="btn pri" style={{ alignSelf: 'flex-start' }} href={depois.href}>{depois.texto}</a>}</div>);
  if (ativa) return (
    <div className="campos">
      <p className="msg ok" role="status" style={{ margin: 0 }}><b>Ativa.</b> Seu login pede a senha e o código do aplicativo autenticador.</p>
      <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>Trocou de celular? Desative aqui e ative de novo no aparelho novo. Perdeu o celular? Fale com o suporte técnico para remover o autenticador antigo.</p>
      <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={carregando} onClick={() => { if (confirm('Desativar a verificação em duas etapas? Sua conta fica protegida só pela senha.')) start(async () => { const r = await desativar(); setAviso(r.erro ?? 'Verificação em duas etapas desativada.'); }); }}>Desativar</button>
      {aviso && <p className="msg" role="status">{aviso}</p>}
    </div>
  );
  if (!inicio.fatorId) return (
    <div className="campos">
      <p className="muted" style={{ margin: 0 }}>Você vai precisar de um aplicativo autenticador no celular: <b>Google Authenticator</b>, <b>Microsoft Authenticator</b> ou <b>Authy</b> (todos gratuitos).</p>
      <button className="btn pri" style={{ alignSelf: 'flex-start' }} disabled={carregando} onClick={() => start(async () => setInicio(await iniciarCadastro()))}>{carregando ? 'Preparando…' : 'Ativar verificação em duas etapas'}</button>
      {inicio.erro && <p className="msg erro" role="alert">{inicio.erro}</p>}
    </div>
  );
  return (
    <form action={confirmar} className="campos">
      <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <li>No aplicativo autenticador, toque em <b>+</b> (adicionar conta) e escolha <b>ler QR code</b>.</li>
        <li>Aponte a câmera para o código abaixo.</li>
        <li>Digite os 6 números que aparecerem no aplicativo e clique em <b>Confirmar</b>.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={inicio.qr} alt="QR code para o aplicativo autenticador" width={200} height={200} style={{ background: '#fff', padding: 10, borderRadius: 12, alignSelf: 'flex-start' }} />
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>A câmera não leu? Digite este código no aplicativo: <span className="mono" style={{ userSelect: 'all' }}>{inicio.segredo}</span></p>
      <label>Código de 6 dígitos<input name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required placeholder="000000" style={{ fontSize: 20, letterSpacing: '.3em', maxWidth: 220 }} /></label>
      <button className="btn pri" style={{ alignSelf: 'flex-start' }} disabled={conferindo}>{conferindo ? 'Conferindo…' : 'Confirmar'}</button>
      {e.erro && <p className="msg erro" role="alert">{e.erro}</p>}
    </form>
  );
}
