// Textos do mod em português, inglês e espanhol.

export type Idioma = 'pt' | 'en' | 'es'

/** Os rótulos curtos que a avaliação de tarefa devolve. */
export type Motivo =
  | 'traducao'
  | 'resumo'
  | 'reescrever'
  | 'revisao'
  | 'formatacao'
  | 'renomear'
  | 'pergunta'
  | 'textoCurto'
  | 'git'
  | 'conversao'
  | 'pedidoLongo'

type Dicionario = {
  // números e datas
  decimal: string
  mil: string
  mi: string
  usd: (valor: string) => string
  semanaCurta: readonly string[]
  semanaLonga: readonly string[]
  // barra
  semana: string
  hoje: string
  contexto: string
  modelo: string
  sessao: string
  dica: string
  hojeDe: (usado: string, orcamento: string) => string
  // painel
  tituloCota: string
  tituloContexto: string
  tituloSessao: string
  tituloDias: string
  janela5h: string
  ocupado: string
  libera: (hora: string) => string
  semDadosCota: string
  aguardando: string
  acabaAntes: (dia: string) => string
  naoUtil: string
  esgotado: string
  perto: string
  noRitmo: string
  volta: (quando: string) => string
  diasTrabalho: (n: number) => string
  legendaMarca: (pct: string) => string
  metaHoje: (pct: string) => string
  // para onde foi a semana
  tituloProjetos: string
  outros: string
  notaProjetos: (desde: string) => string
  semProjetos: string
  mascaraProjeto: (letra: string) => string
  mascaraServidor: (n: number) => string
  mascaraSubagente: (n: number) => string
  // legenda
  tituloLegenda: string
  legenda: readonly (readonly [string, string, string])[]
  legendaTeclas: string
  botaoLegenda: string
  botaoVoltar: string
  botaoOcultar: string
  nomesOcultos: string
  nomesVisiveis: string
  // contexto: custo por mensagem, cache frio, compactação automática
  releMsg: (tokens: string) => string
  dCacheFrio: (pausa: string, tokens: string) => string
  compactando: (pct: number, limite: number) => string
  compactou: (antes: string, depois: string) => string
  autoLigado: (limite: number) => string
  autoDesligado: string
  autoInvalido: string
  autoLinha: (limite: number) => string
  graficoEmBreve: string
  legendaGrafico: string
  mcpCarregado: string
  usado: string
  semUso: string
  nenhumTurno: string
  subagentes: string
  qualModelo: string
  usoOpus: string
  usoSonnet: string
  usoHaiku: string
  equivalenteApi: (valor: string) => string
  legendaDias: string
  lendoHistorico: string
  rodapeDias: string
  sub: string
  ferr: (n: number) => string
  de: string
  categorias: Record<string, string>
  // controles
  barra: string
  completa: string
  soDicas: string
  desligada: string
  painelFixo: string
  idiomaBotao: string
  // comando
  descricaoComando: string
  dicaArgumentos: string
  modoCompleto: string
  modoDicas: string
  modoDesligado: string
  ajuda: string
  fixo: string
  solto: string
  fechado: string
  aberto: (ajuda: string) => string
  desconhecido: (arg: string, ajuda: string) => string
  idiomaDefinido: string
  idiomaAuto: string
  boasVindas: string
  // dicas
  dSemana90: (pct: number, volta: string) => string
  d5h: (pct: number, hora: string) => string
  dFim: (dia: string, volta: string) => string
  dFimCabe: (orc: string) => string
  dOrcamento: (usado: string, orc: string) => string
  dCtx85: (pct: number) => string
  dCtx70: (pct: number) => string
  dMcp: (tokens: string, nomes: string) => string
  dModelo: (n: number, modelo: string) => string
  dBomDia: (pct: number, volta: string) => string
  dBomDiaCabe: (orc: string) => string
  // pergunta do modelo
  haikuPesado: (motivo: string) => string
  perguntaGrande: (motivo: string, modelo: string, tokens: string) => string
  opManterBarato: (modelo: string) => string
  opSonnetMesmoAssim: string
  opSubagente: (modelo: string) => string
  vaiProSubagente: (modelo: string) => string
  pergunta: (motivo: string, modelo: string) => string
  cabecalhoPergunta: string
  opSonnet: string
  opManter: (modelo: string) => string
  opNaoPerguntar: string
  vemDoSonnet: string
  motivos: Record<Motivo, string>
}

