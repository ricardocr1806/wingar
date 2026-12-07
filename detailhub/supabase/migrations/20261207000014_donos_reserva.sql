-- Donos da plataforma: todo dono precisa da verificação em duas etapas (sessão aal2) para ter os poderes de dono.
-- O dono pode convidar um dono reserva (convite para um e-mail, uso único, 7 dias) e remover donos (nunca o último).
create or replace function public.eh_dono_plataforma()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.plataforma_admins where user_id = auth.uid())
     and exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

-- Está cadastrado como dono (mesmo sem ter passado pelo código)? Usado para mandar ativar as duas etapas.
create or replace function public.sou_dono_cadastrado()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.plataforma_admins where user_id = auth.uid());
$$;
revoke execute on function public.sou_dono_cadastrado() from public, anon;
grant execute on function public.sou_dono_cadastrado() to authenticated;

create table public.convites_dono (
  id         uuid primary key default gen_random_uuid(),
  email      text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  token_hash text not null unique,
  criado_por uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em  timestamptz not null default now(),
  expira_em  timestamptz not null default now() + interval '7 days',
  aceito_em  timestamptz,
  aceito_por uuid references auth.users (id) on delete set null
);
alter table public.convites_dono enable row level security;
create policy convites_dono_ler on public.convites_dono for select to authenticated using (public.eh_dono_plataforma());
grant select on public.convites_dono to authenticated;
create trigger aud_plataforma_admins after insert or update or delete on public.plataforma_admins for each row execute function public.auditar();

create or replace function public.criar_convite_dono(p_email text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_token text := encode(extensions.gen_random_bytes(24), 'hex'); v_email text := lower(btrim(p_email));
begin
  if not public.eh_dono_plataforma() then raise exception 'Só o dono da plataforma (com o código do celular) adiciona donos.' using errcode = '42501'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Informe um e-mail válido.' using errcode = '22023'; end if;
  delete from public.convites_dono where email = v_email and aceito_em is null;
  insert into public.convites_dono (email, token_hash) values (v_email, encode(extensions.digest(v_token, 'sha256'), 'hex'));
  return v_token;
end $$;
revoke execute on function public.criar_convite_dono(text) from public, anon;
grant execute on function public.criar_convite_dono(text) to authenticated;

-- Dados do convite para a página (quem tem o link vê para qual e-mail ele é)
create or replace function public.ver_convite_dono(p_token text)
returns table (email text, expirado boolean, usado boolean)
language sql stable security definer set search_path = public, extensions as $$
  select c.email, c.expira_em < now(), c.aceito_em is not null from public.convites_dono c
   where c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;
revoke execute on function public.ver_convite_dono(text) from public;
grant execute on function public.ver_convite_dono(text) to anon, authenticated;

create or replace function public.aceitar_convite_dono(p_token text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v public.convites_dono; v_email text;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para aceitar o convite.' using errcode = '42501'; end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  select * into v from public.convites_dono where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') for update;
  if not found then raise exception 'Convite inválido.' using errcode = 'P0002'; end if;
  if v.aceito_em is not null then raise exception 'Este convite já foi usado.' using errcode = 'P0001'; end if;
  if v.expira_em < now() then raise exception 'Este convite expirou. Peça um novo.' using errcode = 'P0001'; end if;
  if v.email <> v_email then raise exception 'Este convite foi enviado para outro e-mail.' using errcode = '42501'; end if;
  insert into public.plataforma_admins (user_id) values (auth.uid()) on conflict do nothing;
  update public.convites_dono set aceito_em = now(), aceito_por = auth.uid() where id = v.id;
end $$;
revoke execute on function public.aceitar_convite_dono(text) from public, anon;
grant execute on function public.aceitar_convite_dono(text) to authenticated;

create or replace function public.donos_plataforma()
returns table (user_id uuid, email text, nome text, duas_etapas boolean, desde timestamptz, sou_eu boolean)
language sql stable security definer set search_path = public as $$
  select a.user_id, u.email, coalesce(nullif(p.nome, ''), u.raw_user_meta_data ->> 'full_name', u.email),
         exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified'),
         a.criado_em, a.user_id = auth.uid()
    from public.plataforma_admins a join auth.users u on u.id = a.user_id left join public.perfis p on p.user_id = a.user_id
   where public.eh_dono_plataforma()
   order by a.criado_em;
$$;
revoke execute on function public.donos_plataforma() from public, anon;
grant execute on function public.donos_plataforma() to authenticated;

create or replace function public.remover_dono(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_dono_plataforma() then raise exception 'Só o dono da plataforma remove donos.' using errcode = '42501'; end if;
  if (select count(*) from public.plataforma_admins) <= 1 then raise exception 'Não dá para remover o último dono da plataforma.' using errcode = 'P0001'; end if;
  delete from public.plataforma_admins where user_id = p_user;
end $$;
revoke execute on function public.remover_dono(uuid) from public, anon;
grant execute on function public.remover_dono(uuid) to authenticated;
