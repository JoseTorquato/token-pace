/** O que a barra e o painel mostram, lido de `$.session.usage()`. */
export type Leitura = {
  ctxPct: number | null
  ctxTokens: number | null
  ctxJanela: number
  custoUsd: number | null
  cincoHorasPct: number | null
  cincoHorasReset: string | null
  semanaPct: number | null
  semanaReset: string | null
  /** Quando a cota semanal acaba nesse ritmo (ms), se antes do reset. */
  acabaEm: number | null
  /** % da semana no primeiro registro de hoje. */
  hojeInicioPct: number | null
  /** Quantos pontos % da semana cabem hoje para chegar ao reset; null em dia não útil. */
  orcamentoHoje: number | null
  diasUteis: number | null
  /** O modelo da conversa principal, como o /model mostra (opus, sonnet…). */
  modelo: string | null
}

/** O contexto ao fim de um turno da conversa principal. */
export type PontoCtx = { n: number; pct: number }

/** Um turno da sessão (ou de um subagente). Tokens sem cache lido. */
export type Etapa = {
  n: number
  hora: string
  modelo: string
  entrada: number
  cacheLido: number
  saida: number
  ferramentas: number
  agente: string | null
}

export type Subagente = {
  rotulo: string
  modelo: string
  tokens: number
  custoUsd: number | null
}

/** Tokens de um dia (fuso local), por modelo, lidos dos JSONL. */
export type DiaUso = { dia: string; porModelo: Record<string, number> }

/** O que ocupa a janela de contexto, como o /context divide. */
export type Contexto = {
  janela: number
  livre: number
  categorias: { nome: string; tokens: number; cor: string }[]
  mcp: { servidor: string; tokens: number; usado: boolean }[]
}

export type Dica = { texto: string; nivel: 'info' | 'alerta' }

/** Como a pessoa quer o mod: barra completa, só a linha de dicas, ou nada. */
export type Modo = 'completo' | 'dicas' | 'desligado'
/** 'auto' segue o idioma do sistema. */
export type IdiomaEscolhido = 'auto' | 'pt' | 'en' | 'es'
export type Prefs = {
  modo: Modo
  painelFixo: boolean
  idioma: IdiomaEscolhido
  ocultar: boolean
  /** % do contexto em que o mod roda /compact sozinho; null = desligado. */
  compactarEm: number | null
}

/** Quanto cada projeto pesou na janela da cota (tokens sem cache lido). */
export type Projetos = { desde: string; lista: { nome: string; tokens: number }[] }

/** O que o painel mostra: os cartões ou a legenda. */
export type Vista = 'painel' | 'legenda'

declare module 'claude-code' {
  interface PluginState {
    'token-pace': {
      leitura: Shaped<Leitura | null>
      etapas: Shaped<Etapa[]>
      subagentes: Shaped<Subagente[]>
      semana: Shaped<DiaUso[]>
      contexto: Shaped<Contexto | null>
      dica: Shaped<Dica | null>
      historico: Shaped<PontoCtx[]>
      prefs: Shaped<Prefs>
      projetos: Shaped<Projetos>
      vista: Shaped<Vista>
    }
  }
}