const pt: Dicionario = {
  decimal: ',',
  mil: ' mil',
  mi: ' mi',
  usd: v => `US$ ${v}`,
  semanaCurta: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  semanaLonga: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
  semana: 'semana',
  hoje: 'hoje',
  contexto: 'contexto',
  modelo: 'modelo',
  sessao: 'sessão',
  dica: 'dica',
  hojeDe: (u, o) => `hoje ${u} de ${o}`,
  tituloCota: 'SUA COTA DA SEMANA',
  tituloContexto: 'CONTEXTO · o que cada mensagem relê',
  tituloSessao: 'ESTA SESSÃO · tokens por etapa',
  tituloDias: 'ÚLTIMOS 7 DIAS · esta máquina',
  janela5h: 'janela de 5h',
  ocupado: 'ocupado',
  libera: h => `libera ${h}`,
  semDadosCota: 'Sem dados de cota ainda: aparecem depois da primeira resposta.',
  aguardando: 'Aguardando a primeira resposta da API.',
  acabaAntes: d => `Nesse ritmo a cota acaba ${d}, antes de voltar.`,
  naoUtil: 'Hoje não é dia útil: o orçamento vale para os dias de trabalho.',
  esgotado: 'Orçamento de hoje esgotado: agora gasta a cota dos próximos dias.',
  perto: 'Perto do orçamento de hoje: prefira sonnet/haiku e sessões curtas.',
  noRitmo: 'No ritmo: dá para chegar até o reset.',
  volta: q => `Volta ${q}`,
  diasTrabalho: n => ` · ${n} dia${n === 1 ? '' : 's'} de trabalho até lá`,
  legendaMarca: p => `┃ na barra = até onde a semana pode ir hoje (${p})`,
  metaHoje: p => `meta hoje ┃ ${p}`,
  tituloProjetos: 'PARA ONDE FOI A SEMANA · por projeto',
  outros: 'outros',
  notaProjetos: d => `% dos tokens desde ${d} (estimativa: a cota não vem por projeto)`,
  semProjetos: 'Lendo o histórico em segundo plano…',
  mascaraProjeto: l => `projeto ${l}`,
  mascaraServidor: n => `servidor ${n}`,
  mascaraSubagente: n => `subagente ${n}`,
  tituloLegenda: 'LEGENDA · o que cada coisa quer dizer',
  legenda: [
    ['┃', 'text', 'meta de hoje: até onde a semana pode ir no fim do dia para a cota durar até o reset'],
    ['█', 'success', 'verde: no ritmo · contexto abaixo de 50%'],
    ['█', 'warning', 'amarelo: perto do orçamento do dia · contexto entre 50% e 70%'],
    ['█', 'error', 'vermelho: passou do orçamento ou a cota vai faltar · contexto acima de 70%'],
    ['hoje', 'dim', '"hoje 4% de 15%": quanto da semana você gastou hoje, contra o orçamento do dia'],
    ['5h', 'dim', 'a janela de 5 horas do plano e a hora em que ela libera'],
    ['▁▃▅▇', 'success', 'gráfico do contexto: uma coluna por turno; a linha ── marca 70%'],
    ['✓ ○', 'warning', 'servidor MCP usado nesta sessão (✓) ou carregado sem uso (○), pesando em toda mensagem'],
    ['■', 'claude', 'opus'],
    ['■', 'suggestion', 'sonnet'],
    ['■', 'success', 'haiku'],
    ['/msg', 'dim', '"relê 144 mil/msg": o contexto que cada mensagem relê; menos contexto, menos cota'],
    ['tokens', 'dim', 'entrada + saída + cache escrito; o cache lido fica de fora (é barato)'],
    ['%', 'dim', '"por projeto" é estimativa pelos tokens: a Anthropic não informa a cota por projeto'],
  ],
  legendaTeclas: 'teclas: 1 2 3 modo da barra · p painel fixo · l idioma · m ocultar nomes · h legenda',
  botaoLegenda: '? legenda',
  botaoVoltar: '← painel',
  botaoOcultar: 'ocultar nomes',
  nomesOcultos: 'Nomes ocultos: projetos, servidores MCP e subagentes viram "projeto A", "servidor 1"… Bom para print. /pace hide de novo mostra.',
  nomesVisiveis: 'Nomes visíveis de novo.',
  releMsg: x => `relê ${x}/msg`,
  dCacheFrio: (p, x) =>
    `Pausa de ${p}: o cache provavelmente expirou e a próxima mensagem relê ${x} tokens a preço cheio. Vai mudar de assunto? /clear antes sai mais barato.`,
  compactando: (p, l) => `Compactando: contexto em ${p}% (seu limite é ${l}%).`,
  compactou: (a, d) => `Compactado: ${a} → ${d} tokens.`,
  autoLigado: l => `Compactação automática ligada: o mod roda /compact quando o contexto passar de ${l}%. Para desligar: /pace compact off.`,
  autoDesligado: 'Compactação automática desligada.',
  autoInvalido: 'Use /pace compact 40 a 90 (o % do contexto), ou /pace compact off.',
  autoLinha: l => `compacta sozinho em ${l}%`,
  graficoEmBreve: 'O gráfico turno a turno aparece a partir da próxima resposta.',
  legendaGrafico: '     cada coluna é um turno · passou dos 70%: /compact ou sessão nova',
  mcpCarregado: 'MCP carregado (pesa em toda mensagem):',
  usado: '  ✓ usado',
  semUso: '  ○ sem uso',
  nenhumTurno: 'Nenhum turno ainda.',
  subagentes: 'Subagentes:',
  qualModelo: 'Qual modelo usar:',
  usoOpus: 'tarefa difícil, código grande, decisão',
  usoSonnet: 'o dia a dia',
  usoHaiku: 'texto curto, tradução, formatação',
  equivalenteApi: v => `Equivalente em API: ${v} (estimativa; no plano não é cobrado assim)`,
  legendaDias: 'tokens*',
  lendoHistorico: 'Lendo o histórico em segundo plano…',
  rodapeDias: 'tokens = entrada + saída + cache escrito (cache lido fica de fora)',
  sub: ' (sub)',
  ferr: n => ` · ${n} ferr.`,
  de: 'de',
  categorias: {
    mcp: 'MCP',
    conversa: 'Conversa',
    prompt: 'Prompt sistema',
    ferramentas: 'Ferramentas',
    memoria: 'CLAUDE.md',
    agentes: 'Agentes',
    skills: 'Skills',
    comandos: 'Comandos',
  },
  barra: 'barra:',
  completa: 'completa',
  soDicas: 'só dicas',
  desligada: 'desligada',
  painelFixo: 'painel fixo',
  idiomaBotao: 'idioma',
  descricaoComando: 'Painel de uso da cota; também liga, desliga ou deixa só as dicas',
  dicaArgumentos: '[full | tips | off | pin | language pt|en|es | legend | hide | compact 60|off]',
  modoCompleto: 'Barra completa: números da cota, do contexto e do modelo, mais as dicas.',
  modoDicas: 'Só dicas: a linha aparece apenas quando há algo a dizer.',
  modoDesligado: 'Desligado: sem barra, sem dicas e sem perguntas. O /pace continua abrindo o painel.',
  ajuda:
    'Como usar: /pace abre ou fecha o painel · /pace full · /pace tips · /pace off · /pace pin (painel abre sozinho em toda sessão) · /pace language pt|en|es|auto · /pace legend · /pace hide · /pace compact 60|off.',
  fixo: 'Painel fixo: abre sozinho em toda sessão. Para soltar: /pace pin de novo.',
  solto: 'Painel solto: só abre com /pace.',
  fechado: 'Painel fechado. /pace abre de novo.',
  aberto: a => `Painel aberto. ${a}`,
  desconhecido: (arg, a) => `Não conheço "${arg}". ${a}`,
  idiomaDefinido: 'Idioma: português.',
  idiomaAuto: 'Idioma automático: segue o do sistema.',
  boasVindas: 'token-pace ligado. /pace abre o painel · /pace tips deixa só as dicas · /pace off desliga · /pace language en|es muda o idioma.',
  dSemana90: (p, v) => `Cota semanal em ${p}%, volta ${v}. Guarde para o essencial: sonnet ou haiku, sessões curtas, /clear entre assuntos.`,
  d5h: (p, h) => `Janela de 5h em ${p}%, libera às ${h}. Bom momento para uma pausa ou para um modelo mais leve.`,
  dFim: (d, v) => `Nesse passo a cota semanal acaba ${d}, antes de voltar (${v}).`,
  dFimCabe: o => ` Para chegar lá, hoje cabem ~${o}.`,
  dOrcamento: (u, o) => `Você já usou o orçamento de hoje (${u} de ${o} da semana). Daqui em diante está gastando a cota dos próximos dias.`,
  dCtx85: p => `Contexto em ${p}%: cada mensagem relê tudo isso. Rode /compact agora, ou /clear se mudou de assunto.`,
  dCtx70: p => `Contexto em ${p}%: cada mensagem relê tudo e gasta mais cota. Mudou de assunto? /clear. Mesmo assunto? /compact.`,
  dMcp: (t, n) => `Servidores MCP sem uso nesta sessão ocupam ${t} tokens em toda mensagem (${n}). Desligue o que não usa em /mcp.`,
  dModelo: (n, m) => `${n} tarefas pequenas seguidas no ${m}: /model sonnet ou haiku resolve gastando bem menos cota.`,
  dBomDia: (p, v) => `Semana em ${p}%, volta ${v}.`,
  dBomDiaCabe: o => ` Para chegar lá, hoje cabem ~${o}.`,
  haikuPesado: m => `Isso parece trabalho pesado (${m}) e você está no Haiku. Ele pode errar e o retrabalho sai mais caro: /model sonnet.`,
  perguntaGrande: (m, mod, t) =>
    `Tarefa simples (${m}), mas esta conversa já tem ${t} tokens. O mais barato é um subagente: ele recebe só o necessário, sem reler a conversa. Trocar o modelo desta resposta relê tudo sem cache e costuma sair mais caro.`,
  opManterBarato: m => `Manter ${m} (mais barato aqui)`,
  opSonnetMesmoAssim: 'Usar Sonnet mesmo assim',
  opSubagente: m => `Subagente ${m} (não relê a conversa)`,
  vaiProSubagente: m => `Esta tarefa vai para um subagente ${m}: ele recebe só o necessário, sem reler a conversa.`,
  pergunta: (m, mod) => `Parece uma tarefa simples (${m}). Fazer com um modelo mais barato? O ${mod} gasta bem mais cota.`,
  cabecalhoPergunta: 'Modelo',
  opSonnet: 'Usar Sonnet nesta',
  opManter: m => `Manter ${m}`,
  opNaoPerguntar: 'Não perguntar hoje',
  vemDoSonnet: 'Esta resposta vem do Sonnet. Para trocar de vez: /model sonnet.',
  motivos: {
    traducao: 'tradução',
    resumo: 'resumo',
    reescrever: 'reescrever texto',
    revisao: 'revisão de texto',
    formatacao: 'formatação',
    renomear: 'renomear',
    pergunta: 'pergunta rápida',
    textoCurto: 'texto curto',
    git: 'git',
    conversao: 'conversão',
    pedidoLongo: 'pedido longo',
  },
}

