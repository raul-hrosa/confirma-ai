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

Especificação completa: `PROJETO-agenda-whatsapp.md`. Executar uma tarefa do roadmap por vez.
