// Dados de exemplo para APRESENTAR o sistema a uma empresa nova (só no link de visualização, sem login).
// Nada disso vai para o banco: o sistema de verdade da empresa continua limpo. Os números são fictícios,
// sempre os mesmos (gerador com semente fixa) e relativos à data de hoje, para a tela parecer em uso.
(function () {
  if (!window.DH_VITRINE || window.DH_ACESSO) return;
  let semente = 20261130;
  const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const pega = (a) => a[Math.floor(rnd() * a.length)];
  const entre = (a, b) => Math.round(a + rnd() * (b - a));

  // Catálogo de serviços (códigos compatíveis com a tela de demonstração de produtividade)
  CATALOGO.splice(1, CATALOGO.length - 1,
    { cod: '103', desc: 'PPF Full Gloss (carro inteiro)', valor: 17490, linha: 'servico', descricao: 'Película de proteção de pintura no carro todo, acabamento brilhante.' },
    { cod: '104', desc: 'PPF Full Fosco (carro inteiro)', valor: 21900, linha: 'servico', descricao: 'Película de proteção com acabamento fosco/satin.' },
    { cod: '121', desc: 'PPF Frontal (capô, para-choque, faróis)', valor: 6900, linha: 'servico', descricao: 'Proteção das áreas mais atingidas por pedras.' },
    { cod: '132', desc: 'Vitrificação de pintura', valor: 3200, linha: 'servico', descricao: 'Proteção cerâmica com brilho e repelência.' },
    { cod: '102', desc: 'Película Nano Cerâmica (vidros)', valor: 2400, linha: 'servico', descricao: 'Controle de calor e privacidade.' },
    { cod: '106', desc: 'Polimento técnico', valor: 1200, linha: 'servico', descricao: 'Correção de riscos e marcas.' },
    { cod: '112', desc: 'Higienização interna', valor: 650, linha: 'servico', descricao: 'Limpeza profunda de bancos e carpetes.' },
    { cod: '105', desc: 'Lavagem técnica', valor: 350, linha: 'servico', descricao: 'Lavagem detalhada com descontaminação.' },
    { cod: '160', desc: 'Película residencial (projeto)', valor: 5800, linha: 'servico', descricao: 'Controle solar para casas e escritórios.' });

  // Equipe e vendedores
  EQUIPE.splice(0, EQUIPE.length,
    { nome: 'Carlos Mendes', funcao: 'Responsável técnico', custo: 45 }, { nome: 'André Lima', funcao: 'Aplicador', custo: 38 },
    { nome: 'Bruno Rocha', funcao: 'Aplicador', custo: 36 }, { nome: 'Thiago Alves', funcao: 'Preparador', custo: 30 }, { nome: 'Paulo Henrique', funcao: 'Lavador', custo: 28 });
  if (typeof dhEquipe === 'function') dhEquipe();
  CONSULTORES.splice(0, CONSULTORES.length, 'Mariana Costa', 'Rafael Oliveira', 'Juliana Prado');

  const NOMES = ['Ricardo Almeida', 'Fernanda Ribeiro', 'Gustavo Martins', 'Patrícia Gomes', 'Eduardo Carvalho', 'Camila Duarte', 'Leonardo Freitas', 'Beatriz Nogueira',
    'Marcelo Teixeira', 'Aline Barros', 'Rodrigo Pires', 'Vanessa Moreira', 'Daniel Azevedo', 'Larissa Mendes', 'Felipe Cardoso', 'Renata Lopes', 'Gabriel Monteiro',
    'Tatiana Rezende', 'Henrique Dias', 'Natália Campos', 'Otávio Pacheco', 'Sabrina Fontes', 'Vinícius Araújo', 'Luciana Peixoto', 'Fábio Correia', 'Isabela Rangel',
    'Alexandre Vieira', 'Priscila Mota', 'Sérgio Batista', 'Juliana Farias', 'Mateus Cunha', 'Carolina Siqueira', 'Roberto Antunes', 'Débora Fagundes', 'Diego Brandão',
    'Elaine Couto', 'Fernando Paiva', 'Giovana Lacerda', 'Hugo Sampaio', 'Ingrid Tavares'];
  const CARROS = ['BMW X5', 'Porsche Macan', 'Volvo XC60', 'Toyota Corolla Cross', 'Jeep Compass', 'Audi Q5', 'Mercedes GLC 300', 'BYD Song Plus', 'Honda Civic',
    'Range Rover Evoque', 'Tesla Model Y', 'Volkswagen Nivus', 'Toyota Hilux', 'Porsche 911', 'BMW 320i', 'Audi A4', 'Jeep Commander', 'BYD Seal'];
  const CORES = ['Preto', 'Branco', 'Cinza', 'Prata', 'Azul', 'Vermelho'];
  const placa = () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[entre(0, 22)] + 'QRSTUVWXYZ'[entre(0, 9)] + 'BCDFGHJK'[entre(0, 7)] + entre(1, 9) + 'ABCDEFGHJ'[entre(0, 8)] + entre(10, 99);
  const PACOTES = [[['103'], 2], [['104'], 1], [['121'], 4], [['121', '132'], 3], [['132'], 4], [['102'], 4], [['132', '102'], 2], [['106', '132'], 2], [['112', '105'], 2]];
  const sorteiaPacote = () => { const p = PACOTES.flatMap(([c, w]) => Array(w).fill(c)); return pega(p); };
  const MOTIVOS_P = ['Preço', 'Fechou com concorrente', 'Desistiu do serviço', 'Sem retorno do cliente', 'Prazo de entrega'];
  const ORIG = ['Instagram', 'Google', 'Indicação', 'Cliente de carteira', 'Lead', 'Parceiro', 'Fachada'];

  const clientes = NOMES.map((nome, i) => ({ id: 'CD' + String(i + 1).padStart(3, '0'), nome, tel: `(11) 9${entre(1000, 9999)}-${entre(1000, 9999)}`, email: nome.split(' ')[0].toLowerCase() + '@email.com', cpf: '', nasc: '', end: '',
    veiculos: [{ modelo: pega(CARROS), placa: placa(), ano: String(entre(2019, 2026)), cor: pega(CORES), chassi: '' }] }));

  DB.splice(0, DB.length);
  let n = 0;
  const hojeMes = HOJE.slice(0, 7);
  for (let m = -5; m <= 0; m++) {
    const mes = addMes(hojeMes + '-01', m).slice(0, 7), dias = m === 0 ? +HOJE.slice(8, 10) : 28;
    const qtd = m === 0 ? 22 : entre(11, 15);
    for (let k = 0; k < qtd; k++) {
      const data = `${mes}-${String(entre(1, Math.max(1, dias))).padStart(2, '0')}`, c = clientes[(n * 7 + k) % clientes.length];
      const home = rnd() < 0.08, sorte = rnd();
      const status = m < 0 ? (sorte < 0.62 ? 'Ganho' : sorte < 0.9 ? 'Perdido' : 'Andamento') : (sorte < 0.62 ? 'Ganho' : sorte < 0.76 ? 'Perdido' : 'Andamento');
      const r = mk({ id: 'D' + String(++n).padStart(3, '0'), data, inicio: addMes(data, 0), consultor: pega(CONSULTORES), origem: pega(ORIG), funil: home ? 'Funil Home' : 'Funil de Carros',
        linha: home ? 'home' : 'servico', status, etapa: status === 'Ganho' ? 'Fechamento' : status === 'Perdido' ? pega(['Tratativa', 'Potencial de compra', 'Follow-up']) : pega(['1º Contato', 'Tratativa', 'Potencial de compra', 'Follow-up']) });
      r.cliente = c; r.veiculo = c.veiculos[0];
      r.servicos = home ? [sv('160')] : sorteiaPacote().map((cod) => sv(cod));
      if (rnd() < 0.3) r.desconto = Math.round(subtotal(r) * pega([0.03, 0.05, 0.08]) / 10) * 10;
      if (status === 'Perdido') r.motivo = pega(MOTIVOS_P);
      if (home) r.home = Object.assign(r.home, { tipo: pega(['Casa', 'Apartamento', 'Escritório']), endereco: 'Rua das Palmeiras, ' + entre(10, 900), cidade: 'São Paulo - SP', area: String(entre(12, 60)) + ' m²', instalacao: dhSomaDia(data, entre(3, 10)) });
      if (status === 'Ganho') {
        const ent = Math.round(total(r) * pega([0, 0.3, 0.5]) / 10) * 10;
        Object.assign(r.pag, { entrada: ent, formaEntrada: 'PIX', dataEntrada: data, entradaPaga: ent > 0, formaSaldo: pega(['PIX', 'Cartão de crédito', 'PIX']), parcelas: 1, quando: 'retirada' });
        r.ag = { entrada: dhSomaDia(data, entre(0, 3)), saida: dhSomaDia(data, entre(4, 8)) };
        if (home) { r.fin = { titulos: gerarTitulos(r), conf: { valores: true, forma: true }, liberado: m < 0, nota: '' }; }
        else {
          gerarOS(r, 1000 + n);
          const fechada = m < 0 || rnd() < 0.3;
          if (!fechada) r.ag = { entrada: dhSomaDia(HOJE, -entre(0, 4)), saida: dhSomaDia(HOJE, entre(1, 6)) };
          r.op.etapa = fechada ? 'entregue' : pega(['agendado', 'aguardando', 'corte', 'lavagem', 'aplicacao', 'aplicacao', 'finalizacao', 'pronto']);
          r.op.tecnico = pega(TECNICOS);
          r.fin.liberado = fechada || r.op.etapa === 'pronto';
          r.fin.conf = { valores: fechada, forma: fechada };
        }
        if (m < 0 || (r.fin && r.fin.liberado)) r.fin.titulos.forEach((t) => { t.recebido = true; t.dataRec = t.venc <= HOJE ? t.venc : HOJE; });
      }
      DB.push(r);
    }
  }
  DB.sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));

  // Contas a pagar (6 meses)
  PAGAR.splice(0, PAGAR.length);
  let pid = 0;
  const conta = (desc, forn, cat, venc, valor) => PAGAR.push({ id: 'pd' + (++pid), desc, forn, cat, venc, valor: Math.round(valor * 100) / 100, pago: venc < HOJE, pagoEm: venc < HOJE ? venc : null, origem: 'Exemplo' });
  for (let m = -5; m <= 0; m++) {
    const mes = addMes(hojeMes + '-01', m).slice(0, 7);
    const vendasMes = DB.filter((r) => r.status === 'Ganho' && r.data.startsWith(mes)).reduce((t, r) => t + total(r), 0);
    conta('Aluguel do galpão', 'Imobiliária Central', 'Escritório Central', mes + '-05', 6500);
    conta('Contabilidade', 'Escritório Contábil', 'Escritório Central', mes + '-10', 890);
    conta('Energia elétrica', 'Enel', 'Escritório Central', mes + '-12', 620 + entre(0, 180));
    conta('Pró-labore', 'Sócios', 'Diretoria', mes + '-05', 9000);
    conta('Folha da operação', 'Equipe técnica', 'Operacional', mes + '-06', 14800);
    conta('Produtos de lavagem e vitrificação', 'Distribuidora Auto Care', 'Operacional', mes + '-15', 1400 + entre(0, 600));
    conta('Bobinas de PPF', 'Fornecedor de películas', 'CMV', mes + '-08', Math.max(4000, vendasMes * 0.22));
    conta('Películas para vidros', 'Fornecedor de películas', 'CMV', mes + '-18', 1200 + entre(0, 900));
    conta('Anúncios Instagram', 'Meta', 'Marketing', mes + '-03', 2500);
    conta('Anúncios Google', 'Google', 'Marketing', mes + '-03', 1800);
    conta('Comissão de vendas', 'Vendedores', 'Comercial', mes + '-25', vendasMes * 0.03);
    conta('Fatura do cartão', 'Banco', 'Cartão de Crédito', mes + '-20', 900 + entre(0, 700));
  }

  // Caixa da empresa, custos do dia a dia e estoque (exemplo)
  if (window.DHX) {
    const X = window.DHX, ini = addMes(hojeMes + '-01', -2).slice(0, 10);
    X.caixa.KD1 = { tipo: 'conta', nome: 'Conta PJ', banco: 'Itaú', categoria: 'Conta PJ', saldoInicial: 48500, dataInicial: ini };
    X.caixa.KD2 = { tipo: 'conta', nome: 'Caixa da loja', banco: 'Dinheiro em espécie', categoria: 'Caixa físico (dinheiro)', saldoInicial: 1200, dataInicial: ini };
    const mov = (id, d, sentido, conta, valor, categoria, descricao, contaDestino) => { if (d <= HOJE) X.caixa[id] = { tipo: 'mov', sentido, conta, valor, data: d, categoria, descricao, ...(contaDestino ? { contaDestino } : {}) }; };
    for (let m = -2; m <= 0; m++) {
      const mes = addMes(hojeMes + '-01', m).slice(0, 7);
      mov('MD' + m + 'a', mes + '-04', 'saida', 'KD1', 1000, 'CMV', 'Entrada de um rolo de PPF');
      mov('MD' + m + 'b', mes + '-09', 'entrada', 'KD1', 18000 + entre(0, 6000), 'Venda recebida', 'Recebimentos da semana');
      mov('MD' + m + 'c', mes + '-11', 'transf', 'KD1', 500, '', 'Reforço do caixa da loja', 'KD2');
      mov('MD' + m + 'd', mes + '-14', 'saida', 'KD1', 3500, 'Diretoria', 'Retirada dos sócios');
      const cats = [['Alimentação e copa', 'Café, água e copos', 25, 70], ['Limpeza e higiene', 'Panos e detergente', 30, 90], ['Combustível e transporte', 'Gasolina do carro da loja', 80, 160], ['Produtos e insumos', 'Fita e estilete', 20, 60], ['Ferramentas e manutenção', 'Lâminas e espátulas', 40, 120]];
      for (let k = 0; k < 14; k++) { const d = mes + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0'); if (d > HOJE) continue; const [categoria, descricao, a, b] = pega(cats);
        X.variaveis['VD' + m + k] = { data: d, valor: entre(a, b) + (m === 0 ? entre(0, 20) : 0), descricao, categoria, forma: pega(['PIX', 'Dinheiro', 'Cartão de débito']), conta: rnd() < 0.5 ? 'KD2' : '' }; }
    }
    const item = (id, nome, categoria, qtd, unidade, custo, d) => { X.estoque[id] = { tipo: 'item', nome, categoria, qtd, unidade, custo, fornecedor: 'Fornecedor de películas', dataCompra: d, minimo: 15 }; };
    item('ED1', 'Bobina PPF Gloss 1,52 x 15 m', 'Bobina PPF', 15, 'm', 8900, ini);
    item('ED2', 'Bobina PPF Fosco 1,52 x 15 m', 'Bobina PPF', 15, 'm', 9800, addMes(ini, 1).slice(0, 10));
    item('ED3', 'Película nano cerâmica 0,75 x 30 m', 'Película de vidro', 30, 'm', 2400, ini);
    item('ED4', 'Shampoo automotivo 5 L', 'Produto químico', 5, 'L', 180, ini);
    const fins = ['Aplicado em serviço', 'Aplicado em serviço', 'Aplicado em serviço', 'Aplicado em serviço', 'Sobra / retalho descartado', 'Erro de aplicação (refazer)', 'Teste ou treinamento'];
    const usado = { ED1: 0, ED2: 0, ED3: 0, ED4: 0 }, lim = { ED1: 12.5, ED2: 6, ED3: 18, ED4: 4.2 };
    for (let k = 0; k < 40; k++) {
      const id = pega(['ED1', 'ED1', 'ED2', 'ED3', 'ED4']), d = dhSomaDia(HOJE, -entre(0, 40)), q = id === 'ED4' ? 0.2 : id === 'ED3' ? 0.9 : pega([0.5, 0.75, 1, 1.5]);
      if (usado[id] + q > lim[id] || d < X.estoque[id].dataCompra) continue;
      usado[id] += q;
      X.estoque['UD' + k] = { tipo: 'uso', item: id, qtd: q, data: d, finalidade: pega(fins), os: '', quem: pega(TECNICOS.length ? TECNICOS : ['Equipe']), obs: '' };
    }
  }

  // Metas mensais
  S.metaPadrao = { servico: 110000, home: 12000 };
  S.f.periodo = hojeMes;
  render();
})();
