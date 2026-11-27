# token-pace

🇧🇷 Português · [🇺🇸 English](README.en.md) · [🇪🇸 Español](README.es.md)

Para quem usa o Claude Code no plano Pro (ou Max) e não quer ver a cota semanal acabar na quinta com o reset só no sábado.

![token-pace em ação](docs/demo-pt.gif)

Funciona no plano Pro e no Max. Quem usa o Claude Code por chave de API não tem cota semanal: a barra mostra só o contexto, o modelo e a sessão, e o resto segue igual.

## Instalar

No terminal, dentro do Claude Code:

```
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

Responda `y` para adicionar a fonte e aperte Enter para instalar só para você. A barra já aparece na sessão atual.

Pelo shell, fora do Claude Code:

```
claude plugin install token-pace --marketplace JoseTorquato/token-pace
```

No app desktop, onde o `/plugin` não roda: clique no + ao lado da caixa de mensagem, depois em **Plugins** e em **Add marketplace**, informe `JoseTorquato/token-pace` e clique em **Add plugin**.

**Instalou antes com o nome `uso-tokens`?** O mod passou a se chamar `token-pace`. Remova o antigo e instale o novo:

```
/plugin uninstall uso-tokens
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

As preferências (modo da barra, idioma) começam do zero no nome novo, e o comando passou de `/uso` para `/pace`, com as opções em inglês.

## Do seu jeito

| Comando | O que faz |
| --- | --- |
| `/pace` | Abre o painel; de novo, fecha |
| `/pace full` | Barra com os números (cota, contexto, modelo) e as dicas. É o padrão |
| `/pace tips` | Só a linha de dica, quando houver algo a dizer |
| `/pace off` | Sem barra, sem dicas, sem perguntas. O `/pace` continua abrindo o painel |
| `/pace pin` | O painel abre sozinho em toda sessão (de novo, solta) |
| `/pace language en` | Muda o idioma: `pt`, `en`, `es` ou `auto` (segue o do sistema, o padrão) |
| `/pace compact 60` | O mod roda `/compact` sozinho quando o contexto passar de 60% (de 40 a 90). `/pace compact off` desliga. Vem desligado |
| `/pace legend` | Abre a legenda: o que cada símbolo, cor e número quer dizer |
| `/pace hide` | Esconde nomes de projeto, servidor MCP e subagente (vira "projeto A", "servidor 1"), bom para print. De novo, mostra |

As mesmas opções ficam no topo do painel, como botões: teclas `1` completa, `2` só dicas, `3` desligada, `p` painel fixo, `l` idioma, `m` ocultar nomes, `h` legenda. A escolha fica guardada para as próximas sessões.

## O que aparece

**Barra acima do prompt**, sempre visível:

```
semana ███████┃░░░░ 62% · hoje 9% de 15% │ 5h 23% │ contexto 41% │ modelo opus │ sessão 380 mil tok │ /pace
dica · Contexto em 72%: cada mensagem relê tudo e gasta mais cota. Mudou de assunto? /clear. ...
```

- `┃` é a meta de hoje: até onde a semana pode ir no fim do dia para a cota durar até o reset. No painel, o valor aparece ao lado (`10% · meta hoje ┃ 26,4%`).
- "hoje 9% de 15%" é o orçamento do dia: o que falta da cota dividido pelos dias de trabalho até o reset.
- As cores seguem o ritmo. Verde está no ritmo, amarelo está perto do orçamento do dia e vermelho passou dele ou a cota vai faltar.

**`/pace`** abre o painel, dividido em cinco partes:

1. **Sua cota da semana**: semana, hoje (contra o orçamento) e janela de 5h, com o dia e a hora em que a cota volta.
2. **Para onde foi a semana**: quanto cada projeto pesou desde o início da janela da cota. É estimativa pelos tokens, porque a Anthropic não informa a cota por projeto.
3. **Contexto**: gráfico do contexto turno a turno, com uma linha nos 70%. Mostra também o que ocupa a janela (conversa, ferramentas, MCP, memória) e quais servidores MCP estão carregados sem uso.
4. **Esta sessão**: tokens por etapa (turno) e por subagente, mais um guia rápido de qual modelo usar para cada tipo de tarefa.
5. **Últimos 7 dias**: tokens por dia e por modelo, lidos dos JSONL em `~/.claude/projects`.

## Dicas na hora certa

No máximo uma por turno, com o que pode travar o trabalho primeiro. Cada uma aparece uma vez (por dia, por janela ou por sessão), na linha "dica", até a próxima mensagem. As de cota (1 a 4) também aparecem como aviso flutuante.

1. Cota semanal em 90% ou mais
2. Janela de 5h em 80% ou mais, com a hora em que libera
3. "Nesse passo a cota semanal acaba quinta, antes de voltar"
4. Orçamento de hoje esgotado
5. Contexto em 85% e depois em 70%: `/compact` ou `/clear`
6. Volta de uma pausa maior que a validade do cache (5 min ou 1 h, pelo que a última resposta gravou): a próxima mensagem relê tudo a preço cheio, então se for outro assunto, `/clear` antes
7. Servidores MCP carregados e sem uso ocupando contexto
8. Três tarefas pequenas seguidas no Opus: `/model sonnet`
9. Primeira resposta do dia: quanto cabe hoje

## "Tem certeza desse modelo para essa tarefa?"

Quando a mensagem parece simples (tradução, resumo, legenda, título, formatação, pergunta rápida, git) e você está no Opus, o mod pergunta antes de enviar se quer responder com o Sonnet. As opções são três:

- **Usar Sonnet nesta**: só essa resposta vai para o Sonnet. O `/model` continua o mesmo.
- **Subagente Haiku** (ou Sonnet, para resumo e revisão de texto): o Claude passa a tarefa, com o texto completo, a um subagente barato que não relê a conversa. Numa conversa grande, é a opção mais barata e vem primeiro.
- **Manter**: segue no modelo atual.
- **Não perguntar hoje**: a pergunta não volta mais naquele dia.

Se você escolher manter o modelo, a pergunta não volta por 15 minutos. Com a conversa já grande (mais de 60 mil tokens de contexto), ela aparece avisando que trocar nessa hora relê tudo sem cache e costuma sair mais caro naquela mensagem; o padrão passa a ser manter, mas a escolha continua sua. Se a tarefa parece pesada e você está no Haiku, aparece uma dica sugerindo o Sonnet.

## Privacidade

Tudo fica na máquina e nada é enviado para lugar nenhum. Datas e horas usam o fuso do seu computador. Dos JSONL, o mod lê só os números de uso. O texto da mensagem que você envia é olhado por regras simples na própria máquina, só para saber se a tarefa é simples. Ele não é guardado nem mandado para nenhum modelo.

## Configuração

Em `/config`:

- `workWeekends`: conta sábado e domingo no orçamento. Padrão: desligado.
- `historyDays`: quantos dias o gráfico lê. Padrão: 8.
