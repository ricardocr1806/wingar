-- Testes de segurança da base de acesso.
-- Cada bloco entra como uma pessoa diferente e confere o que ela consegue ver ou fazer.
\set QUIET on
create schema teste;
grant usage on schema teste to anon, authenticated;
create function teste.ok(c boolean, msg text) returns void language plpgsql as $$
begin
  if c is not true then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok   %', msg;
end $$;
create function teste.erro(cmd text, msg text) returns void language plpgsql as $$
begin
  begin execute cmd;
  exception when others then raise notice 'ok   % (bloqueado: %)', msg, sqlerrm; return; end;
  raise exception 'FALHOU (deveria ter sido bloqueado): %', msg;
end $$;
create function teste.linhas(cmd text) returns bigint language plpgsql as $$
declare n bigint; begin execute cmd; get diagnostics n = row_count; return n; end $$;
grant execute on all functions in schema teste to anon, authenticated;

-- pessoas
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d0d0', 'dono@detailhub.com.br'),
  ('00000000-0000-0000-0000-0000000000a1', 'admin@wingard.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'financeiro@wingard.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@wingard.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'assistente@wingard.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'admin@outra.test'),
  ('00000000-0000-0000-0000-0000000000ff', 'curioso@qualquer.test');
insert into public.plataforma_admins (user_id) values ('00000000-0000-0000-0000-00000000d0d0');
-- todo dono precisa das duas etapas: nos testes, o dono tem autenticador e a sessão já passou pelo código
insert into auth.mfa_factors (user_id, status) values ('00000000-0000-0000-0000-00000000d0d0', 'verified');
select set_config('request.jwt.claims', '{"aal":"aal2"}', false);
\set dono      '00000000-0000-0000-0000-00000000d0d0'
\set adm_a     '00000000-0000-0000-0000-0000000000a1'
\set fin_a     '00000000-0000-0000-0000-0000000000a2'
\set vend_a    '00000000-0000-0000-0000-0000000000a3'
\set assist_a  '00000000-0000-0000-0000-0000000000a4'
\set adm_b     '00000000-0000-0000-0000-0000000000b1'
\set curioso   '00000000-0000-0000-0000-0000000000ff'

select teste.ok((select count(*) from public.perfis) = 7, 'perfil criado sozinho para cada cadastro');

-- ============ dono da plataforma cria as empresas
select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select public.criar_empresa('Wingard Proteção Automotiva', 'wingard') as emp_a \gset
select public.criar_empresa('Outra Estética', 'outra') as emp_b \gset
select id as cargo_adm_a from public.cargos where empresa_id = :'emp_a' and nivel = 'admin_empresa' \gset
select id as cargo_adm_b from public.cargos where empresa_id = :'emp_b' and nivel = 'admin_empresa' \gset
select public.criar_convite(:'emp_a', 'Admin@Wingard.test ', :'cargo_adm_a') as conv_adm_a \gset
select public.criar_convite(:'emp_b', 'admin@outra.test', :'cargo_adm_b') as conv_adm_b \gset
select teste.ok((select count(*) from public.convites where token_hash = :'conv_adm_a') = 0, 'o código do convite não fica salvo no banco, só o hash');

-- ============ administradores aceitam os convites
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok(public.aceitar_convite(:'conv_adm_a') = :'emp_a'::uuid, 'administrador da Wingard aceitou o convite');
select teste.erro(format('select public.aceitar_convite(%L)', :'conv_adm_a'), 'convite não pode ser usado duas vezes');
select teste.erro(format('select public.aceitar_convite(%L)', :'conv_adm_b'), 'convite enviado para outro e-mail não funciona');
select teste.erro(format('select public.aceitar_convite(%L)', 'codigo-inventado'), 'convite inventado não funciona');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select public.aceitar_convite(:'conv_adm_b');

-- ============ administrador da Wingard monta a equipe
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.cargos (empresa_id, nome, nivel, pai_id) values (:'emp_a', 'Gerente financeiro', 'admin_area', :'cargo_adm_a') returning id as cargo_fin \gset
insert into public.cargos (empresa_id, nome, nivel, pai_id) values (:'emp_a', 'Vendedor', 'equipe', :'cargo_adm_a') returning id as cargo_vend \gset
insert into public.cargo_permissoes (cargo_id, empresa_id, modulo, acao)
  select :'cargo_fin', :'emp_a', m, a from (values ('financeiro','ver'),('financeiro','editar'),('financeiro','excluir'),('financeiro','aprovar'),('financeiro','exportar'),
                                                    ('comercial','ver'),('operacional','ver'),('equipe','ver'),('equipe','editar')) v(m, a);
insert into public.cargo_permissoes (cargo_id, empresa_id, modulo, acao) values (:'cargo_vend', :'emp_a', 'comercial', 'ver'), (:'cargo_vend', :'emp_a', 'comercial', 'editar');
select public.criar_convite(:'emp_a', 'financeiro@wingard.test', :'cargo_fin') as conv_fin \gset
select public.criar_convite(:'emp_a', 'vendedor@wingard.test', :'cargo_vend', 'proprios') as conv_vend \gset
select teste.erro(format('select public.criar_convite(%L, %L, %L)', :'emp_a', 'outro@x.test', :'cargo_adm_a'), 'administrador da empresa não convida outro administrador (só o dono da plataforma)');
select teste.ok(teste.linhas(format('delete from public.cargo_permissoes where cargo_id = %L', :'cargo_adm_a')) = 0, 'administrador da empresa não altera as próprias permissões de administrador');
select teste.erro(format('update public.cargos set nivel = %L where id = %L', 'admin_area', :'cargo_vend'), 'ninguém muda o nível de um cargo, só o dono da plataforma');

reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select public.aceitar_convite(:'conv_fin');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select public.aceitar_convite(:'conv_vend');

-- ============ isolamento entre empresas
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.empresas) = 1, 'administrador da Outra Estética só enxerga a própria empresa');
select teste.ok((select count(*) from public.empresas where id = :'emp_a') = 0, 'Outra Estética não vê a Wingard');
select teste.ok((select count(*) from public.cargos where empresa_id = :'emp_a') = 0, 'Outra Estética não vê os cargos da Wingard');
select teste.ok((select count(*) from public.membros where empresa_id = :'emp_a') = 0, 'Outra Estética não vê a equipe da Wingard');
select teste.ok((select count(*) from public.perfis where email like '%wingard%') = 0, 'Outra Estética não vê nome nem e-mail de quem trabalha na Wingard');
select teste.ok((select count(*) from public.auditoria where empresa_id = :'emp_a') = 0, 'Outra Estética não vê o histórico da Wingard');
select teste.ok(not public.tem_permissao(:'emp_a', 'comercial', 'ver'), 'administrador de outra empresa não tem permissão nenhuma na Wingard');
select teste.erro(format('insert into public.cargos (empresa_id, nome, nivel, pai_id) values (%L, %L, %L, %L)', :'emp_a', 'Infiltrado', 'equipe', :'cargo_adm_b'), 'não dá para criar cargo na empresa dos outros');
select teste.ok(teste.linhas(format('update public.empresas set nome = %L where id = %L', 'Hackeada', :'emp_a')) = 0, 'não dá para alterar a empresa dos outros');

