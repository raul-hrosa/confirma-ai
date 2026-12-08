# Agenda com Confirmação por WhatsApp para Profissionais Autônomos

> Documento de projeto para usar no Claude Code. Coloque este arquivo na raiz do repositório e peça ao Claude Code para ler antes de começar. A seção "CLAUDE.md" pode ser copiada para um arquivo `CLAUDE.md` separado.

---

## 1. Visão geral

Um serviço simples de agendamento para quem trabalha sozinho (psicólogo, nutricionista, personal trainer, manicure, barbeiro, professor particular, fotógrafo). O profissional recebe um **link de agendamento** para colocar na bio do Instagram e no WhatsApp. O cliente escolhe um horário livre. Antes do horário, o sistema ajuda a **confirmar a presença** e a **reaproveitar horários cancelados**.

**Dor que resolve:**
- Perda de horários por faltas sem aviso (no-show). Materiais de fornecedores do setor citam taxas de 20% a 30% no Brasil; tratar como indicativo e validar com usuários reais.
- Tempo gasto no vai e vem de mensagens para marcar, remarcar e confirmar.
- Sistemas de clínica existentes são pesados para quem trabalha sozinho (prontuário, módulos, preço alto).

**Diferencial:** setup em 5 minutos, um recurso bem feito (agendar e confirmar), preço baixo e zero curva de aprendizado.

**Objetivos do projeto:**
1. Portfólio: backend, filas, integrações externas, multiusuário, fuso horário.
2. Validar demanda com poucos profissionais antes de investir em automação paga.
3. Renda: assinatura mensal recorrente (faixa de R$ 19 a R$ 39 por mês, a validar).

**Público:** profissionais autônomos que atendem por hora marcada e usam WhatsApp como canal principal.

---

## 2. CLAUDE.md (regras para o assistente)

```markdown
# Regras do projeto

- Idioma: código e commits em inglês; interface, README e docs em português do Brasil.
- Datas e horas: armazenar sempre em UTC; converter para o fuso do profissional (padrão America/Sao_Paulo) apenas na borda. Usar biblioteca de datas confiável. Nunca somar horas à mão.
- Dados pessoais: coletar o mínimo (nome e telefone do cliente). NUNCA guardar ou enviar motivo da consulta, diagnóstico ou qualquer dado de saúde. Mensagens de lembrete contêm só nome do profissional, data e hora.
- Mensagens de WhatsApp: usar apenas a API oficial (Meta Cloud API ou provedor oficial) com modelos aprovados. NÃO usar bibliotecas não oficiais (risco de banimento do número do usuário).
- Toda ação que envia mensagem deve ser idempotente (nunca enviar duas vezes o mesmo lembrete) e registrada em log.
- Segredos só em variáveis de ambiente. Nunca em código ou commits.
- Validar toda entrada no servidor (telefone, datas, tamanhos). Limitar taxa de requisições nas rotas públicas.
- Toda regra de agenda (conflito de horário, antecedência mínima, janela de cancelamento) precisa de teste unitário.
- Antes de concluir uma tarefa: rodar lint, typecheck e testes, e informar o resultado.
- Commits pequenos, no padrão Conventional Commits.
```

---

## 3. Estratégia de fases

A parte difícil e cara é o envio automático por WhatsApp. Por isso o projeto é dividido para validar antes de gastar.

### Fase 1: MVP sem API do WhatsApp (meta: 3 a 4 semanas)

- Cadastro do profissional (e-mail e senha, ou link mágico por e-mail).
- Configuração de horários de atendimento, duração dos atendimentos e intervalos.
- **Página pública de agendamento** (`/p/{apelido}`): cliente escolhe data e hora, informa nome e telefone.
- Painel do profissional com a agenda do dia e da semana.
- **Botão "enviar lembrete"** em cada atendimento: abre o WhatsApp do próprio profissional com a mensagem pronta (link `wa.me` com texto preenchido). Sem custo, sem API, sem risco de banimento.
- Página de confirmação para o cliente por link único: "Confirmar" ou "Cancelar" (o cliente clica no link recebido pelo WhatsApp).
- Cancelamento e remarcação pelo cliente, respeitando a antecedência mínima configurada.
- E-mail de confirmação para o cliente (opcional) e para o profissional (aviso de novo agendamento).

