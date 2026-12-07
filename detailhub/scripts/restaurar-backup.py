#!/usr/bin/env python3
"""Gera o SQL que restaura um backup diário do DetailHub (arquivo diario/AAAA-MM-DD.json.gz do R2).

Uso:  python3 -I scripts/restaurar-backup.py backup.json.gz > restaurar.sql
      psql ... -v ON_ERROR_STOP=1 -f restaurar.sql

O SQL roda numa transação: apaga o conteúdo das tabelas do schema public, recoloca tudo o que está no backup
(gatilhos desligados durante a carga, para não duplicar históricos nem bloquear por limites) e recria as contas
de acesso que não existirem. Teste sempre numa base separada antes de usar em produção (scripts/testar-restauracao.sh).
"""
import gzip, json, secrets, sys

def tag():
    return 'bkp' + secrets.token_hex(6)

def literal(obj):
    t = tag()
    return f"${t}${json.dumps(obj, ensure_ascii=False)}${t}$"

def main(caminho):
    dados = json.load(gzip.open(caminho))
    if dados.get('formato') != 'detailhub-backup-1':
        sys.exit('Arquivo não é um backup do DetailHub.')
    tabelas = dados['tabelas']
    out = [f"-- Restauração do backup gerado em {dados['gerado_em']}", 'begin;', "set local session_replication_role = replica;"]
    # contas de acesso (só cria as que não existem; na base de produção usa as colunas que o Supabase exige)
    u = literal(dados.get('usuarios', []))
    out.append(f"""do $restaura$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'aud') then
    insert into auth.users (instance_id, aud, role, id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
    select '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x.id, x.email, x.encrypted_password, x.email_confirmed_at, x.raw_user_meta_data,
           '{{"provider":"email","providers":["email"]}}'::jsonb, now(), now()
      from jsonb_to_recordset({u}::jsonb) as x(id uuid, email text, encrypted_password text, email_confirmed_at timestamptz, raw_user_meta_data jsonb)
    on conflict (id) do nothing;
  else
    insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data)
    select x.id, x.email, x.encrypted_password, x.email_confirmed_at, x.raw_user_meta_data
      from jsonb_to_recordset({u}::jsonb) as x(id uuid, email text, encrypted_password text, email_confirmed_at timestamptz, raw_user_meta_data jsonb)
    on conflict (id) do nothing;
  end if;
end $restaura$;""")
    for nome in tabelas:
        out.append(f"delete from public.{nome};")
    for nome, linhas in tabelas.items():
        if linhas:
            out.append(f"insert into public.{nome} overriding system value select * from jsonb_populate_recordset(null::public.{nome}, {literal(linhas)}::jsonb);")
    # sequências (ids numéricos) continuam depois do maior id restaurado
    out.append("""do $seq$ declare s record; begin
  for s in select c.table_name, c.column_name, pg_get_serial_sequence('public.' || c.table_name, c.column_name) seq
             from information_schema.columns c where c.table_schema = 'public' and pg_get_serial_sequence('public.' || c.table_name, c.column_name) is not null loop
    execute format('select setval(%L, coalesce((select max(%I) from public.%I), 0) + 1, false)', s.seq, s.column_name, s.table_name);
  end loop;
end $seq$;""")
    out.append('commit;')
    print('\n'.join(out))

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
