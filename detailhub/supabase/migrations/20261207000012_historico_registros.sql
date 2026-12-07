-- Histórico de alterações dos registros (vendas/atendimentos, clientes, catálogo, configurações):
-- quem mudou, quando, o valor antes e depois de cada campo. Gravado pelo banco; ninguém edita nem apaga pela tela.
create table public.registros_historico (
  id          bigint generated always as identity primary key,
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  colecao     text not null,
  registro_id text not null,
  quem        uuid references auth.users (id) on delete set null,
  quem_nome   text,
  acao        text not null check (acao in ('criou', 'alterou', 'excluiu')),
  alteracoes  jsonb not null default '{}'::jsonb,
  inicio      timestamptz not null default now(),
  fim         timestamptz not null default now()
);
create index registros_historico_registro on public.registros_historico (empresa_id, colecao, registro_id, fim desc);
alter table public.registros_historico enable row level security;
create policy hist_ler on public.registros_historico for select to authenticated
  using (interno.pode_registro(empresa_id, colecao, registro_id, 'ver'));
grant select on public.registros_historico to authenticated;

-- Valor guardado no histórico: valores grandes (fotos, assinaturas, listas longas) viram só um resumo.
create or replace function interno.resumo_valor(v jsonb) returns jsonb language sql immutable as $$
  select case when v is null then null
              when pg_column_size(v) <= 600 then v
              when jsonb_typeof(v) = 'array' then to_jsonb(jsonb_array_length(v) || ' itens')
              else to_jsonb('(alterado)'::text) end;
$$;

-- Diferença entre duas versões: campos de primeiro nível e, quando são objetos, um nível abaixo (ex.: pag.entrada).
create or replace function interno.diff_registro(a jsonb, b jsonb) returns jsonb language plpgsql immutable as $$
declare k text; res jsonb := '{}'::jsonb; va jsonb; vb jsonb; k2 text;
begin
  for k in select x from jsonb_object_keys(coalesce(a, '{}'::jsonb) || coalesce(b, '{}'::jsonb)) x loop
    va := a -> k; vb := b -> k;
    if va is not distinct from vb then continue; end if;
    if jsonb_typeof(va) = 'object' and jsonb_typeof(vb) = 'object' then
      for k2 in select y from jsonb_object_keys(va || vb) y loop
        if (va -> k2) is distinct from (vb -> k2) then
          res := res || jsonb_build_object(k || '.' || k2, jsonb_build_object('de', interno.resumo_valor(va -> k2), 'para', interno.resumo_valor(vb -> k2)));
        end if;
      end loop;
    else
      res := res || jsonb_build_object(k, jsonb_build_object('de', interno.resumo_valor(va), 'para', interno.resumo_valor(vb)));
    end if;
  end loop;
  return res;
end $$;

create or replace function public.registros_historico_gravar() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_quem uuid := auth.uid(); v_nome text; v_acao text; v_dif jsonb; v_ult public.registros_historico; k text; junto jsonb;
begin
  select coalesce(nullif(p.nome, ''), u.raw_user_meta_data ->> 'full_name', u.email) into v_nome
    from auth.users u left join public.perfis p on p.user_id = u.id where u.id = v_quem;
  if tg_op = 'INSERT' then
    v_acao := 'criou'; v_dif := '{}'::jsonb;
  elsif new.excluido and not old.excluido then
    v_acao := 'excluiu'; v_dif := '{}'::jsonb;
  else
    v_acao := 'alterou'; v_dif := interno.diff_registro(old.dados, new.dados);
    if v_dif = '{}'::jsonb then return null; end if;
  end if;
  -- várias alterações seguidas da mesma pessoa no mesmo registro (até 3 minutos) viram uma linha só
  if v_acao = 'alterou' then
    select * into v_ult from public.registros_historico h
     where h.empresa_id = new.empresa_id and h.colecao = new.colecao and h.registro_id = new.id
     order by h.fim desc limit 1;
    if found and v_ult.acao = 'alterou' and v_ult.quem is not distinct from v_quem and v_ult.fim > now() - interval '3 minutes' then
      junto := v_ult.alteracoes;
      for k in select x from jsonb_object_keys(v_dif) x loop
        junto := junto || jsonb_build_object(k, jsonb_build_object('de', coalesce(junto -> k -> 'de', v_dif -> k -> 'de'), 'para', v_dif -> k -> 'para'));
        if (junto -> k -> 'de') is not distinct from (junto -> k -> 'para') then junto := junto - k; end if;
      end loop;
      update public.registros_historico set alteracoes = junto, fim = now() where id = v_ult.id;
      return null;
    end if;
  end if;
  insert into public.registros_historico (empresa_id, colecao, registro_id, quem, quem_nome, acao, alteracoes)
  values (new.empresa_id, new.colecao, new.id, v_quem, v_nome, v_acao, v_dif);
  return null;
end $$;
create trigger registros_historico after insert or update on public.registros
  for each row execute function public.registros_historico_gravar();
