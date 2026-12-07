// Formulário simples (envio direto para /api/verificar): funciona mesmo que a barra do navegador mostre outro endereço.
export function FormCodigo({ next, erro }: { next: string; erro?: string }) {
  return (
    <form method="post" action="/api/verificar" className="auth-card campos">
      <input type="hidden" name="next" value={next} />
      <label>Código de 6 dígitos
        <input name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} required autoFocus
          placeholder="000000" style={{ fontSize: 22, letterSpacing: '.3em', textAlign: 'center' }} />
      </label>
      <button className="btn pri">Entrar</button>
      {erro && <p className="msg erro" role="alert">{erro === 'formato' ? 'Digite os 6 números que aparecem no aplicativo.' : 'Código incorreto ou vencido. Confira o aplicativo e digite o código que está aparecendo agora.'}</p>}
    </form>
  );
}