reset role; select set_config('request.jwt.claim.sub', :'curioso', false); set role authenticated;
select teste.ok((select count(*) from public.empresas) = 0, 'quem criou conta sem convite não vê empresa nenhuma');
select teste.ok((select count(*) from public.cargos) + (select count(*) from public.membros) + (select count(*) from public.perfis where user_id <> auth.uid()) = 0, 'quem não tem convite não vê cargos, equipe nem outras pessoas');
select teste.erro($$select public.criar_empresa('Pirata', 'pirata')$$, 'só o dono da plataforma cria empresas');

reset role; set role anon;
select teste.erro('select count(*) from public.empresas', 'visitante sem login não lê nada');
reset role;

-- ============ vendedor: só o Comercial
select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok(public.tem_permissao(:'emp_a', 'comercial', 'editar'), 'vendedor pode criar e editar no Comercial');
select teste.ok(not public.tem_permissao(:'emp_a', 'financeiro', 'ver'), 'vendedor não vê o Financeiro');
select teste.ok(not public.tem_permissao(:'emp_a', 'operacional', 'ver'), 'vendedor não vê o Operacional');
select teste.ok((select count(*) from public.minhas_permissoes(:'emp_a')) = 2, 'menu do vendedor mostra só o que ele pode usar');
select teste.ok((select escopo from public.membros where user_id = auth.uid()) = 'proprios', 'vendedor configurado para ver só os próprios atendimentos');
select teste.erro(format('insert into public.cargos (empresa_id, nome, nivel, pai_id) values (%L, %L, %L, %L)', :'emp_a', 'Chefe', 'equipe', :'cargo_adm_a'), 'vendedor não cria cargos');
select teste.ok(teste.linhas(format('update public.membros set cargo_id = %L where user_id = auth.uid()', :'cargo_fin')) = 0, 'vendedor não se promove sozinho');
select teste.ok((select count(*) from public.auditoria) = 0, 'vendedor não lê o histórico de alterações');