### Fase 2: Automação paga

- Envio automático de lembretes pela API oficial do WhatsApp, com modelos aprovados.
- Lembrete 24h e 2h antes, com botões de confirmar e cancelar.
- Lista de espera: ao cancelar, avisar quem está esperando o horário.
- Relatório simples: taxa de no-show, horários vagos, atendimentos do mês.

### Fase 3: Crescimento

- Integração com Google Agenda.
- Cobrança de sinal por Pix para reduzir faltas (provedor de pagamento).
- Página personalizável (logo, cores, serviços e preços).
- Multi-profissional (pequenas equipes).

---

## 4. Stack sugerida

Ajuste se preferir outra. Mantenha a separação entre regras de agenda e interface.

- **Linguagem:** TypeScript (strict)
- **Web e API:** Next.js (App Router) com rotas de API
- **Banco:** PostgreSQL (Supabase ou Neon) com Prisma ou Drizzle
- **Autenticação:** Auth.js ou Supabase Auth
- **Datas:** date-fns com date-fns-tz, ou Luxon
- **Filas e agendamento de envios (Fase 2):** Inngest, Trigger.dev ou um cron com tabela de jobs
- **E-mail:** Resend
- **Testes:** Vitest (unidade) e Playwright (fluxo principal)
- **CI:** GitHub Actions (lint, typecheck, testes)
- **Deploy:** Vercel
- **Pagamento da assinatura (depois do MVP):** Stripe, Mercado Pago ou Asaas

### Estrutura de pastas

```
/
├── CLAUDE.md
├── README.md
├── PROJETO-agenda-whatsapp.md
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (painel)/            # área logada do profissional
│       │   ├── p/[apelido]/         # página pública de agendamento
│       │   ├── c/[token]/           # confirmar ou cancelar (link único)
│       │   └── api/
│       └── lib/
├── packages/
│   └── agenda-core/                 # regras puras: slots, conflitos, janelas
│       ├── src/
│       │   ├── slots.ts             # gerar horários livres
│       │   ├── conflitos.ts
│       │   ├── janelas.ts           # antecedência mínima e cancelamento
│       │   └── mensagens.ts         # montar texto e link wa.me
│       └── tests/
├── prisma/ (ou drizzle/)
└── .github/workflows/ci.yml
```

---

## 5. Modelo de dados (rascunho)

- **Profissional:** id, nome, apelido (único, usado na URL), e-mail, fuso horário, criado em.
- **Servico:** id, profissional, nome, duração (min), preço (opcional), ativo.
- **Disponibilidade:** id, profissional, dia da semana, hora inicial, hora final.
- **Bloqueio:** id, profissional, início, fim, motivo (interno, nunca enviado ao cliente).
- **Cliente:** id, profissional, nome, telefone (formato E.164), criado em.
- **Agendamento:** id, profissional, cliente, serviço, início (UTC), fim (UTC), status (`agendado`, `confirmado`, `cancelado`, `faltou`, `realizado`), token de confirmação (aleatório e de uso único), criado em.
- **EnvioMensagem (Fase 2):** id, agendamento, tipo (`lembrete_24h`, `lembrete_2h`, `lista_espera`), canal, status, chave de idempotência, enviado em.

Índices e restrições: impedir dois agendamentos sobrepostos para o mesmo profissional (restrição no banco, além da validação na aplicação, para evitar corrida entre dois clientes escolhendo o mesmo horário).

---

## 6. Regras de negócio

### 6.1 Geração de horários livres

- A partir da disponibilidade semanal, remover bloqueios e agendamentos existentes.
- Respeitar duração do serviço e intervalo entre atendimentos.
- Respeitar antecedência mínima (por exemplo, não permitir agendar com menos de 2h) e horizonte máximo (por exemplo, 60 dias).
- Tratar mudança de fuso e horário de verão como caso de teste, mesmo que hoje o Brasil não use.

### 6.2 Conflitos e concorrência

- Reserva do horário deve ser atômica: transação com verificação de sobreposição.
- Se dois clientes tentarem o mesmo horário, o segundo recebe mensagem clara e novas opções.

### 6.3 Confirmação, cancelamento e remarcação

