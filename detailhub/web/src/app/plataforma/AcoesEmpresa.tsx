'use client';
import { useActionState, useEffect } from 'react';
import { editarEmpresa, excluirEmpresa, type EstadoEmpresa } from './actions';

type Props = { id: string; nome: string; slug: string; protegida: boolean };

// Botões Editar e Excluir na lista de empresas do painel.
export function AcoesEmpresa({ id, nome, slug, protegida }: Props) {
  const [ed, acaoEd, salvando] = useActionState<EstadoEmpresa, FormData>(editarEmpresa, {});
  const [ex, acaoEx, excluindo] = useActionState<EstadoEmpresa, FormData>(excluirEmpresa, {});
  const abrir = (qual: 'editar' | 'excluir') => (document.getElementById(`${qual}-${id}`) as HTMLDialogElement | null)?.showModal();
  const fechar = (qual: string) => (document.getElementById(`${qual}-${id}`) as HTMLDialogElement | null)?.close();
  useEffect(() => { if (ed.ok) fechar('editar'); }, [ed]);
  return (
    <>
      <button type="button" className="btn sm" onClick={() => abrir('editar')}>Editar</button>{' '}
      <button type="button" className="btn sm perigo" onClick={() => abrir('excluir')}>Excluir</button>

      <dialog id={`editar-${id}`} className="janela" aria-label={`Editar ${nome}`}>
        <form action={acaoEd} className="campos">
          <h3>Editar empresa</h3>
          <input type="hidden" name="empresa_id" value={id} /><input type="hidden" name="slug_atual" value={slug} />
          <label>Nome da empresa<input name="nome" defaultValue={nome} required minLength={2} maxLength={120} /></label>
          <label>Endereço<input name="slug" defaultValue={slug} required maxLength={60} readOnly={protegida} className="mono" /></label>
          <span className="faint" style={{ fontSize: 12.5 }}>{protegida ? 'O endereço desta empresa está ligado ao sistema dela e não muda.' : 'Só letras, números e traço. Links já enviados com o endereço antigo deixam de abrir.'}</span>
          {ed.erro && <p className="msg erro" role="alert">{ed.erro}</p>}
          <div className="janela-acoes">
            <button type="button" className="btn" onClick={() => fechar('editar')}>Cancelar</button>
            <button className="btn pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
          </div>
        </form>
      </dialog>

      <dialog id={`excluir-${id}`} className="janela" aria-label={`Excluir ${nome}`}>
        <form action={acaoEx} className="campos">
          <h3>Excluir {nome}?</h3>
          <input type="hidden" name="empresa_id" value={id} /><input type="hidden" name="slug" value={slug} />
          {protegida ? (
            <p className="muted">A {nome} tem sistema próprio e dados em uso, por isso não pode ser excluída. Se precisar tirar o acesso da equipe, use <b>Desativar</b> em Gerenciar.</p>
          ) : ex.ok ? (
            <p className="msg ok" role="status">{ex.ok}</p>
          ) : (
            <>
              <p className="muted">A empresa e os acessos da equipe dela são apagados. Só dá para excluir empresa que ainda não tem vendas, clientes ou contas salvas. Se já tiver, use <b>Desativar</b> em Gerenciar: os dados ficam guardados.</p>
              <label>Digite <b>{nome}</b> para confirmar<input name="confirmar" required autoComplete="off" /></label>
              {ex.erro && <p className="msg erro" role="alert">{ex.erro}</p>}
            </>
          )}
          <div className="janela-acoes">
            <button type="button" className="btn" onClick={() => fechar('excluir')}>{ex.ok || protegida ? 'Fechar' : 'Cancelar'}</button>
            {!protegida && !ex.ok && <button className="btn perigo" disabled={excluindo}>{excluindo ? 'Excluindo…' : 'Excluir empresa'}</button>}
          </div>
        </form>
      </dialog>
    </>
  );
}
