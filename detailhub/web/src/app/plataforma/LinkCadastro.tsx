'use client';
import { useActionState, useRef, useState } from 'react';
import { gerarLinkCadastro, type EstadoLink } from './links';

// Botão na lista de empresas: gera o link para o cliente criar a conta de administrador, com Copiar e WhatsApp.
export function LinkCadastro({ empresaId, slug, nome }: { empresaId: string; slug: string; nome: string }) {
  const [e, acao, gerando] = useActionState<EstadoLink, FormData>(gerarLinkCadastro, {});
  const [copiado, setCopiado] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const texto = e.link ? `Olá! Segue o link para você criar o seu acesso ao sistema da ${nome} (DetailHub): ${e.link}\nO link vale por 7 dias e só pode ser usado uma vez.` : '';
  return (
    <div className="cadastro">
      <form action={acao} style={{ display: 'inline' }} onSubmit={() => setCopiado(false)}>
        <input type="hidden" name="empresa_id" value={empresaId} /><input type="hidden" name="slug" value={slug} />
        <button className="btn sm" disabled={gerando} title="Gera um link para o cliente criar a conta de administrador. Vale 7 dias, uso único; gerar outro substitui o anterior.">
          {gerando ? 'Gerando…' : e.link ? 'Gerar outro' : 'Link de cadastro'}
        </button>
      </form>
      {e.erro && <p className="msg erro" role="alert" style={{ marginTop: 8, whiteSpace: 'normal' }}>{e.erro}</p>}
      {e.link && (
        <div className="msg ok" role="status" style={{ marginTop: 8, whiteSpace: 'normal', minWidth: 300 }}>
          Mande para o responsável da {nome}. Vale 7 dias e só pode ser usado uma vez.
          <div className="copiar" style={{ marginTop: 8 }}>
            <input ref={ref} readOnly value={e.link} onFocus={(ev) => ev.currentTarget.select()} aria-label="Link de cadastro" />
            <button type="button" className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(e.link!); setCopiado(true); } catch { ref.current?.select(); } }}>{copiado ? 'Copiado' : 'Copiar'}</button>
            <a className="btn sm" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
      )}
    </div>
  );
}
