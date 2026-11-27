// Funções puras: leitura dos JSONL, ritmo da cota, escolha da dica e formatação.

import { TEXTOS } from './i18n'
import type { Idioma, Motivo } from './i18n'

/** [entrada, saída, cache escrito, cache lido] */
export type Quatro = [number, number, number, number]

export type Registro = {
  id: string
  dia: string
  sessao: string
  modelo: string
  /** A pasta em que a sessão trabalhava (o projeto). */
  cwd: string
  t: Quatro
}

const DIA_MS = 24 * 3600 * 1000

// ---------- Idioma e fuso ----------

let idiomaAtual: Idioma = 'pt'
/** Fuso fixo em minutos (testes); null = o do computador. */
let fusoFixo: number | null = null

export function definirIdioma(i: Idioma): void {
  idiomaAtual = i
}

export function idioma(): Idioma {
  return idiomaAtual
}

/** Os textos do idioma atual. */
export function T() {
  return TEXTOS[idiomaAtual]
}

export function definirFuso(minutos: number | null): void {
  fusoFixo = minutos
}

/** Diferença do fuso local para UTC, em ms, naquele instante (horário de verão incluído). */
function fuso(ms: number): number {
  return (fusoFixo ?? -new Date(ms).getTimezoneOffset()) * 60 * 1000
}

/** Data local (AAAA-MM-DD) de um instante. */
export function diaLocal(ms: number): string {
  return new Date(ms + fuso(ms)).toISOString().slice(0, 10)
}

export function horaLocal(ms: number): string {
  return new Date(ms + fuso(ms)).toISOString().slice(11, 16)
}

/** Meio-dia local de um dia AAAA-MM-DD, em ms. */
export function meioDia(dia: string): number {
  const utc = Date.parse(`${dia}T12:00:00Z`)
  return utc - fuso(utc)
}

export function diaDaSemana(ms: number, longo = false): string {
  const d = new Date(ms + fuso(ms)).getUTCDay()
  return (longo ? T().semanaLonga : T().semanaCurta)[d] ?? ''
}

/** "sáb 09:00" */
export function quando(ms: number): string {
  return `${diaDaSemana(ms)} ${horaLocal(ms)}`
}

/** Tamanho em bytes UTF-8 de um texto, sem TextEncoder. */
export function bytesUtf8(s: string): number {
  let n = 0
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (c < 0x80) n += 1
    else if (c < 0x800) n += 2
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4
      i++
    } else n += 3
  }
  return n
}

/**
 * Lê um pedaço de JSONL: só as linhas completas (até o último \n).
 * As linhas de uma mesma resposta se repetem (uma por bloco) com o mesmo
 * `message.id`, então só a primeira conta; `ultimoId` atravessa pedaços.
 */
export function lerPedaco(
  texto: string,
  ultimoId: string | null,
  desdeMs: number,
): { consumido: number; registros: Registro[]; ultimoId: string | null } {
  const fim = texto.lastIndexOf('\n')
  if (fim < 0) return { consumido: 0, registros: [], ultimoId }
  const completo = texto.slice(0, fim + 1)
  const registros: Registro[] = []
  let id = ultimoId
  for (const linha of completo.split('\n')) {
    if (!linha.includes('"usage"') || !linha.includes('"assistant"')) continue
    let d: any
    try {
      d = JSON.parse(linha)
    } catch {
      continue
    }
    const m = d?.message
    const u = m?.usage
    if (d?.type !== 'assistant' || !u || typeof m.id !== 'string') continue
    if (m.id === id) continue
    id = m.id
    if (m.model === '<synthetic>') continue
    const ms = Date.parse(d.timestamp)
    if (!Number.isFinite(ms) || ms < desdeMs) continue
    registros.push({
      id: m.id,
      dia: diaLocal(ms),
      sessao: String(d.sessionId ?? ''),
      modelo: nomeModelo(String(m.model ?? '?')),
      cwd: String(d.cwd ?? ''),
      t: [
        u.input_tokens ?? 0,
        u.output_tokens ?? 0,
        u.cache_creation_input_tokens ?? 0,
        u.cache_read_input_tokens ?? 0,
      ],
    })
  }
  return { consumido: bytesUtf8(completo), registros, ultimoId: id }
}