-- ============ gerente financeiro: administra só a área dele
reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select teste.ok(public.tem_permissao(:'emp_a', 'financeiro', 'aprovar'), 'gerente financeiro aprova no Financeiro');
select teste.ok(not public.tem_permissao(:'emp_a', 'comercial', 'editar'), 'gerente financeiro só vê o Comercial, não edita');
select teste.erro(format('select public.criar_convite(%L, %L, %L)', :'emp_a', 'novo@x.test', :'cargo_vend'), 'gerente financeiro não convida vendedor (o cargo tem permissão que ele não tem)');
insert into public.cargos (empresa_id, nome, nivel, pai_id) values (:'emp_a', 'Assistente financeiro', 'equipe', :'cargo_fin') returning id as cargo_assist \gset
insert into public.cargo_permissoes (cargo_id, empresa_id, modulo, acao) values (:'cargo_assist', :'emp_a', 'financeiro', 'ver'), (:'cargo_assist', :'emp_a', 'financeiro', 'editar');
select teste.ok(true, 'gerente financeiro criou o cargo de Assistente financeiro');
select teste.erro(format('insert into public.cargo_permissoes (cargo_id, empresa_id, modulo, acao) values (%L, %L, %L, %L)', :'cargo_assist', :'emp_a', 'comercial', 'editar'), 'gerente financeiro não libera o que não tem (editar no Comercial)');
select public.criar_convite(:'emp_a', 'assistente@wingard.test', :'cargo_assist') as conv_assist \gset
select teste.ok(teste.linhas(format('update public.membros set cargo_id = %L where user_id = auth.uid()', :'cargo_adm_a')) = 0, 'gerente financeiro não muda o próprio cargo');
select teste.ok((select count(*) from public.auditoria where empresa_id = :'emp_a') > 0, 'gerente financeiro vê o histórico da Wingard');

reset role; select set_config('request.jwt.claim.sub', :'assist_a', false); set role authenticated;
select public.aceitar_convite(:'conv_assist');
select teste.ok(public.tem_permissao(:'emp_a', 'financeiro', 'editar'), 'assistente financeiro entrou e edita no Financeiro');

-- ============ tirar permissão de cima tira de todos abaixo
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
delete from public.cargo_permissoes where cargo_id = :'cargo_fin' and modulo = 'financeiro' and acao = 'editar';
reset role; select set_config('request.jwt.claim.sub', :'assist_a', false); set role authenticated;
select teste.ok(not public.tem_permissao(:'emp_a', 'financeiro', 'editar'), 'administrador tirou "editar" do gerente financeiro e o assistente perdeu junto');
select teste.ok(public.tem_permissao(:'emp_a', 'financeiro', 'ver'), 'assistente continua vendo o Financeiro');

-- ============ teto da empresa definido pelo dono da plataforma
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
delete from public.empresa_teto where empresa_id = :'emp_a' and modulo = 'financeiro' and acao = 'excluir';
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok(not public.tem_permissao(:'emp_a', 'financeiro', 'excluir'), 'dono da plataforma tirou "excluir" do Financeiro: nem o administrador da Wingard tem mais');
select teste.ok(public.tem_permissao(:'emp_a', 'financeiro', 'ver'), 'o resto do Financeiro continua liberado');
select teste.erro(format('insert into public.empresa_teto values (%L, %L, %L)', :'emp_a', 'financeiro', 'excluir'), 'administrador da empresa não aumenta o próprio teto');
select teste.ok((select count(*) from public.auditoria where tabela = 'empresa_teto' and acao = 'delete') = 1, 'a mudança de teto ficou registrada no histórico');

-- ============ empresa desativada (ex.: falta de pagamento)
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
update public.empresas set ativa = false where id = :'emp_a';
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.empresas) = 0 and not public.tem_permissao(:'emp_a', 'comercial', 'ver'), 'empresa desativada: a equipe perde o acesso na hora');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select teste.ok((select count(*) from public.empresas) = 2, 'dono da plataforma continua vendo todas as empresas');
reset role;

