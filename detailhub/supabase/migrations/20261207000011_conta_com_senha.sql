-- "Conta ativa" passa a significar "já tem senha" (ou entra pelo Google). Antes, quem entrava só pelo link do
-- e-mail contava como ativa e pulava a etapa de criar a senha; depois não conseguia entrar de novo.
create or replace function public.ver_convite(p_token text)
returns table (email text, empresa text, empresa_slug text, cargo text, expirado boolean, usado boolean, conta_ativa boolean)
language sql stable security definer set search_path = public, extensions as $$
  select c.email, e.nome, e.slug, cg.nome, c.expira_em < now(), c.aceito_em is not null,
         exists (select 1 from auth.users u
                  where lower(u.email) = c.email
                    and (coalesce(u.encrypted_password, '') <> '' or coalesce(u.raw_app_meta_data ->> 'provider', 'email') <> 'email'))
    from public.convites c
    join public.empresas e on e.id = c.empresa_id
    join public.cargos cg on cg.id = c.cargo_id
   where c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.usuario_por_email(p_email text)
returns table (id uuid, ja_ativa boolean)
language sql stable security definer set search_path = public as $$
  select u.id, (coalesce(u.encrypted_password, '') <> '' or coalesce(u.raw_app_meta_data ->> 'provider', 'email') <> 'email')
    from auth.users u where lower(u.email) = lower(btrim(p_email)) limit 1;
$$;

-- A pessoa logada já criou a senha? (usado para mandar quem entrou só pelo link criar a senha)
create or replace function public.tenho_senha()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce(u.encrypted_password, '') <> '' or coalesce(u.raw_app_meta_data ->> 'provider', 'email') <> 'email'
                     from auth.users u where u.id = auth.uid()), false);
$$;
revoke execute on function public.tenho_senha() from public, anon;
grant execute on function public.tenho_senha() to authenticated;
