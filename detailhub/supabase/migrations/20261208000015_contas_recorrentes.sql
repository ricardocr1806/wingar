-- Contas a pagar recorrentes: cada mês é uma conta normal, ligada às outras pela série (para editar ou excluir em grupo).
alter table public.contas_pagar add column if not exists serie_id uuid;
alter table public.contas_pagar add column if not exists serie_parte smallint check (serie_parte between 1 and 120);
alter table public.contas_pagar add column if not exists serie_total smallint check (serie_total between 1 and 120);
create index if not exists contas_pagar_serie on public.contas_pagar (serie_id, vencimento) where serie_id is not null;