- O link do cliente (`/c/{token}`) permite confirmar, cancelar ou remarcar, sem login.
- Token longo, aleatório, com expiração após o horário do atendimento.
- Cancelamento dentro da janela de aviso mínimo (configurável pelo profissional) mostra a política antes de confirmar.
- Ao cancelar, o horário volta a ficar livre (e, na Fase 2, dispara a lista de espera).

### 6.4 Mensagens

Texto de lembrete (exemplo, ajustar o tom com usuários reais):

```
Olá, {nome}! Lembrando do seu horário com {profissional} em {data} às {hora}.
Confirme ou cancele aqui: {link}
```

- O texto **nunca** inclui motivo, tipo de atendimento sensível ou qualquer dado de saúde.
- Fase 1: o texto vira link `https://wa.me/{telefone}?text={texto codificado}`.
- Fase 2: o mesmo texto vira modelo aprovado na API oficial, com variáveis.

---

## 7. WhatsApp: pontos de atenção

- A automação em escala exige a **API oficial** (Meta Cloud API ou um provedor oficial), com **modelos de mensagem aprovados** e cobrança por conversa ou mensagem. Levantar custos atuais na documentação oficial antes de definir preço da assinatura.
- Não usar bibliotecas não oficiais para controlar o WhatsApp Web. Elas são mais baratas, mas podem causar banimento do número do cliente.
- Mensagens iniciadas pela empresa precisam de consentimento (opt-in). Registrar o aceite do cliente no momento do agendamento (caixa de seleção na página pública).
- Oferecer "sair" (opt-out) e respeitar.
- Para a Fase 1, o botão que abre o WhatsApp do profissional evita esses requisitos.

---

## 8. Privacidade e LGPD

- Dados coletados: nome e telefone do cliente, e o horário agendado. Nada além disso no MVP.
- Dados do profissional: nome, e-mail, apelido.
- Base legal e finalidade: execução do serviço de agendamento. Registrar o consentimento para lembretes.
- Política de privacidade e termos de uso publicados.
- Direitos do titular: o cliente deve conseguir pedir exclusão dos dados (processo simples, por e-mail, no MVP).
- Não armazenar dados de saúde. Profissionais de saúde não devem ser incentivados a escrever observações clínicas no sistema (aviso na interface).
- Backups com retenção definida e acesso restrito.

---

## 9. Interface

- Mobile first. A maior parte dos clientes vai abrir o link pelo celular, vindo do Instagram ou do WhatsApp.
- Página pública: poucos toques até o agendamento (serviço, dia, hora, nome e telefone, confirmar).
- Painel do profissional: visão do dia como tela inicial, com botão de lembrete em cada atendimento.
- Linguagem simples, sem jargão.
- Acessibilidade: contraste, navegação por teclado, labels corretos.

### Páginas

| Rota | Conteúdo |
|---|---|
| `/` | Página de apresentação e cadastro |
| `/entrar` | Login |
| `/painel` | Agenda do dia e da semana |
| `/painel/servicos` | Cadastro de serviços e durações |
| `/painel/horarios` | Disponibilidade e bloqueios |
| `/painel/configuracoes` | Política de cancelamento, mensagem de lembrete, fuso |
| `/p/{apelido}` | Página pública de agendamento |
| `/c/{token}` | Confirmar, cancelar ou remarcar |

---

## 10. Validação de demanda (antes de construir demais)

1. Conversar com 5 a 10 profissionais autônomos (amigos, conhecidos, grupos da sua área). Perguntar quanto perdem com faltas, como marcam hoje e o que já tentaram.
2. Construir a Fase 1 e entregar para 3 a 5 deles, de graça.
3. Medir: quantos agendamentos por semana, quantos lembretes enviados pelo botão, queda de faltas relatada.
4. Só então implementar a Fase 2 e cobrar. Perguntar diretamente: "pagaria R$ 29 por mês pelo envio automático?"
5. Registrar aprendizados num arquivo `APRENDIZADOS.md` do repositório. Isso também serve de conteúdo para o portfólio.

---

## 11. Testes (obrigatórios)