/** `claude-opus-5-5` → `opus`; o que não reconhecer fica como veio. */
export function nomeModelo(id: string): string {
  const m = /(opus|sonnet|haiku|fable)/i.exec(id)
  const g = m?.[1]
  return g ? g.toLowerCase() : id
}

/** Soma `b` em `a`, no lugar. */
export function somar4(a: Quatro, b: Quatro): void {
  a[0] += b[0]
  a[1] += b[1]
  a[2] += b[2]
  a[3] += b[3]
}

/** Tokens que pesam: entrada + saída + cache escrito (cache lido fica de fora). */
export function pesados(t: Quatro): number {
  return t[0] + t[1] + t[2]
}

// ---------- Ritmo da cota ----------

/**
 * Nesse ritmo, em que dia de trabalho a cota semanal chega a 100%? `null` se
 * não chega antes do reset, ou se ainda é cedo para saber (primeiro dia da
 * janela: aí vale o orçamento do dia). O ritmo é por dia de trabalho, não por
 * hora corrida, para a noite e o fim de semana não distorcerem a conta.
 */
export function preverFim(pct: number, resetIso: string | null, agora: number, fimDeSemana = false): number | null {
  if (resetIso === null || pct <= 0) return null
  const reset = Date.parse(resetIso)
  if (!Number.isFinite(reset)) return null
  if (pct >= 100) return agora
  const inicio = reset - 7 * DIA_MS
  if (agora - inicio < DIA_MS) return null
  const hoje = diaLocal(agora)
  let corridos = 0
  for (let t = inicio; diaLocal(t) <= hoje; t += DIA_MS) if (ehDiaUtil(t, fimDeSemana)) corridos++
  const porDia = pct / Math.max(1, corridos)
  const diaReset = diaLocal(reset)
  const resetCedo = Number(horaLocal(reset).slice(0, 2)) < 12
  const futuros: number[] = []
  for (let i = 1; i <= 8; i++) {
    const t = agora + i * DIA_MS
    const d = diaLocal(t)
    if (d > diaReset || (d === diaReset && resetCedo)) break
    if (ehDiaUtil(t, fimDeSemana)) futuros.push(t)
  }
  const precisa = (100 - pct) / porDia
  if (precisa >= futuros.length) return null
  const dia = futuros[Math.max(0, Math.ceil(precisa) - 1)] ?? agora
  return meioDia(diaLocal(dia)) + 3 * 3600 * 1000 // ~15h local
}

export function ehDiaUtil(ms: number, fimDeSemana: boolean): boolean {
  if (fimDeSemana) return true
  const d = new Date(ms + fuso(ms)).getUTCDay()
  return d !== 0 && d !== 6
}

/**
 * Dias úteis de hoje (inclusive) até o reset. O dia do próprio reset só conta
 * quando é hoje ou quando o reset cai à tarde (antes disso não dá pra usar).
 */
export function diasUteisRestantes(agora: number, reset: number, fimDeSemana: boolean): number {
  const diaReset = diaLocal(reset)
  const resetCedo = Number(horaLocal(reset).slice(0, 2)) < 12
  let n = 0
  for (let i = 0; i <= 8; i++) {
    const t = agora + i * DIA_MS
    const d = diaLocal(t)
    if (d > diaReset) break
    if (d === diaReset && i > 0 && resetCedo) break
    if (ehDiaUtil(t, fimDeSemana)) n++
  }
  return n
}

/** Pontos % da semana que cabem hoje; null quando hoje não é dia útil. */
export function orcamentoDoDia(
  inicioPct: number,
  agora: number,
  reset: number,
  fimDeSemana: boolean,
): { orcamento: number | null; dias: number } {
  const dias = diasUteisRestantes(agora, reset, fimDeSemana)
  if (!ehDiaUtil(agora, fimDeSemana) || dias === 0) return { orcamento: null, dias }
  const resto = Math.max(0, 100 - inicioPct)
  return { orcamento: Math.round((resto / dias) * 10) / 10, dias }
}