-- ============ acesso direto (tela "crie sua senha")
select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select public.criar_convite(:'emp_a', 'Novo@Wingard.test', :'cargo_vend', 'todos', 'Pessoa Nova') as conv_novo \gset
select public.criar_convite(:'emp_a', 'novo@wingard.test', :'cargo_vend', 'todos', 'Pessoa Nova') as conv_novo2 \gset
select teste.ok((select count(*) from public.convites where email = 'novo@wingard.test' and aceito_em is null) = 1, 'convidar de novo o mesmo e-mail substitui o convite antigo');
reset role; set role anon;
select teste.ok((select empresa from public.ver_convite(:'conv_novo2')) = 'Wingard Proteção Automotiva', 'quem tem o link vê para qual empresa é o acesso, mesmo sem login');
select teste.ok((select count(*) from public.ver_convite('codigo-inventado')) = 0, 'código inventado não mostra nada');
select teste.ok((select conta_ativa from public.ver_convite(:'conv_fin')) = false, 'conta sem senha aparece como não ativada');
select teste.erro($$select * from public.usuario_por_email('admin@wingard.test')$$, 'visitante não consegue procurar contas por e-mail');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.erro($$select * from public.usuario_por_email('admin@wingard.test')$$, 'usuário logado também não procura contas por e-mail (só o servidor)');
reset role;

-- ============ painel do dono
select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select teste.ok((select count(*) from public.resumo_empresas()) = 2, 'dono vê o resumo de todas as empresas no painel');
select teste.ok((select usuarios from public.resumo_empresas() where slug = 'wingard') = 4, 'painel conta os usuários da Wingard');
select teste.ok((select count(*) from public.usuarios_da_empresa(:'emp_a')) = 4, 'dono vê a lista de usuários da Wingard');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.erro('select * from public.resumo_empresas()', 'administrador de empresa não vê o painel da plataforma');
select teste.erro(format('select * from public.usuarios_da_empresa(%L)', :'emp_a'), 'administrador de outra empresa não vê os usuários da Wingard');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.erro(format('select * from public.usuarios_da_empresa(%L)', :'emp_a'), 'vendedor não vê a lista de usuários (sem permissão de equipe)');
reset role;

-- ============ links para o cliente
select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
update public.empresas set ativa = true where slug = 'wingard';
select public.criar_link_visualizacao(:'emp_a', 7) as link_ver \gset
select public.criar_convite(:'emp_a', null, :'cargo_adm_a') as conv_aberto \gset
reset role; set role anon;
select teste.ok(public.abrir_link_visualizacao(:'link_ver') = 'wingard', 'link de visualização abre a Wingard sem login');
select teste.ok(public.abrir_link_visualizacao('inventado') is null, 'link inventado não abre nada');
select teste.erro('select count(*) from public.links_visualizacao', 'visitante não lista os links');
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok((select count(*) from public.links_visualizacao) = 0, 'administrador da empresa não vê os links do dono');
select teste.erro(format('select public.criar_link_visualizacao(%L)', :'emp_a'), 'administrador da empresa não cria link de visualização');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
update public.links_visualizacao set ativo = false;
reset role; set role anon;
select teste.ok(public.abrir_link_visualizacao(:'link_ver') is null, 'link desativado pelo dono para de funcionar');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'novo.admin@wingard.test');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false); set role authenticated;
select teste.ok(public.aceitar_convite(:'conv_aberto') = :'emp_a'::uuid, 'convite aberto: quem abriu virou administrador da Wingard');
select teste.ok(public.tem_permissao(:'emp_a', 'equipe', 'editar'), 'o novo administrador já pode montar a equipe');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c2', 'outro@x.test');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false); set role authenticated;
select teste.erro(format('select public.aceitar_convite(%L)', :'conv_aberto'), 'convite aberto só pode ser usado uma vez');
reset role;

-- ============ limite de pessoas e áreas padrão
select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select public.criar_empresa('Quantum Estética', 'quantum') as emp_q \gset
select teste.ok((select count(*) from public.cargos where empresa_id = :'emp_q') = 4, 'empresa nova já nasce com Administrador, Financeiro, Comercial e Operacional');
update public.empresas set limite_usuarios = 2 where id = :'emp_q';
select id as cargo_com_q from public.cargos where empresa_id = :'emp_q' and nome = 'Comercial' \gset
select id as cargo_adm_q from public.cargos where empresa_id = :'emp_q' and nivel = 'admin_empresa' \gset
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'adm@quantum.test');
insert into public.membros (empresa_id, user_id, cargo_id) values (:'emp_q', '00000000-0000-0000-0000-0000000000d1', :'cargo_adm_q');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false); set role authenticated;
select public.criar_convite(:'emp_q', 'a@quantum.test', :'cargo_com_q');
select public.criar_convite(:'emp_q', 'b@quantum.test', :'cargo_com_q');
select teste.ok((select livres from public.vagas_da_empresa(:'emp_q')) = 0, 'contador de vagas: 2 de 2 usadas');
select teste.erro(format('select public.criar_convite(%L, %L, %L)', :'emp_q', 'c@quantum.test', :'cargo_com_q'), 'administrador não passa do limite de pessoas do plano');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select teste.ok(public.criar_convite(:'emp_q', 'outro.adm@quantum.test', :'cargo_adm_q') is not null, 'administradores não contam no limite (o dono adiciona mesmo com as vagas cheias)');
reset role;

