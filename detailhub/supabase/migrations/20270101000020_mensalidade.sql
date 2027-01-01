-- Mensalidade da plataforma: quanto cada empresa paga ao DetailHub, em que dia vence e se já pagou.
-- Só o dono da plataforma configura e confirma o recebimento. Quem vê o Financeiro da empresa vê o aviso
-- e pode informar "já paguei". Só adiciona tabelas novas; não mexe em nada que já existe.

create table if not exists public.mensalidades (
  empresa_id    uuid primary key references public.empresas(id) on delete cascade,
  ativa         boolean not null default false,
  valor         numeric(12,2) not null default 0 check (valor >= 0),
  dia           smallint not null default 10 check (dia between 1 and 28),
  inicio        text not null default to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM') check (inicio ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.mensalidade_pagamentos (
  empresa_id     uuid not null references public.empresas(id) on delete cascade,
  competencia    text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor          numeric(12,2) not null default 0,
  informado_em   timestamptz,
  informado_por  uuid references auth.users(id) on delete set null,
  informado_nome text,
  confirmado_em  timestamptz,
  primary key (empresa_id, competencia)
);

-- Chave Pix de quem recebe (uma só para a plataforma).
create table if not exists public.plataforma_pix (
  id            smallint primary key default 1 check (id = 1),
  chave         text not null default '',
  nome          text not null default '',
  cidade        text not null default '',
  atualizado_em timestamptz not null default now()
);

alter table public.mensalidades           enable row level security;
alter table public.mensalidade_pagamentos enable row level security;
alter table public.plataforma_pix         enable row level security;

create policy mensalidades_ver on public.mensalidades for select to authenticated
  using (public.eh_dono_plataforma() or public.tem_permissao(empresa_id, 'financeiro', 'ver'));
create policy mensalidades_dono on public.mensalidades for all to authenticated
  using (public.eh_dono_plataforma()) with check (public.eh_dono_plataforma());

create policy mensalidade_pag_ver on public.mensalidade_pagamentos for select to authenticated
  using (public.eh_dono_plataforma() or public.tem_permissao(empresa_id, 'financeiro', 'ver'));
create policy mensalidade_pag_dono on public.mensalidade_pagamentos for all to authenticated
  using (public.eh_dono_plataforma()) with check (public.eh_dono_plataforma());

create policy plataforma_pix_ver on public.plataforma_pix for select to authenticated
  using (public.eh_dono_plataforma() or exists (
    select 1 from public.mensalidades m where m.ativa and public.tem_permissao(m.empresa_id, 'financeiro', 'ver')));
create policy plataforma_pix_dono on public.plataforma_pix for all to authenticated
  using (public.eh_dono_plataforma()) with check (public.eh_dono_plataforma());

grant select, insert, update, delete on public.mensalidades, public.mensalidade_pagamentos, public.plataforma_pix to authenticated;

-- A empresa avisa que pagou (não confirma: quem confirma é o dono da plataforma).
create or replace function public.informar_mensalidade(p_empresa uuid, p_competencia text)
returns void language plpgsql security definer set search_path = public as $$
declare m public.mensalidades;
begin
  if not public.tem_permissao(p_empresa, 'financeiro', 'ver') then raise exception 'Sem acesso ao Financeiro desta empresa.' using errcode = '42501'; end if;
  select * into m from public.mensalidades where empresa_id = p_empresa and ativa;
  if not found then raise exception 'Esta empresa não tem mensalidade ativa.'; end if;
  if p_competencia !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_competencia < m.inicio
     or p_competencia > to_char((date_trunc('month', now() at time zone 'America/Sao_Paulo') + interval '1 month'), 'YYYY-MM') then
    raise exception 'Mês inválido.';
  end if;
  insert into public.mensalidade_pagamentos (empresa_id, competencia, valor, informado_em, informado_por, informado_nome)
  values (p_empresa, p_competencia, m.valor, now(), auth.uid(),
          (select coalesce(nullif(p.nome, ''), p.email) from public.perfis p where p.user_id = auth.uid()))
  on conflict (empresa_id, competencia) do update
     set informado_em = excluded.informado_em, informado_por = excluded.informado_por, informado_nome = excluded.informado_nome
   where public.mensalidade_pagamentos.informado_em is null;
end $$;
revoke execute on function public.informar_mensalidade(uuid, text) from public, anon;
grant execute on function public.informar_mensalidade(uuid, text) to authenticated;