// ---------- Dicas: qual mostrar agora ----------

export type Situacao = {
  agora: number
  ctxPct: number | null
  semanaPct: number | null
  semanaReset: string | null
  acabaEm: number | null
  hojeUsado: number | null
  orcamentoHoje: number | null
  cincoPct: number | null
  cincoReset: string | null
  modelo: string
  caroSeguidos: number
  turnosSessao: number
  ctxJanela: number
  mcpOcioso: { tokens: number; nomes: string[] }
  primeiroTurnoDoDia: boolean
}

export type DicaEscolhida = { chave: string; texto: string; nivel: 'info' | 'alerta' }

/**
 * A dica mais importante que ainda não foi dada, ou nenhuma. Uma por turno:
 * primeiro o que pode travar o trabalho (cota), depois o que gasta à toa.
 * Chaves com ":" valem por dia ou por janela; as outras, pela sessão.
 */
export function escolherDica(s: Situacao, dadas: ReadonlySet<string>): DicaEscolhida | null {
  const t = T()
  const hoje = diaLocal(s.agora)
  const reset = s.semanaReset ? Date.parse(s.semanaReset) : null
  const cabe = s.orcamentoHoje !== null ? fmtPct(s.orcamentoHoje) : null
  const opcoes: (DicaEscolhida | null)[] = [
    s.semanaPct !== null && s.semanaPct >= 90 && reset !== null
      ? { chave: `semana90:${s.semanaReset}`, nivel: 'alerta', texto: t.dSemana90(s.semanaPct, quando(reset)) }
      : null,
    s.cincoPct !== null && s.cincoPct >= 80 && s.cincoReset
      ? { chave: `5h:${s.cincoReset}`, nivel: 'alerta', texto: t.d5h(s.cincoPct, horaLocal(Date.parse(s.cincoReset))) }
      : null,
    s.acabaEm !== null && reset !== null
      ? {
          chave: `fim:${hoje}`,
          nivel: 'alerta',
          texto: t.dFim(diaDaSemana(s.acabaEm, true), quando(reset)) + (cabe ? t.dFimCabe(cabe) : ''),
        }
      : null,
    s.hojeUsado !== null && s.orcamentoHoje !== null && s.orcamentoHoje > 0 && s.hojeUsado >= s.orcamentoHoje
      ? { chave: `orc:${hoje}`, nivel: 'alerta', texto: t.dOrcamento(fmtPct(s.hojeUsado), fmtPct(s.orcamentoHoje)) }
      : null,
    s.ctxPct !== null && s.ctxPct >= 85 ? { chave: 'ctx85', nivel: 'alerta', texto: t.dCtx85(s.ctxPct) } : null,
    s.ctxPct !== null && s.ctxPct >= 70 ? { chave: 'ctx70', nivel: 'info', texto: t.dCtx70(s.ctxPct) } : null,
    s.turnosSessao >= 5 && s.mcpOcioso.tokens >= s.ctxJanela * 0.05
      ? {
          chave: 'mcp',
          nivel: 'info',
          texto: t.dMcp(fmt(s.mcpOcioso.tokens), s.mcpOcioso.nomes.slice(0, 3).join(', ')),
        }
      : null,
    s.caroSeguidos >= 3 ? { chave: 'modelo', nivel: 'info', texto: t.dModelo(s.caroSeguidos, s.modelo) } : null,
    s.primeiroTurnoDoDia && s.semanaPct !== null && reset !== null
      ? {
          chave: `bomdia:${hoje}`,
          nivel: 'info',
          texto: t.dBomDia(s.semanaPct, quando(reset)) + (cabe ? t.dBomDiaCabe(cabe) : ''),
        }
      : null,
  ]
  for (const o of opcoes) if (o !== null && !dadas.has(o.chave)) return o
  return null
}

// ---------- Formatação ----------

