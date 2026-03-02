# Copacabana Stay (Supabase Local First)

Aplicação React + Supabase com foco em execução local, sem dependências de Lovable Cloud.

## Stack

- Vite + React + TypeScript
- Supabase (Postgres, Auth, Storage, Edge Functions)
- Mercado Pago (checkout + Pix)
- Ollama local (assistente virtual, sem custo de API)
- Resend (notificações por e-mail)

## 1) Pré-requisitos

- Node.js 20+
- Docker Desktop
- Supabase CLI

## 2) Subir Supabase local

```bash
supabase start
supabase db reset
```

Isso aplica migrations e seeds idempotentes.

## 3) Configurar variáveis do frontend

```bash
cp .env.example .env
supabase status
```

Copie o `anon key` de `supabase status` e preencha `VITE_SUPABASE_PUBLISHABLE_KEY` no `.env`.

## 4) Configurar secrets das Edge Functions

Use o arquivo de exemplo abaixo para referência:

`supabase/functions/.env.example`

Sete os secrets locais:

```bash
supabase secrets set --env-file supabase/functions/.env.local
```

## 5) Rodar app e functions

Terminal 1:

```bash
npm install
npm run dev
```

Terminal 2:

```bash
supabase functions serve --env-file supabase/functions/.env.local
```

## 5.1) Rodar o modelo local (Ollama)

```bash
ollama serve
ollama pull qwen2.5:7b
```

Se o Ollama estiver em outra máquina/porta, ajuste `OLLAMA_BASE_URL` no `supabase/functions/.env.local`.

## 6) Promover usuário a admin (local)

1. Crie o usuário via `/auth`.
2. Execute:

```bash
supabase db query "select public.promote_user_to_admin('SEU_EMAIL_AQUI');"
```

## 7) Job de cancelamento automático

O projeto agora cria um agendamento recorrente via `pg_cron` durante as migrations:
- Job: `cancel-unpaid-reservations-hourly`
- Frequência: de hora em hora (minuto 5)
- Ação: executa `public.cancel_unpaid_reservations_job()` para cancelar reservas pendentes sem pagamento após 24h.

Para verificar no banco local:

```bash
supabase db query "select jobid, jobname, schedule, command from cron.job where jobname = 'cancel-unpaid-reservations-hourly';"
```

## Notas importantes da migração

- `create-payment` foi migrada para Mercado Pago Checkout.
- `process-payment` segue para Pix/cartão via API Mercado Pago.
- `chat-assistant` usa Ollama local (`OLLAMA_BASE_URL` e `OLLAMA_MODEL`).
- URLs de e-mail/redirecionamento usam `APP_BASE_URL`.
- Arquivos `._*` (AppleDouble) foram ignorados no projeto.
