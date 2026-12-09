'use client';
import { useActionState } from 'react';
import { salvarNome, trocarEmail, trocarSenha, type Estado } from './actions';
import { CampoSenha } from '../CampoSenha';

const Msg = ({ e }: { e: Estado }) => (e.erro ? <p className="msg erro" role="alert">{e.erro}</p> : e.ok ? <p className="msg ok" role="status">{e.ok}</p> : null);

export function FormNome({ nome }: { nome: string }) {
  const [e, a, p] = useActionState<Estado, FormData>(salvarNome, {});
  return (
    <form action={a} className="campos">
      <label>Seu nome<input name="nome" defaultValue={nome} required minLength={2} maxLength={80} autoComplete="name" /></label>
      <button className="btn" disabled={p}>{p ? 'Salvando…' : 'Salvar nome'}</button>
      <Msg e={e} />
    </form>
  );
}

export function FormSenha() {
  const [e, a, p] = useActionState<Estado, FormData>(async (s: Estado, f: FormData) => {
    const r = await trocarSenha(s, f);
    if (r.ok) (document.getElementById('form-senha') as HTMLFormElement | null)?.reset();
    return r;
  }, {});
  return (
    <form id="form-senha" action={a} className="campos">
      <label>Senha atual<CampoSenha name="atual" autoComplete="current-password" /></label>
      <label>Senha nova<CampoSenha name="senha" autoComplete="new-password" minLength={8} /></label>
      <label>Repita a senha nova<CampoSenha name="confirmar" autoComplete="new-password" minLength={8} /></label>
      <span className="faint" style={{ fontSize: 12.5 }}>Pelo menos 8 caracteres, com letras e números.</span>
      <button className="btn pri" disabled={p}>{p ? 'Trocando…' : 'Trocar senha'}</button>
      <Msg e={e} />
    </form>
  );
}

export function FormEmail({ temSenha }: { temSenha: boolean }) {
  const [e, a, p] = useActionState<Estado, FormData>(trocarEmail, {});
  return (
    <form action={a} className="campos">
      <label>E-mail novo<input name="email" type="email" required autoComplete="email" autoCapitalize="none" spellCheck={false} /></label>
      {temSenha && <label>Sua senha atual<CampoSenha name="senha" autoComplete="current-password" /></label>}
      <button className="btn" disabled={p}>{p ? 'Enviando…' : 'Trocar e-mail'}</button>
      <Msg e={e} />
    </form>
  );
}