const en: Dicionario = {
  decimal: '.',
  mil: 'k',
  mi: 'M',
  usd: v => `$${v}`,
  semanaCurta: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  semanaLonga: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  semana: 'week',
  hoje: 'today',
  contexto: 'context',
  modelo: 'model',
  sessao: 'session',
  dica: 'tip',
  hojeDe: (u, o) => `today ${u} of ${o}`,
  tituloCota: 'YOUR WEEKLY QUOTA',
  tituloContexto: 'CONTEXT · what every message re-reads',
  tituloSessao: 'THIS SESSION · tokens per turn',
  tituloDias: 'LAST 7 DAYS · this machine',
  janela5h: '5h window',
  ocupado: 'used',
  libera: h => `frees ${h}`,
  semDadosCota: 'No quota data yet: it shows up after the first response.',
  aguardando: 'Waiting for the first API response.',
  acabaAntes: d => `At this pace the quota runs out on ${d}, before it resets.`,
  naoUtil: 'Today is not a workday: the budget is spread over workdays.',
  esgotado: "Today's budget is used up: you're now spending the next days' quota.",
  perto: "Close to today's budget: prefer sonnet/haiku and short sessions.",
  noRitmo: 'On pace: the quota should last until the reset.',
  volta: q => `Resets ${q}`,
  diasTrabalho: n => ` · ${n} workday${n === 1 ? '' : 's'} left`,
  legendaMarca: p => `┃ on the bar = how far the week can go today (${p})`,
  metaHoje: p => `today's cap ┃ ${p}`,
  tituloProjetos: 'WHERE THE WEEK WENT · by project',
  outros: 'others',
  notaProjetos: d => `% of tokens since ${d} (estimate: the quota is not reported per project)`,
  semProjetos: 'Reading history in the background…',
  mascaraProjeto: l => `project ${l}`,
  mascaraServidor: n => `server ${n}`,
  mascaraSubagente: n => `subagent ${n}`,
  tituloLegenda: 'LEGEND · what everything means',
  legenda: [
    ['┃', 'text', "today's cap: how far the week can go by the end of the day for the quota to last until the reset"],
    ['█', 'success', 'green: on pace · context under 50%'],
    ['█', 'warning', "yellow: close to today's budget · context between 50% and 70%"],
    ['█', 'error', 'red: over budget or the quota will run out · context over 70%'],
    ['today', 'dim', '"today 4% of 15%": how much of the week you used today, against the daily budget'],
    ['5h', 'dim', "the plan's 5-hour window and the time it frees up"],
    ['▁▃▅▇', 'success', 'context chart: one column per turn; the ── line marks 70%'],
    ['✓ ○', 'warning', 'MCP server used this session (✓) or loaded but unused (○), weighing on every message'],
    ['■', 'claude', 'opus'],
    ['■', 'suggestion', 'sonnet'],
    ['■', 'success', 'haiku'],
    ['/msg', 'dim', '"re-reads 144k/msg": the context every message re-reads; less context, less quota'],
    ['tokens', 'dim', 'input + output + cache writes; cache reads are left out (they are cheap)'],
    ['%', 'dim', '"by project" is an estimate from tokens: Anthropic does not report the quota per project'],
  ],
  legendaTeclas: 'keys: 1 2 3 bar mode · p pinned panel · l language · m hide names · h legend',
  botaoLegenda: '? legend',
  botaoVoltar: '← panel',
  botaoOcultar: 'hide names',
  nomesOcultos: 'Names hidden: projects, MCP servers and subagents become "project A", "server 1"… Good for screenshots. /pace hide again shows them.',
  nomesVisiveis: 'Names visible again.',
  releMsg: x => `re-reads ${x}/msg`,
  dCacheFrio: (p, x) =>
    `${p} break: the cache has likely expired and the next message re-reads ${x} tokens at full price. Changing topics? /clear first is cheaper.`,
  compactando: (p, l) => `Compacting: context at ${p}% (your limit is ${l}%).`,
  compactou: (a, d) => `Compacted: ${a} → ${d} tokens.`,
  autoLigado: l => `Auto-compact on: the mod runs /compact when context passes ${l}%. To turn it off: /pace compact off.`,
  autoDesligado: 'Auto-compact off.',
  autoInvalido: 'Use /pace compact 40 to 90 (the context %), or /pace compact off.',
  autoLinha: l => `auto-compacts at ${l}%`,
  graficoEmBreve: 'The turn-by-turn chart shows up from the next response.',
  legendaGrafico: '     each column is a turn · past 70%: /compact or a new session',
  mcpCarregado: 'Loaded MCP (weighs on every message):',
  usado: '  ✓ used',
  semUso: '  ○ unused',
  nenhumTurno: 'No turns yet.',
  subagentes: 'Subagents:',
  qualModelo: 'Which model to use:',
  usoOpus: 'hard task, big codebase, decisions',
  usoSonnet: 'everyday work',
  usoHaiku: 'short text, translation, formatting',
  equivalenteApi: v => `API equivalent: ${v} (estimate; plans are not billed this way)`,
  legendaDias: 'tokens*',
  lendoHistorico: 'Reading history in the background…',
  rodapeDias: 'tokens = input + output + cache writes (cache reads left out)',
  sub: ' (sub)',
  ferr: n => ` · ${n} tools`,
  de: 'of',
  categorias: {
    mcp: 'MCP',
    conversa: 'Messages',
    prompt: 'System prompt',
    ferramentas: 'Tools',
    memoria: 'CLAUDE.md',
    agentes: 'Agents',
    skills: 'Skills',
    comandos: 'Commands',
  },
  barra: 'bar:',
  completa: 'full',
  soDicas: 'tips only',
  desligada: 'off',
  painelFixo: 'pinned panel',
  idiomaBotao: 'language',
  descricaoComando: 'Quota usage panel; also turns the bar on, off or tips only',
  dicaArgumentos: '[full | tips | off | pin | language pt|en|es | legend | hide | compact 60|off]',
  modoCompleto: 'Full bar: quota, context and model numbers, plus tips.',
  modoDicas: 'Tips only: the line shows up only when there is something to say.',
  modoDesligado: 'Off: no bar, no tips, no questions. /pace still opens the panel.',
  ajuda:
    'How to use: /pace opens or closes the panel · /pace full · /pace tips · /pace off · /pace pin (panel opens by itself every session) · /pace language pt|en|es|auto · /pace legend · /pace hide · /pace compact 60|off.',
  fixo: 'Panel pinned: it opens by itself every session. To unpin: /pace pin again.',
  solto: 'Panel unpinned: it only opens with /pace.',
  fechado: 'Panel closed. /pace opens it again.',
  aberto: a => `Panel open. ${a}`,
  desconhecido: (arg, a) => `Unknown option "${arg}". ${a}`,
  idiomaDefinido: 'Language: English.',
  idiomaAuto: "Automatic language: follows the system's.",
  boasVindas: 'token-pace is on. /pace opens the panel · /pace tips keeps only tips · /pace off turns it off · /pace language pt|es changes the language.',
  dSemana90: (p, v) => `Weekly quota at ${p}%, resets ${v}. Save it for what matters: sonnet or haiku, short sessions, /clear between topics.`,
  d5h: (p, h) => `5-hour window at ${p}%, frees up at ${h}. Good time for a break or a lighter model.`,
  dFim: (d, v) => `At this pace the weekly quota runs out on ${d}, before it resets (${v}).`,
  dFimCabe: o => ` To make it, today's budget is ~${o}.`,
  dOrcamento: (u, o) => `You've used today's budget (${u} of ${o} of the week). From here on you're spending the next days' quota.`,
  dCtx85: p => `Context at ${p}%: every message re-reads all of it. Run /compact now, or /clear if you changed topics.`,
  dCtx70: p => `Context at ${p}%: every message re-reads it all and costs more quota. New topic? /clear. Same topic? /compact.`,
  dMcp: (t, n) => `MCP servers unused this session take ${t} tokens on every message (${n}). Turn off what you don't use in /mcp.`,
  dModelo: (n, m) => `${n} small tasks in a row on ${m}: /model sonnet or haiku does this for far less quota.`,
  dBomDia: (p, v) => `Week at ${p}%, resets ${v}.`,
  dBomDiaCabe: o => ` To make it, today's budget is ~${o}.`,
  haikuPesado: m => `This looks like heavy work (${m}) and you're on Haiku. It may get it wrong and the rework costs more: /model sonnet.`,
  perguntaGrande: (m, mod, t) =>
    `Simple task (${m}), but this conversation already holds ${t} tokens. The cheapest is a subagent: it gets only what it needs, without re-reading the conversation. Switching this answer's model re-reads it all without cache and usually costs more.`,
  opManterBarato: m => `Keep ${m} (cheaper here)`,
  opSonnetMesmoAssim: 'Use Sonnet anyway',
  opSubagente: m => `${m[0]?.toUpperCase() ?? ''}${m.slice(1)} subagent (doesn't re-read the chat)`,
  vaiProSubagente: m => `This task goes to a ${m} subagent: it gets only what it needs, without re-reading the conversation.`,
  pergunta: (m, mod) => `This looks like a simple task (${m}). Do it with a cheaper model? ${mod} uses far more quota.`,
  cabecalhoPergunta: 'Model',
  opSonnet: 'Use Sonnet for this',
  opManter: m => `Keep ${m}`,
  opNaoPerguntar: "Don't ask today",
  vemDoSonnet: 'This answer comes from Sonnet. To switch for good: /model sonnet.',
  motivos: {
    traducao: 'translation',
    resumo: 'summary',
    reescrever: 'rewriting',
    revisao: 'proofreading',
    formatacao: 'formatting',
    renomear: 'renaming',
    pergunta: 'quick question',
    textoCurto: 'short copy',
    git: 'git',
    conversao: 'conversion',
    pedidoLongo: 'long request',
  },
}