- Geração de horários: disponibilidade simples, com bloqueios, com agendamentos existentes, nos limites do dia, antecedência mínima, horizonte máximo.
- Conflitos: dois pedidos simultâneos para o mesmo horário (apenas um vence).
- Janela de cancelamento: antes, exatamente no limite e depois.
- Tokens: expiração, uso indevido, token inexistente.
- Fusos: profissional e cliente em fusos diferentes, virada de dia.
- Mensagens: o texto gerado nunca contém campos proibidos (teste que falha se motivo ou observação aparecer).
- Fase 2: idempotência dos envios (rodar o job duas vezes envia uma vez só).
- Teste de ponta a ponta (Playwright): cliente agenda, profissional vê, cliente confirma, cliente cancela.

---

## 12. Monetização

- **Plano gratuito:** até X agendamentos por mês e botão de lembrete manual. Serve de vitrine.
- **Plano pago (R$ 19 a R$ 39 por mês, a validar):** envio automático, lista de espera, relatórios, página personalizada.
- **Cobrança da assinatura:** Stripe, Mercado Pago ou Asaas, com Pix e cartão.
- Possível complemento: indicação de ferramentas (emissor de nota, conta PJ) como afiliado, com identificação clara. Cuidado para não poluir a experiência.
- Calcular o custo por mensagem da API oficial antes de fixar preço e limites de cada plano.

---

## 13. README e portfólio

O README do repositório deve ter:

- Descrição em uma frase, print ou GIF do fluxo (agendar, confirmar).
- Link da demo online com um profissional de exemplo.
- Diagrama simples da arquitetura (cliente, página pública, API, banco, fila, WhatsApp).
- Como rodar localmente, rodar testes e contribuir.
- Seção "Decisões técnicas": por que reserva atômica, por que UTC, por que API oficial.
- Seção "Privacidade e LGPD".
- Badges: CI e licença.

---

## 14. Roadmap em tarefas para o Claude Code

Peça uma tarefa por vez e revise cada uma antes de seguir.

1. **Setup:** projeto Next.js com TypeScript strict, ESLint, Prettier, Vitest, CI, banco local (Docker) e migrações.
2. **Modelo de dados:** esquema do banco, restrição contra sobreposição e seed com um profissional de exemplo.
3. **Pacote agenda-core:** geração de horários, conflitos e janelas, com testes primeiro.
4. **Autenticação e cadastro do profissional.**
5. **Configuração de serviços, disponibilidade e bloqueios.**
6. **Página pública de agendamento** com reserva atômica e validações.
7. **Painel da agenda** com visão do dia e da semana.
8. **Links de confirmar, cancelar e remarcar** (token único).
9. **Botão de lembrete manual** (`wa.me`) e e-mails transacionais.
10. **Política de privacidade, termos, consentimento e exclusão de dados.**
11. **Deploy, monitoramento de erros e analytics básico.**
12. **README, testes de ponta a ponta e demonstração.**
13. **Fase 2:** integração com a API oficial do WhatsApp, fila de envios, idempotência, lista de espera e relatório.

### Prompt inicial sugerido

```
Leia PROJETO-agenda-whatsapp.md e o CLAUDE.md. Execute apenas a tarefa 1
(setup do projeto). Não implemente regras de agenda ainda. Ao final, rode lint,
typecheck e testes e me diga o resultado e o que ficou pendente.
```

### Prompt para o núcleo de regras

```
Execute a tarefa 3. Crie o pacote agenda-core com testes primeiro (TDD):
geração de horários livres, detecção de conflitos e janelas de cancelamento.
Use UTC internamente. Cubra os casos listados na seção 11. Mostre os testes
passando antes de integrar qualquer coisa com o banco.
```

---

## 15. Critérios de pronto do MVP (Fase 1)

- [ ] Profissional cria conta, configura serviços e horários
- [ ] Cliente agenda pela página pública sem login
- [ ] Impossível haver dois agendamentos no mesmo horário (testado com concorrência)
- [ ] Confirmar, cancelar e remarcar por link único, com expiração
- [ ] Botão de lembrete abre o WhatsApp com a mensagem pronta
- [ ] Nenhum dado de saúde coletado ou enviado
- [ ] Política de privacidade, termos e consentimento publicados
- [ ] CI verde, regras de agenda cobertas por testes
- [ ] Demo online e README completo
- [ ] Pelo menos 3 profissionais reais testaram e deram retorno