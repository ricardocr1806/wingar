-- Dono da plataforma com verificação em duas etapas: se a conta do dono tem um autenticador cadastrado,
-- os poderes de dono só valem numa sessão que passou pelo código (aal2). Com só a senha, é um usuário comum.
create or replace function public.eh_dono_plataforma()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.plataforma_admins where user_id = auth.uid())
     and (not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
          or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
$$;
