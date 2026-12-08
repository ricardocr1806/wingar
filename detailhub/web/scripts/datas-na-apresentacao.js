// Datas: escolher a data de lançamento (clicando na data do topo), alterar a data de um pagamento já confirmado
// e pagar contas com a data certa (vencimento, se já passou; senão a data de lançamento).
(function () {
  const real = () => window.DH_HOJE_REAL || HOJE;
  const guardar = (d) => { try { if (d && d !== real()) sessionStorage.setItem('dh_data_lancamento', d); else sessionStorage.removeItem('dh_data_lancamento'); } catch { /* */ } };

  ACT.dataLancamento = () => {
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('calendar')}</span><div><h2>Data de lançamento</h2><p class="muted">Para lançar vendas, pagamentos ou contas de outro dia. Vale só nesta aba, até você voltar para hoje ou fechar a aba.</p></div></div>
      <div class="fields"><div class="field"><label for="dl-lanc">Lançar com a data</label><input id="dl-lanc" type="date" value="${HOJE}" max="${real()}"></div></div>
      <div id="dl-err" class="cv-err" hidden></div>
      <div class="dlg-acts">${HOJE !== real() ? '<button class="btn" data-a="dataHoje">Voltar para hoje</button>' : '<button class="btn" data-a="dlgFechar">Cancelar</button>'}<button class="btn pri" data-a="dataUsar">Usar esta data</button></div>`);
  };
  ACT.dataUsar = () => {
    const d = $('#dl-lanc').value, err = $('#dl-err');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { err.textContent = 'Escolha uma data.'; err.hidden = false; return; }
    if (d > real()) { err.textContent = 'A data de lançamento não pode ser no futuro.'; err.hidden = false; return; }
    HOJE = d; guardar(d); fecharDlg(); render();
    toast(d === real() ? 'De volta para a data de hoje.' : `Lançando com a data ${fdate(d)}. Para voltar, clique em "Voltar para hoje".`, d === real() ? '' : 'warn');
  };
  ACT.dataHoje = () => { HOJE = real(); guardar(''); fecharDlg(); render(); toast('De volta para a data de hoje.'); };

  // pagamento já confirmado: alterar a data (e a forma) sem precisar estornar
  ACT.pagData = (a) => {
    const r = DB.find((x) => x.id === a.dataset.id), t = r.fin.titulos[+a.dataset.i];
    dialogo(`<div class="dlg-h"><span class="dlg-ic">${ico('calendar')}</span><div><span class="muted">Alterar data do pagamento</span><h2>${esc(r.cliente.nome)}</h2><p class="muted">${esc(t.desc)} · ${fmt(t.valor)} · vence ${fdate(t.venc)}</p></div></div>
      <div class="fields"><div class="field"><label for="dl-dt">Data do pagamento</label><input id="dl-dt" type="date" value="${t.dataRec || t.venc}" max="${real()}"></div>
        <div class="field"><label for="dl-fm">Forma recebida</label><select id="dl-fm">${FORMAS.map((f) => `<option ${f === t.forma ? 'selected' : ''}>${f}</option>`).join('')}</select></div></div>
      <div class="dlg-acts"><button class="btn" data-a="dlgFechar">Cancelar</button><button class="btn pri" data-a="pagDataSalvar" data-id="${r.id}" data-i="${a.dataset.i}">Salvar</button></div>`);
  };
  ACT.pagDataSalvar = (a) => {
    const r = DB.find((x) => x.id === a.dataset.id), t = r.fin.titulos[+a.dataset.i], d = $('#dl-dt').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Escolha a data do pagamento.', 'bad');
    Object.assign(t, { dataRec: d, forma: $('#dl-fm').value }); fecharDlg(); render(); toast(`Pagamento ajustado para ${fdate(d)}.`);
  };
})();
