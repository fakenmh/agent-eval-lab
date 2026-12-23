# Agent Eval Lab

**JavaScript · Node.js · Testes automatizados · Agentes conversacionais**

Laboratório educacional de avaliação de agentes, criado para demonstrar como transformar regras de atendimento em testes reproduzíveis. O foco é validar não apenas a resposta, mas também a execução correta de ferramentas e o estado de cada conversa.

## Problema e solução

Um agente que entende o assunto de uma mensagem ainda pode executar a ação errada. Por exemplo, mencionar a data de devolução ao solicitar uma cotação não deve disparar automaticamente um guia de devolução.

O laboratório separa a classificação da intenção das regras que autorizam um efeito externo e utiliza um adaptador simulado para testar esse comportamento sem contatar nenhuma API.

```mermaid
flowchart LR
  A[Mensagem fictícia] --> B[Classificador simulado]
  B --> C[Regras e estado da conversa]
  C --> D[Adaptador de envio simulado]
  C --> E[Sem efeito ou encaminhamento humano]
  D --> F[Confirmação, falha ou reconciliação]
  F --> C
```

## Executar localmente

Requisito: **Node.js 22 ou superior**. Sem bibliotecas externas, credenciais ou serviços de terceiros.

```bash
npm test
npm run demo
```

A demonstração imprime a decisão e a quantidade de chamadas à ferramenta simulada a cada turno. Exemplo:

| Mensagem | Decisão | Chamadas acumuladas |
|---|---|---:|
| Quero retirar sexta e devolver domingo. Qual o valor da diária? | Cotação | 0 |
| Como faço para devolver? | Guia enviado | 1 |
| Como faço para devolver? | Já enviado | 1 |
| Quero falar com um atendente. | Atendimento humano | 1 |
| Como faço para devolver? | Bloqueado pelo handoff | 1 |

## Cobertura dos testes

| Cenário | Comportamento esperado |
|---|---|
| Cotação que contém data de devolução | Não aciona a ferramenta |
| Pedido direto de guia | Aciona uma vez e valida a confirmação |
| Repetição após confirmação | Não reenvia |
| Encaminhamento humano | Interrompe as ações do agente |
| Resposta de sucesso sem identificador | Exige reconciliação |
| Falha explícita de não envio | Permite nova tentativa |
| Erro ambíguo/timeout | Não tenta enviar cegamente |
| Conversas diferentes | Mantém estados independentes |

**Validação local:** 8 de 8 testes aprovados no Node.js 24.24.0. O workflow incluído configura testes no GitHub Actions para Node.js 22 e 24 quando publicado; a execução remota ainda não foi realizada.

## Estrutura

```text
src/agent.js           Classificador demonstrativo, regras e estado
src/demo.js            Exemplo de conversa em vários turnos
test/agent.test.js     Testes de decisões e chamadas de ferramentas
.github/workflows/ci.yml  Configuração de integração contínua
```

## Limites e próximos passos

- Trata-se de um exemplo independente com entradas e respostas fictícias, não de uma implementação de cliente ou de resultados de produção.
- O classificador usa expressões regulares determinísticas; não há LLM, medidas de precisão de modelos ou conexão de WhatsApp/n8n.
- A sessão vive em memória e pressupõe que as mensagens de uma mesma conversa sejam processadas sequencialmente.
- Um sistema real precisaria de persistência, serialização por conversa, identificação idempotente dos eventos e reconciliação de entregas ambíguas. A reconciliação em si não está implementada.
- Um passo futuro seria substituir o classificador por uma inferência estruturada de um modelo e manter os mesmos testes de autorização de efeitos.

## English summary

A dependency-free Node.js conversational agent evaluation lab, using synthetic scenarios and a deterministic classifier. It demonstrates tool-call guards, per-conversation state, human handoff, explicit delivery confirmation and conservative handling of ambiguous failures. Run `npm test` and `npm run demo`. No API credentials or real customer data required.