/** 1234 → "1,2 mil" / "1.2k"; 3456789 → "3,5 mi" / "3.5M". */
export function fmt(n: number): string {
  if (n >= 1e6) return `${decimal(n / 1e6)}${T().mi}`
  if (n >= 1e3) return `${decimal(n / 1e3)}${T().mil}`
  return String(Math.round(n))
}

export function fmtPct(n: number): string {
  return `${decimal(n)}%`
}

function decimal(x: number): string {
  const s = x >= 100 ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, '')
  return s.replace('.', T().decimal)
}

export function usd(n: number): string {
  return T().usd(n.toFixed(2).replace('.', T().decimal))
}

export function barra(pct: number, largura: number): string {
  const w = Math.max(1, largura)
  const cheio = Math.min(w, Math.max(0, Math.round((pct / 100) * w)))
  return '█'.repeat(cheio) + '░'.repeat(w - cheio)
}

export type Segmento = { t: string; tipo: 'cheio' | 'vazio' | 'marca' }

/** Uma barra com um marcador opcional (onde você deveria estar). */
export function segmentosBarra(pct: number, marca: number | null, largura: number): Segmento[] {
  const w = Math.max(2, largura)
  const cheio = Math.min(w, Math.max(0, Math.round((pct / 100) * w)))
  const m = marca === null ? -1 : Math.min(w - 1, Math.max(0, Math.round((marca / 100) * w) - 1))
  const out: Segmento[] = []
  for (let i = 0; i < w; i++) {
    const tipo = i === m ? 'marca' : i < cheio ? 'cheio' : 'vazio'
    const ch = tipo === 'marca' ? '┃' : tipo === 'cheio' ? '█' : '░'
    const ult = out[out.length - 1]
    if (ult && ult.tipo === tipo) ult.t += ch
    else out.push({ t: ch, tipo })
  }
  return out
}

const CATEGORIAS: [RegExp, string][] = [
  [/mcp/i, 'mcp'],
  [/message/i, 'conversa'],
  [/system prompt/i, 'prompt'],
  [/system tool|^tools?$/i, 'ferramentas'],
  [/memory/i, 'memoria'],
  [/agent/i, 'agentes'],
  [/skill/i, 'skills'],
  [/command/i, 'comandos'],
]

export function nomeCategoria(nome: string): string {
  for (const [re, chave] of CATEGORIAS) if (re.test(nome)) return T().categorias[chave] ?? nome
  return nome
}

export type Sinal = 'success' | 'warning' | 'error'

export function corContexto(pct: number | null): Sinal {
  if (pct === null || pct < 50) return 'success'
  return pct < 70 ? 'warning' : 'error'
}

/** Verde no ritmo; amarelo perto do orçamento do dia; vermelho passou dele ou vai faltar. */
export function corSemana(
  pct: number | null,
  acabaEm: number | null,
  hojeUsado: number | null = null,
  orcamento: number | null = null,
): Sinal {
  if (acabaEm !== null || (pct !== null && pct >= 90)) return 'error'
  if (hojeUsado !== null && orcamento !== null && orcamento > 0) {
    if (hojeUsado >= orcamento) return 'error'
    if (hojeUsado >= orcamento * 0.75) return 'warning'
    return 'success'
  }
  if (pct !== null && pct >= 70) return 'warning'
  return 'success'
}

export function corJanela(pct: number | null): Sinal {
  if (pct === null || pct < 60) return 'success'
  return pct < 80 ? 'warning' : 'error'
}

// ---------- Tarefa x modelo (em português, inglês e espanhol) ----------

