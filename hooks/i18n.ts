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
  conversaGrande: (motivo: string, modelo: string, tokens: string) => string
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
  dicaArgumentos: '[completo | dicas | desligado | fixar | idioma pt|en|es]',
  modoCompleto: 'Barra completa: números da cota, do contexto e do modelo, mais as dicas.',
  modoDicas: 'Só dicas: a linha aparece apenas quando há algo a dizer.',
  modoDesligado: 'Desligado: sem barra, sem dicas e sem perguntas. O /uso continua abrindo o painel.',
  ajuda:
    'Como usar: /uso abre ou fecha o painel · /uso completo · /uso dicas · /uso desligado · /uso fixar (painel abre sozinho em toda sessão) · /uso idioma pt|en|es|auto.',
  fixo: 'Painel fixo: abre sozinho em toda sessão. Para soltar: /uso fixar de novo.',
  solto: 'Painel solto: só abre com /uso.',
  fechado: 'Painel fechado. /uso abre de novo.',
  aberto: a => `Painel aberto. ${a}`,
  desconhecido: (arg, a) => `Não conheço "${arg}". ${a}`,
  idiomaDefinido: 'Idioma: português.',
  idiomaAuto: 'Idioma automático: segue o do sistema.',
  boasVindas: 'uso-tokens ligado. /uso abre o painel · /uso dicas deixa só as dicas · /uso desligado desliga · /uso idioma en|es muda o idioma.',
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
  conversaGrande: (m, mod, t) =>
    `Tarefa simples (${m}) numa conversa grande no ${mod}. Trocar de modelo agora relê ${t} tokens sem cache; para coisas assim, uma sessão nova no Sonnet sai mais barato.`,
  pergunta: (m, mod) => `Parece uma tarefa simples (${m}). Responder esta mensagem com o Sonnet? Gasta bem menos cota que o ${mod}.`,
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
  dicaArgumentos: '[full | tips | off | pin | language pt|en|es]',
  modoCompleto: 'Full bar: quota, context and model numbers, plus tips.',
  modoDicas: 'Tips only: the line shows up only when there is something to say.',
  modoDesligado: 'Off: no bar, no tips, no questions. /uso still opens the panel.',
  ajuda:
    'How to use: /uso opens or closes the panel · /uso full · /uso tips · /uso off · /uso pin (panel opens by itself every session) · /uso language pt|en|es|auto.',
  fixo: 'Panel pinned: it opens by itself every session. To unpin: /uso pin again.',
  solto: 'Panel unpinned: it only opens with /uso.',
  fechado: 'Panel closed. /uso opens it again.',
  aberto: a => `Panel open. ${a}`,
  desconhecido: (arg, a) => `Unknown option "${arg}". ${a}`,
  idiomaDefinido: 'Language: English.',
  idiomaAuto: "Automatic language: follows the system's.",
  boasVindas: 'uso-tokens is on. /uso opens the panel · /uso tips keeps only tips · /uso off turns it off · /uso language pt|es changes the language.',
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
  conversaGrande: (m, mod, t) =>
    `Simple task (${m}) in a long conversation on ${mod}. Switching models now re-reads ${t} tokens without cache; for things like this, a new session on Sonnet is cheaper.`,
  pergunta: (m, mod) => `This looks like a simple task (${m}). Answer this message with Sonnet? It uses far less quota than ${mod}.`,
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
  dicaArgumentos: '[completo | consejos | apagado | fijar | idioma pt|en|es]',
  modoCompleto: 'Barra completa: números de cuota, contexto y modelo, más los consejos.',
  modoDicas: 'Solo consejos: la línea aparece solo cuando hay algo que decir.',
  modoDesligado: 'Apagado: sin barra, sin consejos y sin preguntas. /uso sigue abriendo el panel.',
  ajuda:
    'Cómo usar: /uso abre o cierra el panel · /uso completo · /uso consejos · /uso apagado · /uso fijar (el panel se abre solo en cada sesión) · /uso idioma pt|en|es|auto.',
  fixo: 'Panel fijo: se abre solo en cada sesión. Para soltarlo: /uso fijar otra vez.',
  solto: 'Panel suelto: solo se abre con /uso.',
  fechado: 'Panel cerrado. /uso lo abre otra vez.',
  aberto: a => `Panel abierto. ${a}`,
  desconhecido: (arg, a) => `No conozco "${arg}". ${a}`,
  idiomaDefinido: 'Idioma: español.',
  idiomaAuto: 'Idioma automático: sigue el del sistema.',
  boasVindas: 'uso-tokens activo. /uso abre el panel · /uso consejos deja solo los consejos · /uso apagado lo apaga · /uso idioma pt|en cambia el idioma.',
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
  conversaGrande: (m, mod, t) =>
    `Tarea simple (${m}) en una conversación larga en ${mod}. Cambiar de modelo ahora relee ${t} tokens sin caché; para cosas así, una sesión nueva en Sonnet sale más barata.`,
  pergunta: (m, mod) => `Parece una tarea simple (${m}). ¿Responder este mensaje con Sonnet? Gasta mucha menos cuota que ${mod}.`,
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

/** Lê o que a pessoa digitou depois de "/uso idioma". */
export function idiomaDoArgumento(arg: string): Idioma | 'auto' | null {
  const a = arg.trim().toLowerCase()
  if (['pt', 'pt-br', 'portugues', 'português', 'portuguese', 'portugués'].includes(a)) return 'pt'
  if (['en', 'en-us', 'ingles', 'inglês', 'english', 'inglés'].includes(a)) return 'en'
  if (['es', 'espanhol', 'español', 'espanol', 'spanish'].includes(a)) return 'es'
  if (['auto', 'automatico', 'automático', 'automatic', 'sistema', 'system'].includes(a)) return 'auto'
  return null
}
