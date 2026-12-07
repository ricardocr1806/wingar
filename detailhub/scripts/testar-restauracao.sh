#!/usr/bin/env bash
# Teste de restauração: sobe um PostgreSQL temporário, aplica as migrações, restaura o backup e confere
# que cada tabela voltou com a mesma quantidade de linhas e que as regras de acesso continuam valendo.
# Uso: ./scripts/testar-restauracao.sh backup.json.gz
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"; ARQ="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DIR="$(mktemp -d)"; PORTA="${PGPORT_TESTE:-54331}"
COMO=(); if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; COMO=(runuser -u postgres --); fi
limpar(){ "${COMO[@]}" "$PGBIN/pg_ctl" -D "$DIR/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap limpar EXIT
"${COMO[@]}" "$PGBIN/initdb" -D "$DIR/db" -U postgres -A trust >/dev/null
"${COMO[@]}" "$PGBIN/pg_ctl" -D "$DIR/db" -o "-p $PORTA -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
PSQL=("${COMO[@]}" "$PGBIN/psql" -h "$DIR" -p "$PORTA" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)
"${PSQL[@]}" -f "$RAIZ/supabase/tests/00_auth_local.sql"
for m in "$RAIZ"/supabase/migrations/*.sql; do "${PSQL[@]}" -f "$m"; done
python3 -I "$RAIZ/scripts/restaurar-backup.py" "$ARQ" > "$DIR/restaurar.sql"
chmod a+r "$DIR/restaurar.sql"
"${PSQL[@]}" -f "$DIR/restaurar.sql"
python3 -I - "$ARQ" > "$DIR/esperado.txt" <<'PY'
import gzip, json, sys
d = json.load(gzip.open(sys.argv[1]))
for t, l in sorted(d['tabelas'].items()): print(f"{t} {len(l)}")
print(f"usuarios {len(d['usuarios'])}")
PY
"${PSQL[@]}" -At -c "select string_agg(t || ' ' || n, E'\n' order by t) from (select tablename t, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', tablename), false, true, '')))[1]::text n from pg_tables where schemaname='public') x" > "$DIR/obtido.txt"
"${PSQL[@]}" -At -c "select 'usuarios ' || count(*) from auth.users" >> "$DIR/obtido.txt"
echo "Tabela / linhas no backup / linhas restauradas:"
join <(sort "$DIR/esperado.txt") <(sort "$DIR/obtido.txt") | awk '{ printf "  %-20s %6s %6s %s\n", $1, $2, $3, ($2==$3 ? "ok" : "DIFERENTE") }'
if ! diff <(sort "$DIR/esperado.txt") <(sort "$DIR/obtido.txt") >/dev/null; then echo "FALHOU: contagens diferentes"; exit 1; fi
"${PSQL[@]}" -At -c "select 'Contas a pagar: ' || count(*) || ' contas, total R\$ ' || sum(valor) from public.contas_pagar"
"${PSQL[@]}" -At -c "select 'Empresas: ' || string_agg(slug || ' (' || (select count(*) from public.registros r where r.empresa_id = e.id) || ' registros)', ', ') from public.empresas e"
# as regras de acesso continuam valendo depois da restauração
"${PSQL[@]}" -At <<'SQL'
select set_config('request.jwt.claim.sub', (select m.user_id::text from public.membros m join public.empresas e on e.id = m.empresa_id where e.slug = 'wingard' limit 1), false);
set role authenticated;
select 'Um usuário da Wingard enxerga ' || count(distinct empresa_id) || ' empresa(s) nos registros e ' || (select count(*) from public.empresas) || ' na lista de empresas' from public.registros;
reset role;
SQL
echo "Restauração conferida."