const SIMPLES: [RegExp, Motivo][] = [
  [/tradu[zçcj]|translat/i, 'traducao'],
  [/\bresum[oaei]|\bsumari|\bsummar/i, 'resumo'],
  [/reescrev|reescrib|reformul|rewrite|rephrase|(melhor|revis)[ae] (o |esse |este )?texto|mejora (el |este )?texto/i, 'reescrever'],
  [/ortografi|gramátic|gramatic|grammar|spelling|proofread|corrig[ei]r? (o )?(texto|português|erros de digitação)|corrige (el |este )?texto/i, 'revisao'],
  [/\bformat[aeo]?r?\b|em tabela|en (una )?tabla|as a table|into a table|em markdown|en markdown|in markdown|em json|en json|to json|em csv|en csv|to csv/i, 'formatacao'],
  [/\brenome(i|ar|ia)|\brenombr|\brename\b/i, 'renomear'],
  [
    /\bo que (é|e|significa)\s|\bqual (é|e|a diferença)|\bcomo (se )?(escreve|diz)\s|\bquant[oa]s\s|\bqué (es|significa)\s|\bque es\s|\bcuál es|\bcuánt[oa]s\s|\bwhat (is|does|are)\s|\bhow do you (say|spell)\s|\bhow many\s/i,
    'pergunta',
  ],
  [/\blegendas?\b|\bhashtags?\b|\bt[íi]tulos?\b|\bslogan|\bcaptions?\b|\btitles?\b|\bsubt[íi]tulos?\b/i, 'textoCurto'],
  [/\bcommit\b|\bgit (status|log|add|push|pull)\b/i, 'git'],
  [/\bconvert[aeir]?r?\b|\bconviert/i, 'conversao'],
]

const COMPLEXAS = new RegExp(
  [
    // português
    'refator|arquitet|implement|cri[ae]r? (um|uma) (app|aplicativo|mod|site|sistema|api|projeto|plugin|agente)|\\bdebug|depur|investig|planej|\\bmigr[ae]|otimiz|não funciona|quebrou|\\bbug\\b|\\berros?\\b|\\bspec\\b|especifica[çc]|integra[çc]|deploy|seguran[çc]a|teste[s]? automatizad',
    // inglês
    'refactor|architect|build (an?|the) (app|site|system|api|plugin|agent)|investigat|\\bmigrat|optimi[sz]|not working|\\bbroken\\b|\\berrors?\\b|integrat|security|automated tests?',
    // espanhol
    'refactoriz|arquitect|implementa|crea[r]? (un|una) (app|aplicación|sitio|sistema|api|proyecto|plugin|agente)|investiga|planific|optimiz|no funciona|se rompió|\\berror(es)?\\b|integraci|seguridad|pruebas automatizadas',
  ].join('|'),
  'i',
)

/** Olha a mensagem e diz se é tarefa simples (cabe num modelo leve), complexa ou nenhuma das duas. */
export function avaliarTarefa(texto: string): { tipo: 'simples' | 'complexa' | 'neutra'; motivo: string; chave?: Motivo } {
  const t = texto.trim()
  if (t.length < 15) return { tipo: 'neutra', motivo: '' }
  const c = COMPLEXAS.exec(t)
  if (c || t.includes('```') || t.length > 1500) {
    return { tipo: 'complexa', motivo: c ? c[0].toLowerCase() : T().motivos.pedidoLongo }
  }
  if (t.length <= 400) for (const [re, m] of SIMPLES) if (re.test(t)) return { tipo: 'simples', motivo: T().motivos[m], chave: m }
  return { tipo: 'neutra', motivo: '' }
}

// ---------- Gráfico do contexto por turno ----------

export type Celula = { t: string; cor: Sinal | 'linha' | 'vazio' }

/**
 * Colunas de 0 a 100% (uma por turno), de cima para baixo, com uma linha
 * tracejada no limiar. Cada linha vem em trechos da mesma cor.
 */