const es: Dicionario = {
  decimal: ',',
  mil: ' mil',
  mi: ' M',
  usd: v => `US$ ${v}`,
  semanaCurta: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  semanaLonga: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  semana: 'semana',
  hoje: 'hoy',
  contexto: 'contexto',
  modelo: 'modelo',
  sessao: 'sesión',
  dica: 'consejo',
  hojeDe: (u, o) => `hoy ${u} de ${o}`,
  tituloCota: 'TU CUOTA SEMANAL',
  tituloContexto: 'CONTEXTO · lo que cada mensaje relee',
  tituloSessao: 'ESTA SESIÓN · tokens por turno',
  tituloDias: 'ÚLTIMOS 7 DÍAS · esta máquina',
  janela5h: 'ventana de 5h',
  ocupado: 'ocupado',
  libera: h => `libera ${h}`,
  semDadosCota: 'Todavía no hay datos de cuota: aparecen después de la primera respuesta.',
  aguardando: 'Esperando la primera respuesta de la API.',
  acabaAntes: d => `A este ritmo la cuota se acaba el ${d}, antes de reiniciarse.`,
  naoUtil: 'Hoy no es día laborable: el presupuesto se reparte entre los días de trabajo.',
  esgotado: 'Presupuesto de hoy agotado: ahora gastas la cuota de los próximos días.',
  perto: 'Cerca del presupuesto de hoy: mejor sonnet/haiku y sesiones cortas.',
  noRitmo: 'Al ritmo: la cuota alcanza hasta el reinicio.',
  volta: q => `Se reinicia ${q}`,
  diasTrabalho: n => ` · ${n} día${n === 1 ? '' : 's'} laborable${n === 1 ? '' : 's'} hasta entonces`,
  legendaMarca: p => `┃ en la barra = hasta dónde puede llegar la semana hoy (${p})`,
  metaHoje: p => `meta hoy ┃ ${p}`,
  tituloProjetos: 'A DÓNDE FUE LA SEMANA · por proyecto',
  outros: 'otros',
  notaProjetos: d => `% de los tokens desde ${d} (estimación: la cuota no viene por proyecto)`,
  semProjetos: 'Leyendo el historial en segundo plano…',
  mascaraProjeto: l => `proyecto ${l}`,
  mascaraServidor: n => `servidor ${n}`,
  mascaraSubagente: n => `subagente ${n}`,
  tituloLegenda: 'LEYENDA · qué significa cada cosa',
  legenda: [
    ['┃', 'text', 'meta de hoy: hasta dónde puede llegar la semana al final del día para que la cuota dure hasta el reinicio'],
    ['█', 'success', 'verde: al ritmo · contexto bajo el 50%'],
    ['█', 'warning', 'amarillo: cerca del presupuesto de hoy · contexto entre 50% y 70%'],
    ['█', 'error', 'rojo: pasaste el presupuesto o la cuota no alcanza · contexto sobre el 70%'],
    ['hoy', 'dim', '"hoy 4% de 15%": cuánto de la semana gastaste hoy, contra el presupuesto del día'],
    ['5h', 'dim', 'la ventana de 5 horas del plan y la hora en que se libera'],
    ['▁▃▅▇', 'success', 'gráfico del contexto: una columna por turno; la línea ── marca el 70%'],
    ['✓ ○', 'warning', 'servidor MCP usado en esta sesión (✓) o cargado sin uso (○), pesando en cada mensaje'],
    ['■', 'claude', 'opus'],
    ['■', 'suggestion', 'sonnet'],
    ['■', 'success', 'haiku'],
    ['/msg', 'dim', '"relee 144 mil/msg": el contexto que relee cada mensaje; menos contexto, menos cuota'],
    ['tokens', 'dim', 'entrada + salida + caché escrita; la caché leída queda fuera (es barata)'],
    ['%', 'dim', '"por proyecto" es una estimación por tokens: Anthropic no informa la cuota por proyecto'],
  ],
  legendaTeclas: 'teclas: 1 2 3 modo de la barra · p panel fijo · l idioma · m ocultar nombres · h leyenda',
  botaoLegenda: '? leyenda',
  botaoVoltar: '← panel',
  botaoOcultar: 'ocultar nombres',
  nomesOcultos: 'Nombres ocultos: proyectos, servidores MCP y subagentes pasan a "proyecto A", "servidor 1"… Bueno para capturas. /pace hide otra vez los muestra.',
  nomesVisiveis: 'Nombres visibles otra vez.',
  releMsg: x => `relee ${x}/msg`,
  dCacheFrio: (p, x) =>
    `Pausa de ${p}: la caché probablemente expiró y el próximo mensaje relee ${x} tokens a precio completo. ¿Cambias de tema? /clear antes sale más barato.`,
  compactando: (p, l) => `Compactando: contexto al ${p}% (tu límite es ${l}%).`,
  compactou: (a, d) => `Compactado: ${a} → ${d} tokens.`,
  autoLigado: l => `Compactación automática activada: el mod ejecuta /compact cuando el contexto pase del ${l}%. Para apagarla: /pace compact off.`,
  autoDesligado: 'Compactación automática apagada.',
  autoInvalido: 'Usa /pace compact 40 a 90 (el % del contexto), o /pace compact off.',
  autoLinha: l => `compacta solo al ${l}%`,
  graficoEmBreve: 'El gráfico turno a turno aparece desde la próxima respuesta.',
  legendaGrafico: '     cada columna es un turno · pasado el 70%: /compact o sesión nueva',
  mcpCarregado: 'MCP cargado (pesa en cada mensaje):',
  usado: '  ✓ usado',
  semUso: '  ○ sin uso',
  nenhumTurno: 'Aún no hay turnos.',
  subagentes: 'Subagentes:',
  qualModelo: 'Qué modelo usar:',
  usoOpus: 'tarea difícil, código grande, decisiones',
  usoSonnet: 'el día a día',
  usoHaiku: 'texto corto, traducción, formato',
  equivalenteApi: v => `Equivalente en API: ${v} (estimación; el plan no se cobra así)`,
  legendaDias: 'tokens*',
  lendoHistorico: 'Leyendo el historial en segundo plano…',
  rodapeDias: 'tokens = entrada + salida + caché escrita (la caché leída queda fuera)',
  sub: ' (sub)',
  ferr: n => ` · ${n} herr.`,
  de: 'de',
  categorias: {
    mcp: 'MCP',
    conversa: 'Conversación',
    prompt: 'Prompt sistema',
    ferramentas: 'Herramientas',
    memoria: 'CLAUDE.md',
    agentes: 'Agentes',
    skills: 'Skills',
    comandos: 'Comandos',
  },
  barra: 'barra:',
  completa: 'completa',
  soDicas: 'solo consejos',
  desligada: 'apagada',
  painelFixo: 'panel fijo',
  idiomaBotao: 'idioma',
  descricaoComando: 'Panel de uso de la cuota; también enciende, apaga o deja solo los consejos',
  dicaArgumentos: '[full | tips | off | pin | language pt|en|es | legend | hide | compact 60|off]',
  modoCompleto: 'Barra completa: números de cuota, contexto y modelo, más los consejos.',
  modoDicas: 'Solo consejos: la línea aparece solo cuando hay algo que decir.',
  modoDesligado: 'Apagado: sin barra, sin consejos y sin preguntas. /pace sigue abriendo el panel.',
  ajuda:
    'Cómo usar: /pace abre o cierra el panel · /pace full · /pace tips · /pace off · /pace pin (el panel se abre solo en cada sesión) · /pace language pt|en|es|auto · /pace legend · /pace hide · /pace compact 60|off.',
  fixo: 'Panel fijo: se abre solo en cada sesión. Para soltarlo: /pace pin otra vez.',
  solto: 'Panel suelto: solo se abre con /pace.',
  fechado: 'Panel cerrado. /pace lo abre otra vez.',
  aberto: a => `Panel abierto. ${a}`,
  desconhecido: (arg, a) => `No conozco "${arg}". ${a}`,
  idiomaDefinido: 'Idioma: español.',
  idiomaAuto: 'Idioma automático: sigue el del sistema.',
  boasVindas: 'token-pace activo. /pace abre el panel · /pace tips deja solo los consejos · /pace off lo apaga · /pace language pt|en cambia el idioma.',
  dSemana90: (p, v) => `Cuota semanal al ${p}%, se reinicia ${v}. Guárdala para lo esencial: sonnet o haiku, sesiones cortas, /clear entre temas.`,
  d5h: (p, h) => `Ventana de 5h al ${p}%, se libera a las ${h}. Buen momento para una pausa o un modelo más ligero.`,
  dFim: (d, v) => `A este paso la cuota semanal se acaba el ${d}, antes de reiniciarse (${v}).`,
  dFimCabe: o => ` Para llegar, hoy caben ~${o}.`,
  dOrcamento: (u, o) => `Ya usaste el presupuesto de hoy (${u} de ${o} de la semana). Desde aquí gastas la cuota de los próximos días.`,
  dCtx85: p => `Contexto al ${p}%: cada mensaje relee todo eso. Ejecuta /compact ahora, o /clear si cambiaste de tema.`,
  dCtx70: p => `Contexto al ${p}%: cada mensaje relee todo y gasta más cuota. ¿Tema nuevo? /clear. ¿Mismo tema? /compact.`,
  dMcp: (t, n) => `Servidores MCP sin uso en esta sesión ocupan ${t} tokens en cada mensaje (${n}). Apaga lo que no uses en /mcp.`,
  dModelo: (n, m) => `${n} tareas pequeñas seguidas en ${m}: /model sonnet o haiku lo resuelve con mucha menos cuota.`,
  dBomDia: (p, v) => `Semana al ${p}%, se reinicia ${v}.`,
  dBomDiaCabe: o => ` Para llegar, hoy caben ~${o}.`,
  haikuPesado: m => `Esto parece trabajo pesado (${m}) y estás en Haiku. Puede equivocarse y rehacerlo cuesta más: /model sonnet.`,
  perguntaGrande: (m, mod, t) =>
    `Tarea simple (${m}), pero esta conversación ya tiene ${t} tokens. Lo más barato es un subagente: recibe solo lo necesario, sin releer la conversación. Cambiar el modelo de esta respuesta relee todo sin caché y suele salir más caro.`,
  opManterBarato: m => `Mantener ${m} (más barato aquí)`,
  opSonnetMesmoAssim: 'Usar Sonnet de todos modos',
  opSubagente: m => `Subagente ${m} (no relee la conversación)`,
  vaiProSubagente: m => `Esta tarea va a un subagente ${m}: recibe solo lo necesario, sin releer la conversación.`,
  pergunta: (m, mod) => `Parece una tarea simple (${m}). ¿Hacerla con un modelo más barato? ${mod} gasta mucha más cuota.`,
  cabecalhoPergunta: 'Modelo',
  opSonnet: 'Usar Sonnet en esta',
  opManter: m => `Mantener ${m}`,
  opNaoPerguntar: 'No preguntar hoy',
  vemDoSonnet: 'Esta respuesta viene de Sonnet. Para cambiar del todo: /model sonnet.',
  motivos: {
    traducao: 'traducción',
    resumo: 'resumen',
    reescrever: 'reescribir texto',
    revisao: 'revisión de texto',
    formatacao: 'formato',
    renomear: 'renombrar',
    pergunta: 'pregunta rápida',
    textoCurto: 'texto corto',
    git: 'git',
    conversao: 'conversión',
    pedidoLongo: 'pedido largo',
  },
}

export const TEXTOS: Record<Idioma, Dicionario> = { pt, en, es }

/** Do código de idioma do sistema (pt-BR, en-US, es-MX…) para um dos três. */
export function idiomaDoLocal(local: string | undefined): Idioma {
  const l = (local ?? '').toLowerCase()
  if (l.startsWith('pt')) return 'pt'
  if (l.startsWith('es')) return 'es'
  if (l === '') return 'pt'
  return 'en'
}

/** Lê o que a pessoa digitou depois de "/pace language". */
export function idiomaDoArgumento(arg: string): Idioma | 'auto' | null {
  const a = arg.trim().toLowerCase()
  if (['pt', 'pt-br', 'portugues', 'português', 'portuguese', 'portugués'].includes(a)) return 'pt'
  if (['en', 'en-us', 'ingles', 'inglês', 'english', 'inglés'].includes(a)) return 'en'
  if (['es', 'espanhol', 'español', 'espanol', 'spanish'].includes(a)) return 'es'
  if (['auto', 'automatico', 'automático', 'automatic', 'sistema', 'system'].includes(a)) return 'auto'
  return null
}