-- ============ contas a pagar
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
update public.empresas set ativa = true;
insert into public.empresa_teto values (:'emp_a', 'financeiro', 'excluir') on conflict do nothing;
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.contas_pagar (empresa_id, descricao, fornecedor, centro_custo, vencimento, valor) values (:'emp_a', 'Rolo PPF', 'Fornecedor X', 'CMV', current_date, 1500) returning id as conta_a \gset
select teste.ok((select count(*) from public.contas_pagar) = 1, 'administrador lança conta a pagar');
update public.contas_pagar set pago = true where id = :'conta_a';
select teste.ok((select pago_em from public.contas_pagar where id = :'conta_a') = current_date, 'marcar como paga grava a data do pagamento');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.contas_pagar) = 0, 'vendedor não vê contas a pagar');
select teste.erro(format('insert into public.contas_pagar (empresa_id, descricao, centro_custo, vencimento, valor) values (%L, %L, %L, current_date, 10)', :'emp_a', 'x', 'CMV'), 'vendedor não lança conta a pagar');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.contas_pagar) = 0, 'outra empresa não vê as contas da Wingard');
select teste.ok(teste.linhas(format('delete from public.contas_pagar where id = %L', :'conta_a')) = 0, 'outra empresa não apaga as contas da Wingard');
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok(teste.linhas(format('delete from public.contas_pagar where id = %L', :'conta_a')) = 1, 'administrador exclui conta a pagar');
reset role;

-- ============ registros (atendimentos, clientes, catálogo, equipe)
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'atendimentos', 'A1', '{"cliente":"C1","status":"Aberto"}');
select teste.ok((select atualizado_por from public.registros where id = 'A1') = :'vend_a', 'vendedor salva atendimento e fica registrado quem salvou');
update public.registros set dados = '{"cliente":"C1","status":"Ganho"}' where empresa_id = :'emp_a' and id = 'A1';
select teste.ok((select dados->>'status' from public.registros where id = 'A1') = 'Ganho', 'vendedor altera o atendimento');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'config', 'equipe', '[]'), 'vendedor não altera equipe do operacional');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'outra', 'x', '{}'), 'coleção desconhecida é recusada');
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'config', 'metas', '{"metas":{}}');
select teste.ok((select count(*) from public.registros where id = 'metas') = 1, 'vendedor salva as metas do Comercial');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'config', 'modelos_pagar', '{}'), 'vendedor não altera padrões de planilha do Financeiro');
select teste.erro('delete from public.registros', 'ninguém apaga registro de vez (só marca como excluído)');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros) = 0, 'outra empresa não vê os atendimentos da Wingard');
select teste.ok(teste.linhas(format('update public.registros set excluido = true, dados = null where id = %L', 'A1')) = 0, 'outra empresa não altera os atendimentos da Wingard');
reset role; select set_config('request.jwt.claim.sub', :'curioso', false); set role authenticated;
select teste.ok((select count(*) from public.registros) = 0, 'quem não é da empresa não vê nada');
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where id = 'A1') = 1, 'administrador vê o atendimento do vendedor');
reset role;

-- ============ caixa, custos do dia a dia e estoque
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'caixa', 'K1', '{"tipo":"conta","nome":"Itaú"}');
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'variaveis', 'V1', '{"valor":35}');
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'estoque', 'E1', '{"tipo":"item","nome":"Bobina"}');
select teste.ok((select count(*) from public.registros where colecao in ('caixa','variaveis','estoque')) = 3, 'administrador lança caixa, custos do dia a dia e estoque');
reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao in ('caixa','variaveis','estoque')) = 3, 'financeiro vê o caixa, os custos e o estoque');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'caixa', 'K3', '{}'), 'financeiro sem permissão de editar não lança no caixa');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao in ('caixa','variaveis','estoque')) = 0, 'vendedor não vê o caixa, os custos nem o estoque');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'caixa', 'K2', '{}'), 'vendedor não mexe no caixa da empresa');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'estoque', 'E2', '{}'), 'vendedor não mexe no estoque');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao in ('caixa','variaveis','estoque')) = 0, 'outra empresa não vê o caixa da Wingard');
reset role;

