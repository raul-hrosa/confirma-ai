# Confirma: agenda com confirmação por WhatsApp

[![CI](https://github.com/raul-hrosa/confirma-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/raul-hrosa/confirma-ai/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green.svg)](LICENSE)

Agendamento simples para profissionais autônomos: o cliente escolhe um horário livre por um link, e o
profissional confirma a presença pelo WhatsApp com um toque, sem prontuário, sem módulos e sem curva
de aprendizado.

<p>
  <img src="docs/agendar.png" alt="Página pública de agendamento no celular: serviço, dia e horário" width="240">
  <img src="docs/painel.png" alt="Resumo do painel no computador: indicadores, situação dos agendamentos, serviços mais agendados e gráfico por dia" width="640">
</p>

<img src="docs/semana.png" alt="Agenda da semana em calendário, com os atendimentos coloridos por situação" width="880">

**Demo:** rode localmente (veja abaixo) e abra `/p/ana-exemplo`, o profissional de exemplo criado pelo seed.

## O que faz (Fase 1)

- Página pública `/p/{apelido}`: serviço, dia, horário, nome e telefone, em poucos toques e pensada para celular.
- Link único `/c/{token}` para o cliente **confirmar, cancelar ou remarcar**, sem login, respeitando a antecedência mínima.
- Painel do profissional: agenda do dia e da semana, serviços, horários, bloqueios, clientes e configurações.
- Botão **"Enviar lembrete"**: abre o WhatsApp do próprio profissional com a mensagem pronta (`wa.me`). Sem API paga e sem risco de banimento.
- Login por link mágico enviado por e-mail, aviso por e-mail ao profissional a cada novo agendamento ou mudança.
- LGPD: só nome e telefone, consentimento registrado, exclusão de dados do cliente e da conta.

A Fase 2 (envio automático pela API oficial do WhatsApp, lista de espera, relatório) está descrita em
[PROJETO-agenda-whatsapp.md](PROJETO-agenda-whatsapp.md).

## Arquitetura

```mermaid
flowchart LR
  C[Cliente<br/>celular] -->|/p/apelido| W[Next.js<br/>páginas + server actions]
  C -->|/c/token| W
  P[Profissional] -->|/painel| W
  W --> CORE[agenda-core<br/>regras puras]
  W --> DB[(PostgreSQL<br/>restrição anti-sobreposição)]
  W -->|e-mail| R[Resend]
  P -.->|wa.me, no próprio WhatsApp| WA[WhatsApp]
  W -.->|Fase 2: fila + API oficial| Q[Fila de envios]
```

```
apps/web/            Next.js (App Router): páginas, server actions, acesso ao banco
packages/agenda-core Regras puras e testadas: horários livres, conflitos, janelas, telefone, mensagens
prisma/              Esquema e migrações (inclui a restrição de exclusão no Postgres)
```

## Como rodar

Requisitos: Node 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env        # defina APP_SECRET (openssl rand -hex 32)
pnpm db:up                  # Postgres local
pnpm db:deploy              # aplica as migrações
pnpm db:seed                # cria o profissional de exemplo (ana@example.com)
pnpm dev                    # http://localhost:3000
```

Sem `RESEND_API_KEY`, os e-mails (incluindo o link de login) são impressos no terminal do servidor.
Para entrar como o profissional de exemplo, peça o link em `/entrar` com `ana@example.com`.

## Testes

```bash
pnpm lint && pnpm typecheck && pnpm test   # unitários (agenda-core e web)
pnpm --filter web test:integration         # contra o Postgres: concorrência, links, exclusão de dados
pnpm --filter web test:e2e                 # Playwright: agendar, ver no painel, confirmar, cancelar
```

O CI roda tudo isso a cada push. Deploy: veja [DEPLOY.md](DEPLOY.md).

## Decisões técnicas

- **Reserva atômica.** Dois clientes podem escolher o mesmo horário ao mesmo tempo. A aplicação confere
  o horário no servidor (nunca confia no que o navegador enviou), e uma **restrição de exclusão do
  Postgres** (`btree_gist` sobre `tstzrange`) é a árbitra final: de N pedidos simultâneos, exatamente um
  vence, e os outros recebem "horário ocupado" com novas opções. Há teste de concorrência para isso.
- **UTC no banco, fuso na borda.** Todos os instantes são `timestamptz` em UTC. A disponibilidade é
  guardada como hora local ("09:00") e convertida com Luxon, passando por dias de 23 ou 25 horas sem
  somar horas à mão. O passo dos horários é feito em tempo real decorrido, então mudanças de horário de
  verão não geram horários duplicados ou inexistentes.
- **API oficial, nunca automação do WhatsApp Web.** Bibliotecas não oficiais são mais baratas, mas
  arriscam o banimento do número do profissional. Na Fase 1 o botão `wa.me` evita API e custo; na Fase 2
  entram a API oficial, modelos aprovados e consentimento.
- **Link do cliente derivado, não armazenado.** O token é um HMAC do id do agendamento com `APP_SECRET`:
  imprevisível sem o segredo, mas reproduzível para remontar o lembrete. No banco fica só o hash.
- **Limite de requisições no banco.** Os contadores ficam na tabela `RateLimit` (janela fixa, incremento
  atômico), então valem após reinício e com várias instâncias. O IP vem de `X-Forwarded-For` contando
  `TRUSTED_PROXY_HOPS` proxies a partir da direita; o que o cliente escreve à esquerda é ignorado.
  Em produção a variável é obrigatória.
- **HSTS** (`Strict-Transport-Security`) é enviado só em produção.
- **Segredos por arquivo.** `APP_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, `SMTP_PASS`, `CRON_SECRET` e
  `DEMO_KEY` aceitam a forma `NOME_FILE=/caminho` (Docker/Kubernetes secrets). A variável comum, se
  definida, tem prioridade.
  Os links expiram quando o horário começa e saem do `Referer` (`Referrer-Policy: no-referrer`).
- **Login por link mágico próprio.** O Auth.js v5 ainda é beta e o adaptador do Prisma não declara
  suporte à versão atual. O fluxo é pequeno: token de uso único com hash no banco, consumido por um
  POST (para que scanners de e-mail não gastem o link) e sessão em cookie `httpOnly`.
- **Regras fora da interface.** `agenda-core` não conhece banco nem HTTP, então cada regra (conflito,
  antecedência, janela de cancelamento, expiração do link) tem teste unitário sem infraestrutura.

## Privacidade e LGPD

- Coletamos só **nome e telefone** do cliente e o horário. Não existe campo para motivo, diagnóstico ou
  observação clínica, e um teste garante que a mensagem de lembrete não carrega esses dados.
- O consentimento para lembretes é registrado com data e hora no agendamento.
- O profissional pode excluir os dados de um cliente (cascata em agendamentos e registros de mensagens) e
  a própria conta. Há teste de que nada sobra.
- Política de privacidade e termos em `/privacidade` e `/termos` são **modelos** e devem ser revisados
  por um(a) advogado(a) antes de uso comercial.

## Licença

[MIT](LICENSE)
