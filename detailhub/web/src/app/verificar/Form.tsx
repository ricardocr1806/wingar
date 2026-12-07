'use client';
import { useActionState } from 'react';
import { verificarCodigo, type EstadoCodigo } from './actions';

export function FormCodigo({ next }: { next: string }) {
  const [e, acao, p] = useActionState<EstadoCodigo, FormData>(verificarCodigo, {});
  return (
    <form action={acao} className="auth-card campos">
      <input type="hidden" name="next" value={next} />
      <label>Código de 6 dígitos
        <input name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus
          placeholder="000000" style={{ fontSize: 22, letterSpacing: '.3em', textAlign: 'center' }} />
      </label>
      <button className="btn pri" disabled={p}>{p ? 'Conferindo…' : 'Entrar'}</button>
      {e.erro && <p className="msg erro" role="alert">{e.erro}</p>}
    </form>
  );
}