-- ============ inteligência de mercado (só administrador)
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'inteligencia', 'acao-1', '{"status":"fazendo"}');
select teste.ok((select count(*) from public.registros where colecao = 'inteligencia') = 1, 'administrador salva o plano de ações');
reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'inteligencia') = 1, 'gerente que administra a equipe vê o plano de ações');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'inteligencia') = 0, 'vendedor não vê a inteligência de mercado');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'inteligencia', 'acao-2', '{}'), 'vendedor não altera o plano de ações');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'inteligencia') = 0, 'outra empresa não vê o plano de ações');
reset role;

-- ============ performance do digital (só administrador)
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'performance', 'pm-2026-12-01-x', '{"tipo":"metrica","gasto":30}');
select teste.ok((select count(*) from public.registros where colecao = 'performance') = 1, 'administrador importa as métricas dos anúncios');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'performance') = 0, 'vendedor não vê a performance dos anúncios');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'performance', 'pt-1', '{}'), 'vendedor não registra lead na performance');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'performance') = 0, 'outra empresa não vê a performance dos anúncios');
reset role;

-- ============ assistente do dono (só administrador)
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'assistente', 'sem-2026-12-14', '{"tipo":"semana","nota":7}');
select teste.ok((select count(*) from public.registros where colecao = 'assistente') = 1, 'administrador guarda o relatório da semana');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'assistente') = 0, 'vendedor não vê o relatório do dono');
select teste.erro(format('insert into public.registros (empresa_id, colecao, id, dados) values (%L, %L, %L, %L)', :'emp_a', 'assistente', 'sem-x', '{}'), 'vendedor não grava no assistente');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros where colecao = 'assistente') = 0, 'outra empresa não vê o relatório do dono');
reset role;

-- ============ mensalidade da plataforma
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.erro(format('insert into public.mensalidades (empresa_id, ativa, valor) values (%L, true, 1)', :'emp_a'), 'empresa não cria a própria mensalidade');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
insert into public.mensalidades (empresa_id, ativa, valor, dia, inicio) values (:'emp_a', true, 397, 10, '2026-01');
insert into public.plataforma_pix (chave, nome, cidade) values ('chave@teste', 'Recebedor', 'Cidade');
reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select teste.ok((select valor from public.mensalidades where empresa_id = :'emp_a') = 397, 'financeiro vê o valor da mensalidade');
select teste.ok((select chave from public.plataforma_pix) = 'chave@teste', 'financeiro vê a chave Pix para pagar');
select teste.ok(teste.linhas(format('update public.mensalidades set valor = 1 where empresa_id = %L', :'emp_a')) = 0, 'financeiro não muda o valor');
select teste.ok((select valor from public.mensalidades where empresa_id = :'emp_a') = 397, 'valor continua o mesmo');
select public.informar_mensalidade(:'emp_a', to_char(now(), 'YYYY-MM'));
select teste.ok((select informado_em is not null and confirmado_em is null from public.mensalidade_pagamentos where empresa_id = :'emp_a'), 'financeiro avisou que pagou (falta o dono confirmar)');
select teste.ok(teste.linhas(format('update public.mensalidade_pagamentos set confirmado_em = now() where empresa_id = %L', :'emp_a')) = 0
  and (select confirmado_em is null from public.mensalidade_pagamentos where empresa_id = :'emp_a'), 'financeiro não confirma o próprio pagamento');
select teste.erro(format('select public.informar_mensalidade(%L, %L)', :'emp_a', '2020-01'), 'não informa mês antes do início');
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok((select count(*) from public.mensalidades) = 0 and (select count(*) from public.plataforma_pix) = 0, 'vendedor não vê a mensalidade nem o Pix');
select teste.erro(format('select public.informar_mensalidade(%L, %L)', :'emp_a', to_char(now(), 'YYYY-MM')), 'vendedor não informa pagamento');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.mensalidades) = 0 and (select count(*) from public.mensalidade_pagamentos) = 0, 'outra empresa não vê a mensalidade da Wingard');
select teste.erro(format('select public.informar_mensalidade(%L, %L)', :'emp_a', to_char(now(), 'YYYY-MM')), 'outra empresa não informa pagamento da Wingard');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
update public.mensalidade_pagamentos set confirmado_em = now() where empresa_id = :'emp_a';
select teste.ok((select confirmado_em is not null from public.mensalidade_pagamentos where empresa_id = :'emp_a'), 'dono confirmou o recebimento');
reset role;

