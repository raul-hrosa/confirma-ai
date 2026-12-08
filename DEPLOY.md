# Deploy (Vercel + Postgres gerenciado)

## 1. Banco de dados

Crie um Postgres (Neon ou Supabase). Use a URL **com pooler** em `DATABASE_URL` da aplicação
(funções serverless abrem muitas conexões). A extensão `btree_gist` é criada pela migração; o
usuário de migração precisa de permissão para `CREATE EXTENSION` (Neon e Supabase permitem).

Aplique as migrações a partir da sua máquina ou do CI, nunca no build do site:

```bash
DATABASE_URL="<url direta, sem pooler>" pnpm db:deploy
```

## 2. Vercel

1. Importe o repositório. **Root Directory:** `apps/web`. Marque "Include source files outside of the Root Directory".
2. **Install Command:** `cd ../.. && pnpm install --frozen-lockfile`
3. **Build Command:** `cd ../.. && pnpm build` (roda `prisma generate` antes do build do Next).
4. Variáveis de ambiente (Production):

| Variável         | Valor                                                                |
| ---------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`   | URL do Postgres com pooler                                           |
| `APP_SECRET`     | `openssl rand -hex 32` (não mude depois: invalida os links enviados) |
| `APP_URL`        | `https://seu-dominio` (https obrigatório)                            |
| `RESEND_API_KEY` | chave do Resend                                                      |
| `EMAIL_FROM`     | `Agenda <nao-responda@seu-dominio>` (domínio verificado no Resend)   |
| `CONTACT_EMAIL`  | e-mail para pedidos de LGPD, exibido na política de privacidade      |

O app **não sobe** em produção se alguma estiver ausente (`instrumentation.ts`).

## 3. Monitoramento

- **Disponibilidade:** monitore `GET /api/health` (retorna 200 com o banco ok, 503 caso contrário), por exemplo com UptimeRobot.
- **Erros:** o servidor registra uma linha JSON por erro (`level: "error"`) nos logs da Vercel. Para alertas, ligue um _log drain_ ou instale o Sentry (`@sentry/nextjs`) com o seu DSN.
- **Analytics:** `@vercel/analytics` (sem cookies, agregado). Ative em Vercel > Analytics.

## 4. Antes de divulgar

- [ ] Revisar a política de privacidade e os termos com um(a) advogado(a).
- [ ] Domínio verificado no Resend e e-mail de teste recebido.
- [ ] Rodar o fluxo completo em produção: cadastrar, criar serviço e horário, agendar, confirmar, cancelar.
- [ ] Backups do banco ativados e com retenção definida.
