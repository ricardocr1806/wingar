'use client';
import { useActionState, useRef, useState, useTransition } from 'react';
import { convidarDono, removerDono, type EstadoDono } from './actions';

type Dono = { user_id: string; email: string; nome: string; duas_etapas: boolean; desde: string; sou_eu: boolean };

export function Donos({ donos }: { donos: Dono[] }) {
  const [e, acao, gerando] = useActionState<EstadoDono, FormData>(convidarDono, {});
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [removendo, start] = useTransition();
  const ref = useRef<HTMLInputElement>(null);
  const texto = e.link ? `Convite para ser dono reserva do DetailHub (uso único, vale 7 dias). Entre com o e-mail ${e.email}: ${e.link}` : '';
  return (
    <div className="campos">
      <div className="mx-wrap"><table className="lista">
        <thead><tr><th>Dono</th><th>Duas etapas</th><th>Desde</th><th /></tr></thead>
        <tbody>{donos.map((d) => (
          <tr key={d.user_id}>
            <td><b>{d.nome}</b>{d.sou_eu && <span className="faint"> (você)</span>}<div className="faint" style={{ fontSize: 12.5 }}>{d.email}</div></td>
            <td>{d.duas_etapas ? <span className="chip ok">Ativa</span> : <span className="chip bad">Pendente</span>}</td>
            <td>{new Date(d.desde).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td>
            <td style={{ textAlign: 'right' }}>{!d.sou_eu && <button className="btn sm" disabled={removendo} onClick={() => { if (confirm(`Remover ${d.nome} dos donos da plataforma?`)) start(async () => { const r = await removerDono(d.user_id); setAviso(r.erro ?? `${d.nome} não é mais dono.`); }); }}>Remover</button>}</td>
          </tr>))}</tbody>
      </table></div>
      {aviso && <p className="msg" role="status" style={{ margin: 0 }}>{aviso}</p>}
      <form action={acao} className="linha" onSubmit={() => setCopiado(false)}>
        <label>E-mail do dono reserva<input name="email" type="email" required placeholder="email@exemplo.com" /></label>
        <button className="btn pri" disabled={gerando}>{gerando ? 'Gerando…' : 'Gerar convite de dono'}</button>
      </form>
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Só quem entrar com esse e-mail consegue usar o convite (uma vez, em até 7 dias). Antes de ter os poderes de dono, a pessoa precisa ativar a verificação em duas etapas.</p>
      {e.erro && <p className="msg erro" role="alert">{e.erro}</p>}
      {e.link && (
        <div className="msg ok" role="status">Convite gerado para <b>{e.email}</b>:
          <div className="copiar" style={{ marginTop: 8 }}>
            <input ref={ref} readOnly value={e.link} onFocus={(ev) => ev.currentTarget.select()} aria-label="Convite de dono" />
            <button type="button" className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(e.link!); setCopiado(true); } catch { ref.current?.select(); } }}>{copiado ? 'Copiado' : 'Copiar'}</button>
            <a className="btn sm" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>)}
    </div>
  );
}
