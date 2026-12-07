# DetailHub — regras de trabalho

## Custos (pedido do Ricardo)
Antes de qualquer decisão que gere custo (planos, serviços, ferramentas), apresentar a opção mais econômica
que mantenha a mesma performance e segurança, comparando pelo menos 3 alternativas com preço mensal em reais.
Nunca recomendar um plano pago sem antes avaliar o que já está contratado (Cloudflare Workers Paid) ou é gratuito.
Contratado hoje: Cloudflare Workers Paid (US$ 5/mês). Supabase no plano gratuito; backup diário próprio no Cloudflare R2.

O sistema está em produção: a Wingard (wingard.detailhub.com.br) opera com dados reais.
Toda mudança pedida é publicada mantendo intacto tudo o que os clientes já lançaram.

## Antes de publicar
1. `./scripts/test-db.sh` — todos os testes de segurança do banco precisam passar.
2. `cd web && node scripts/gerar-apresentacao.mjs` sem avisos de "trecho não encontrado" e `npx tsc --noEmit -p .`.
3. Mudanças na tela que mexem em dados: teste no navegador (Playwright) que abrir o sistema
   não envia alterações falsas e que o que foi salvo continua lá depois de recarregar.

## Dados do cliente (nunca perder)
- Os dados ficam no Supabase: `registros` (atendimentos, clientes, catálogo, config) e `contas_pagar`.
- Migrações só **adicionam** (novas tabelas/colunas com valor padrão). Nunca `drop`, `truncate`,
  `delete` em massa ou mudança de tipo destrutiva em tabela com dados de cliente.
- Os ids dos registros são a ligação com o banco: não mudar o formato dos ids existentes
  (`N<código>` do histórico, `C0001…` dos clientes do histórico) nem a ordem de `HISTDATA` em `private/wingard.html`.
- Ao mudar o formato de um dado salvo, a tela precisa continuar lendo o formato antigo.
- Abas abertas se atualizam sozinhas quando sai versão nova (`scripts/sincronizar-na-apresentacao.js`),
  só depois de salvar tudo o que estava pendente.

## Publicar
`cd web && npm run deploy` (Cloudflare Workers). Migrações: API do Supabase (`/database/migrations`).
Dados de clientes (planilhas, histórico, `private/`, `src/generated/`) nunca vão para o GitHub.
Se a máquina for reiniciada e `web/private/wingard.html` sumir, a cópia fica no R2 (bucket `detailhub-backups`,
chave `fonte/wingard.html`): baixe pela API do Cloudflare antes de gerar. Ao mudar esse arquivo, suba a cópia de novo.

## Backup e recuperação
- Backup diário às 03:00 (Worker `detailhub-backup` → R2 `detailhub-backups/diario/`), 35 dias + 1 por mês.
- Restaurar: `python3 -I scripts/restaurar-backup.py backup.json.gz > restaurar.sql` e aplicar com psql.
  Antes, sempre `./scripts/testar-restauracao.sh backup.json.gz` (base temporária, confere tabela a tabela).
- Listar o R2 pela API: usar `per_page=1000` (o padrão mostra só 20 arquivos).

## Verificação em duas etapas (dono)
- Com autenticador cadastrado, `eh_dono_plataforma()` só vale com sessão `aal2` (código digitado).
- Se o Ricardo perder o celular: apagar o fator dele em `auth.mfa_factors` (user_id do dono) e ele ativa de novo
  em Painel > Segurança. Só fazer isso com confirmação dele.