-- ============ backup
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.erro('select public.backup_completo()', 'usuário do sistema não consegue baixar a cópia do banco');
reset role; set role anon;
select teste.erro('select public.backup_completo()', 'visitante sem login não consegue baixar a cópia do banco');
reset role; set role service_role;
select ((b->'tabelas'->'contas_pagar') is not null and jsonb_array_length(b->'usuarios') >= 7 and (b->'tabelas') ? 'registros' and (b->'tabelas') ? 'empresas') as backup_ok from (select public.backup_completo() b) x \gset
reset role;
select teste.ok(:'backup_ok'::boolean, 'chave de serviço baixa a cópia com todas as tabelas e as contas de acesso');

-- ============ conta com senha
update auth.users set encrypted_password = '' where id = :'vend_a';
update auth.users set encrypted_password = 'hash', last_sign_in_at = now() where id = :'adm_a';
update auth.users set encrypted_password = '', last_sign_in_at = now(), raw_app_meta_data = '{"provider":"google"}' where id = :'fin_a';
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
select teste.ok(not public.tenho_senha(), 'quem entrou só pelo link do e-mail ainda precisa criar a senha');
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
select teste.ok(public.tenho_senha(), 'quem já criou a senha não é mandado criar de novo');
reset role; select set_config('request.jwt.claim.sub', :'fin_a', false); set role authenticated;
select teste.ok(public.tenho_senha(), 'quem entra pelo Google não precisa de senha');
reset role; set role anon;
select teste.erro('select public.tenho_senha()', 'visitante sem login não consulta');
reset role;

-- ============ histórico de alterações
reset role; select set_config('request.jwt.claim.sub', :'vend_a', false); set role authenticated;
insert into public.registros (empresa_id, colecao, id, dados) values (:'emp_a', 'atendimentos', 'H1', '{"status":"Andamento","pag":{"entrada":0,"forma":"PIX"},"fotos":[]}');
update public.registros set dados = '{"status":"Ganho","pag":{"entrada":1000,"forma":"PIX"},"fotos":[]}' where id = 'H1';
update public.registros set dados = '{"status":"Ganho","pag":{"entrada":1500,"forma":"PIX"},"fotos":[]}' where id = 'H1';
select teste.ok((select count(*) from public.registros_historico where registro_id = 'H1') = 2, 'histórico grava a criação e junta as alterações seguidas da mesma pessoa');
select teste.ok((select alteracoes -> 'pag.entrada' from public.registros_historico where registro_id = 'H1' and acao = 'alterou') = '{"de":0,"para":1500}', 'guarda o valor de antes e o de depois de cada campo');
select teste.ok((select alteracoes -> 'status' ->> 'para' from public.registros_historico where registro_id = 'H1' and acao = 'alterou') = 'Ganho', 'guarda a mudança de status');
update public.registros set dados = jsonb_set(dados, '{fotos}', to_jsonb(array[repeat('x', 2000)])) where id = 'H1';
select teste.ok((select alteracoes -> 'fotos' ->> 'para' from public.registros_historico where registro_id = 'H1' and acao = 'alterou') = '1 itens', 'fotos e assinaturas não são copiadas para o histórico');
select teste.erro(format('delete from public.registros_historico where registro_id = %L', 'H1'), 'ninguém apaga o histórico');
select teste.erro(format('update public.registros_historico set quem_nome = %L', 'outro'), 'ninguém altera o histórico');
reset role; select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
update public.registros set dados = jsonb_set(dados, '{status}', '"Perdido"') where id = 'H1';
select teste.ok((select count(*) from public.registros_historico where registro_id = 'H1') = 3, 'outra pessoa alterando gera uma linha nova');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.registros_historico) = 0, 'outra empresa não vê o histórico da Wingard');
reset role;