export function graficoContexto(pcts: readonly number[], altura: number, limiar = 70): Celula[][] {
  const BLOCOS = ['', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
  const h = Math.max(2, altura)
  const linhaLimiar = Math.min(h - 1, Math.floor((limiar / 100) * h))
  const linhas: Celula[][] = []
  for (let r = h - 1; r >= 0; r--) {
    const segs: Celula[] = []
    for (const p of pcts) {
      const v = (Math.max(0, Math.min(100, p)) / 100) * h
      let t = ''
      let cor: Celula['cor']
      if (v >= r + 1) t = '█'
      else if (v > r) t = BLOCOS[Math.max(1, Math.round((v - r) * 8))] ?? '▁'
      if (t !== '') cor = corContexto(p)
      else if (r === linhaLimiar) {
        t = '─'
        cor = 'linha'
      } else {
        t = ' '
        cor = 'vazio'
      }
      const ult = segs[segs.length - 1]
      if (ult && ult.cor === cor) ult.t += t
      else segs.push({ t, cor })
    }
    linhas.push(segs)
  }
  return linhas
}

/** Corta o texto para caber em `n` colunas. */
export function cortar(s: string, n: number): string {
  if (n <= 1) return ''
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

// ---------- Projetos ----------

/** Pasta com nome gerado por ferramenta: agent-1e50281e, um id em hexadecimal, um uuid. */
const GERADA = /^((agent|session|task|run|wt|worktree)[-_][0-9a-z]{6,}|[0-9a-f]{12,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
/** Pastas que só agrupam outras: o projeto é a de cima. */
const GENERICAS = new Set(['agents', 'agent', 'worktrees', 'worktree', '.claude', '.claude-worktrees', 'sessions', 'tmp', 'temp'])

/**
 * O nome curto do projeto: a última pasta do caminho que não seja gerada nem
 * genérica (`~/OpenBot/Agents/agent-1e50281e` → OpenBot); a pasta pessoal vira "~".
 */
export function nomeProjeto(cwd: string, home: string): string {
  const limpa = (s: string) => s.replace(/\\/g, '/').replace(/\/+$/, '')
  const c = limpa(cwd)
  if (c === '') return '?'
  const partes = c.split('/').filter(Boolean)
  let k = partes.length - 1
  while (k > 0 && (GERADA.test(partes[k] ?? '') || GENERICAS.has((partes[k] ?? '').toLowerCase()))) k--
  const caminho = partes.slice(0, k + 1).join('/')
  const casa = limpa(home).split('/').filter(Boolean).join('/')
  if (casa !== '' && caminho.toLowerCase() === casa.toLowerCase()) return '~'
  return partes[k] ?? c
}

/** A, B, … Z, AA, AB… para esconder nomes num print. */
export function letraMascara(i: number): string {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  return i < 26 ? (letras[i] ?? '?') : `${letras[Math.floor(i / 26) - 1] ?? '?'}${letras[i % 26] ?? '?'}`
}

// ---------- Cache ----------

/** "45 min", "1h", "2h30". */
export function duracao(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

/**
 * O cache do contexto provavelmente expirou? Só quando se sabe a validade
 * (5 min ou 1 h, pelo que a última resposta gravou) e o contexto pesa.
 */
export function cacheFrio(agora: number, ultimaResposta: number | null, validade: number | null, ctxTokens: number | null): boolean {
  if (ultimaResposta === null || validade === null || ctxTokens === null) return false
  return ctxTokens >= 20000 && agora - ultimaResposta > validade
}

/** Lê "/pace compact 60": 40 a 90 liga, off/0 desliga; null = entrada inválida. */
export function limiteCompactar(arg: string): number | 'off' | null {
  const a = arg.trim().toLowerCase().replace('%', '')
  if (['off', '0', 'desligar', 'desligado', 'apagar', 'apagado', 'nao', 'não', 'no'].includes(a)) return 'off'
  const n = Number(a)
  return Number.isInteger(n) && n >= 40 && n <= 90 ? n : null
}

/** Qual subagente barato faz a tarefa: Haiku para o mecânico, Sonnet quando o texto pede qualidade. */
export function modeloDoSubagente(chave: Motivo | undefined): 'haiku' | 'sonnet' {
  return chave === 'resumo' || chave === 'reescrever' || chave === 'revisao' ? 'sonnet' : 'haiku'
}

/** A instrução que o modelo principal recebe quando a pessoa escolhe o subagente. */
export function instrucaoSubagente(modelo: 'haiku' | 'sonnet'): string {
  return [
    `token-pace: the user chose to run this request in a cheap subagent to save quota.`,
    `Use the Agent tool with model "${modelo}" (subagent_type "general-purpose") for the whole task.`,
    `The subagent cannot see this conversation: put in its prompt the full text and every detail it needs.`,
    `Do not do the task yourself; reply to the user with the subagent's result, without extra commentary.`,
  ].join(' ')
}
