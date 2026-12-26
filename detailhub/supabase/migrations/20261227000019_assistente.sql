-- Nova coleção: assistente do dono (relatórios da semana com a nota de cada área e os gargalos).
-- Só o administrador da empresa (quem pode editar a equipe) vê e altera. Só amplia a lista de coleções aceitas.
alter table public.registros drop constraint if exists registros_colecao_check;
alter table public.registros add constraint registros_colecao_check
  check (colecao in ('atendimentos','clientes','catalogo','config','caixa','variaveis','estoque','inteligencia','performance','assistente'));

create or replace function interno.pode_registro(p_empresa uuid, p_colecao text, p_acao text)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_colecao
    when 'config'   then public.tem_permissao(p_empresa, 'operacional', p_acao)
    when 'catalogo' then public.tem_permissao(p_empresa, 'comercial', p_acao)
                      or (p_acao = 'ver' and (public.tem_permissao(p_empresa, 'operacional', 'ver') or public.tem_permissao(p_empresa, 'financeiro', 'ver')))
    when 'caixa'     then public.tem_permissao(p_empresa, 'financeiro', p_acao)
    when 'variaveis' then public.tem_permissao(p_empresa, 'financeiro', p_acao)
    when 'estoque'   then public.tem_permissao(p_empresa, 'operacional', p_acao)
                       or public.tem_permissao(p_empresa, 'financeiro', p_acao)
    when 'inteligencia' then public.tem_permissao(p_empresa, 'equipe', 'editar')
    when 'performance'  then public.tem_permissao(p_empresa, 'equipe', 'editar')
    when 'assistente'   then public.tem_permissao(p_empresa, 'equipe', 'editar')
    else public.tem_permissao(p_empresa, 'comercial', p_acao)
      or public.tem_permissao(p_empresa, 'operacional', p_acao)
      or public.tem_permissao(p_empresa, 'financeiro', p_acao)
  end;
$$;