-- ============ dono com verificação em duas etapas
insert into auth.mfa_factors (user_id, status) values (:'dono', 'verified');
reset role; select set_config('request.jwt.claims', json_build_object('sub', :'dono', 'aal', 'aal1')::text, false); select set_config('request.jwt.claim.sub', :'dono', false); set role authenticated;
select teste.ok(auth.uid() = :'dono', 'teste identificado como o dono');
select teste.ok(not public.eh_dono_plataforma(), 'dono com autenticador mas só com a senha não tem poderes de dono');
select teste.ok((select count(*) from public.empresas) = 0, 'só com a senha, o dono não vê as empresas dos clientes');
reset role; select set_config('request.jwt.claims', json_build_object('sub', :'dono', 'aal', 'aal2')::text, false); set role authenticated;
select teste.ok(public.eh_dono_plataforma(), 'dono que digitou o código do autenticador tem os poderes de dono');
select teste.ok((select count(*) from public.empresas) > 0, 'com o código, o dono vê as empresas');
reset role; select set_config('request.jwt.claims', '', false);
delete from auth.mfa_factors;

-- ============ donos da plataforma: sempre com duas etapas; dono reserva por convite
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d2', 'reserva@detailhub.com.br');
insert into auth.mfa_factors (user_id, status) values (:'dono', 'verified');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); select set_config('request.jwt.claims', json_build_object('sub', :'dono', 'aal', 'aal2')::text, false); set role authenticated;
select public.criar_convite_dono('reserva@detailhub.com.br') as tok_dono \gset
select teste.ok((select count(*) from public.donos_plataforma()) = 1, 'dono vê a lista de donos');
select teste.erro(format('select public.remover_dono(%L)', :'dono'), 'não dá para remover o último dono');
reset role; select set_config('request.jwt.claim.sub', :'curioso', false); select set_config('request.jwt.claims', json_build_object('sub', :'curioso', 'aal', 'aal1')::text, false); set role authenticated;
select teste.erro(format('select public.aceitar_convite_dono(%L)', :'tok_dono'), 'convite de dono não serve para outro e-mail');
select teste.erro('select public.criar_convite_dono(''x@x.com'')', 'quem não é dono não cria convite de dono');
reset role; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', false); select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","aal":"aal1"}', false); set role authenticated;
select public.aceitar_convite_dono(:'tok_dono');
select teste.ok(public.sou_dono_cadastrado() and not public.eh_dono_plataforma(), 'dono reserva aceito, mas sem as duas etapas ainda não tem poderes de dono');
select teste.ok((select count(*) from public.empresas) = 0, 'dono reserva sem as duas etapas não vê empresas');
select teste.erro(format('select public.aceitar_convite_dono(%L)', :'tok_dono'), 'convite de dono só vale uma vez');
reset role; insert into auth.mfa_factors (user_id, status) values ('00000000-0000-0000-0000-0000000000d2', 'verified');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","aal":"aal2"}', false); set role authenticated;
select teste.ok(public.eh_dono_plataforma() and (select count(*) from public.empresas) > 0, 'dono reserva com as duas etapas tem os poderes de dono');
select teste.ok((select count(*) from public.donos_plataforma()) = 2, 'agora são dois donos');
reset role; select set_config('request.jwt.claim.sub', :'dono', false); select set_config('request.jwt.claims', json_build_object('sub', :'dono', 'aal', 'aal1')::text, false); set role authenticated;
select teste.ok(not public.eh_dono_plataforma(), 'dono principal só com a senha continua sem poderes');
reset role; select set_config('request.jwt.claims', json_build_object('sub', :'dono', 'aal', 'aal2')::text, false); set role authenticated;
select public.remover_dono('00000000-0000-0000-0000-0000000000d2');
select teste.ok((select count(*) from public.donos_plataforma()) = 1, 'dono remove o dono reserva');
reset role; select set_config('request.jwt.claims', '', false); delete from auth.mfa_factors;

-- ============ contas recorrentes
reset role; select set_config('request.jwt.claims', '', false); select set_config('request.jwt.claim.sub', :'adm_a', false); set role authenticated;
insert into public.contas_pagar (empresa_id, descricao, centro_custo, vencimento, valor, serie_id, serie_parte, serie_total)
select :'emp_a', 'Aluguel', 'Escritório Central', (date '2026-01-10' + make_interval(months => g - 1))::date, 6500, '11111111-1111-1111-1111-111111111111', g, 3 from generate_series(1, 3) g;
select teste.ok((select count(*) from public.contas_pagar where serie_id = '11111111-1111-1111-1111-111111111111') = 3, 'conta recorrente cria uma conta por mês na mesma série');
reset role; select set_config('request.jwt.claim.sub', :'adm_b', false); set role authenticated;
select teste.ok((select count(*) from public.contas_pagar where serie_id = '11111111-1111-1111-1111-111111111111') = 0, 'outra empresa não vê a série da Wingard');
reset role;
