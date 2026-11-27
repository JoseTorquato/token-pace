import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { Contexto, DiaUso, Etapa, Leitura, Modo, PontoCtx, Prefs, Projetos, Subagente, Vista } from '../types'
import {
  avaliarTarefa,
  cacheFrio,
  corContexto,
  cortar,
  corJanela,
  corSemana,
  definirIdioma,
  diaDaSemana,
  diaLocal,
  duracao,
  escolherDica,
  fmt,
  fmtPct,
  graficoContexto,
  horaLocal,
  idioma,
  instrucaoSubagente,
  lerPedaco,
  letraMascara,
  limiteCompactar,
  meioDia,
  modeloDoSubagente,
  nomeCategoria,
  nomeModelo,
  nomeProjeto,
  orcamentoDoDia,
  pesados,
  preverFim,
  quando,
  segmentosBarra,
  somar4,
  T,
  usd,
} from './calculo'
import type { Celula, Quatro, Registro, Segmento } from './calculo'
import { idiomaDoArgumento, idiomaDoLocal } from './i18n'
import type { Idioma } from './i18n'

const PAINEL = 'mapa-uso'
const DIA_MS = 24 * 3600 * 1000
const PEDACO = 4 * 1024 * 1024 - 4096
const LEITURAS_POR_VEZ = 6
const GUARDA_DIAS = 35

// Mude a etiqueta quando o formato mudar: recusa o que a versão anterior guardou.
const leituraA = atom({ plugin: 'token-pace', key: 'leitura' } as const, null, { shape: 'leitura-3' })
const etapasA = atom({ plugin: 'token-pace', key: 'etapas' } as const, [], { shape: 'etapas-1' })
const subagentesA = atom({ plugin: 'token-pace', key: 'subagentes' } as const, [], { shape: 'sub-1' })
const semanaA = atom({ plugin: 'token-pace', key: 'semana' } as const, [], { shape: 'semana-1' })
const contextoA = atom({ plugin: 'token-pace', key: 'contexto' } as const, null, { shape: 'contexto-1' })
const dicaA = atom({ plugin: 'token-pace', key: 'dica' } as const, null, { shape: 'dica-1' })
const historicoA = atom({ plugin: 'token-pace', key: 'historico' } as const, [], { shape: 'hist-1' })
const PREFS_PADRAO: Prefs = { modo: 'completo', painelFixo: false, idioma: 'auto', ocultar: false, compactarEm: null }
const prefsA = atom({ plugin: 'token-pace', key: 'prefs' } as const, PREFS_PADRAO, { shape: 'prefs-4' })
const projetosA = atom({ plugin: 'token-pace', key: 'projetos' } as const, { desde: '', lista: [] }, { shape: 'proj-1' })
const vistaA = atom({ plugin: 'token-pace', key: 'vista' } as const, 'painel' as Vista, { shape: 'vista-1' })

/** O que vem depois de /pace. O oficial é em inglês; os apelidos em pt e es continuam valendo. */
const MODOS: Record<string, Modo> = {
  completo: 'completo',
  completa: 'completo',
  barra: 'completo',
  ligar: 'completo',
  full: 'completo',
  on: 'completo',
  dicas: 'dicas',
  dica: 'dicas',
  tips: 'dicas',
  consejos: 'dicas',
  desligado: 'desligado',
  desligar: 'desligado',
  desliga: 'desligado',
  off: 'desligado',
  apagado: 'desligado',
  apagar: 'desligado',
}
const FIXAR = ['fixar', 'fixo', 'pin', 'fijar']
const SOLTAR = ['soltar', 'unpin']
const PALAVRA_IDIOMA = ['idioma', 'language', 'lang', 'lingua', 'língua']
const AJUDA = ['ajuda', 'help', 'ayuda', '?']
const LEGENDA = ['legenda', 'legend', 'leyenda']
const COMPACTAR = ['compactar', 'compact', 'autocompact', 'auto-compact']
const OCULTAR = ['ocultar', 'hide', 'mask', 'mascarar', 'esconder', 'mostrar', 'show']

/** O índice incremental dos JSONL, guardado em $.store entre sessões. */
type Indice = {
  v: 3
  arquivos: Record<string, { off: number; id: string | null; visto: string }>
  dias: Record<string, Record<string, Quatro>>
  sessoes: Record<string, { dia: string; modelos: Record<string, Quatro> }>
  /** Por dia, os tokens (sem cache lido) de cada projeto. */
  projetos: Record<string, Record<string, number>>
}

/** O ponto de partida do dia e as dicas já dadas por dia/janela. */
type Diario = { dia: string; inicioPct: number | null; avisos: string[] }

const COR_MODELO: Record<string, string> = {
  opus: 'claude',
  fable: 'merged',
  sonnet: 'suggestion',
  haiku: 'success',
}
const corModelo = (m: string) => COR_MODELO[m] ?? 'subtle'

// Configuração e estado do módulo: recomeçam a cada reload.
const cfg = { historyDays: 8, workWeekends: false, idiomaSistema: 'pt' as Idioma }
const est = {
  ferramentasNoTurno: 0,
  nEtapa: 0,
  turnosSessao: 0,
  caroSeguidos: 0,
  ultimoModelo: '',
  dadasSessao: new Set<string>(),
  mcpUsadas: new Set<string>(),
  diario: null as Diario | null,
  varrendo: false,
  ultimoVivo: '',
  /** "Usar Sonnet nesta": vale para o próximo turno da conversa principal. */
  trocaPendente: false,
  trocaTurno: null as string | null,
  ultimaPergunta: 0,
  /** Início da janela semanal da cota (ms), quando a API já informou. */
  inicioJanela: null as number | null,
  /** Quando a conversa principal teve a última resposta (ms). */
  ultimaResposta: null as number | null,
  /** Validade do cache que a última resposta gravou: 5 min ou 1 h. */
  validadeCache: null as number | null,
  avisouCacheFrio: false,
  compactando: false,
  ultimaCompactacao: 0,
}

/** Põe em uso o idioma escolhido (ou o do sistema, em "auto"). */
function aplicarIdioma(p: Prefs): void {
  definirIdioma(p.idioma === 'auto' ? cfg.idiomaSistema : p.idioma)
}

async function usarIdioma($: EngineInterface): Promise<Prefs> {
  const p = await read($, prefsA)
  aplicarIdioma(p)
  return p
}

async function pastaPessoal($: EngineInterface): Promise<string> {
  return ((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '').replace(/\\/g, '/')
}

async function raizProjetos($: EngineInterface): Promise<string> {
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  if (config) return `${config.replace(/\\/g, '/').replace(/\/$/, '')}/projects`
  return `${(await pastaPessoal($)) || '~'}/.claude/projects`
}

async function lerIndice($: EngineInterface): Promise<Indice> {
  const v = (await $.store.get('indice')) as Indice | undefined
  // A versão 1 não guardava o projeto: relê tudo uma vez.
  return v && v.v === 3 ? v : { v: 3, arquivos: {}, dias: {}, sessoes: {}, projetos: {} }
}

async function lerDiario($: EngineInterface, hoje: string): Promise<Diario> {
  if (est.diario === null) {
    const v = (await $.store.get('diario')) as Diario | undefined
    est.diario = v && typeof v.dia === 'string' ? v : { dia: hoje, inicioPct: null, avisos: [] }
  }
  if (est.diario.dia !== hoje) {
    // Dia novo: o ponto de partida recomeça; avisos por janela seguem valendo.
    est.diario = { dia: hoje, inicioPct: null, avisos: est.diario.avisos.slice(-40) }
    await $.store.set('diario', est.diario)
  }
  return est.diario
}

async function lerPrefs($: EngineInterface): Promise<Prefs> {
  const v = (await $.store.get('prefs')) as Partial<Prefs> | undefined
  const modo = v?.modo && Object.values(MODOS).includes(v.modo) ? v.modo : PREFS_PADRAO.modo
  const escolhido = v?.idioma ? idiomaDoArgumento(v.idioma) : null
  const lim = typeof v?.compactarEm === 'number' ? limiteCompactar(String(v.compactarEm)) : null
  return {
    modo,
    painelFixo: v?.painelFixo === true,
    idioma: escolhido ?? 'auto',
    ocultar: v?.ocultar === true,
    compactarEm: typeof lim === 'number' ? lim : null,
  }
}

async function mudarPrefs($: EngineInterface, muda: (p: Prefs) => Prefs): Promise<Prefs> {
  const novo = muda(await read($, prefsA))
  await update($, prefsA, () => novo)
  await $.store.set('prefs', novo)
  aplicarIdioma(novo)
  return novo
}

async function abrirPainel($: EngineInterface) {
  await atualizarContexto($).catch(() => null)
  return $.ui.open({ id: PAINEL, title: 'token-pace', rows: 30 })
}

// ---------- 1. Leitura dos JSONL (incremental) ----------

async function listarArquivos($: EngineInterface, desdeMs: number) {
  const raiz = await raizProjetos($)
  const achados: { caminho: string; tamanho: number; pasta: string }[] = []
  const projetos = await $.fs.list(raiz).catch(() => [])
  for (const proj of projetos) {
    if (proj.kind !== 'dir') continue
    const pasta = `${raiz}/${proj.name}`
    const itens = await $.fs.list(pasta).catch(() => [])
    for (const it of itens) {
      if (it.kind !== 'file' || !it.name.endsWith('.jsonl') || it.mtimeMs < desdeMs) continue
      achados.push({ caminho: `${pasta}/${it.name}`, tamanho: it.size, pasta: proj.name })
      const sub = `${pasta}/${it.name.slice(0, -6)}/subagents`
      for (const s of await $.fs.list(sub).catch(() => [])) {
        if (s.kind === 'file' && s.name.endsWith('.jsonl') && s.mtimeMs >= desdeMs) {
          achados.push({ caminho: `${sub}/${s.name}`, tamanho: s.size, pasta: proj.name })
        }
      }
    }
  }
  return achados
}

function somar(indice: Indice, r: Registro, projeto: string) {
  const porProjeto = (indice.projetos[r.dia] ??= {})
  porProjeto[projeto] = (porProjeto[projeto] ?? 0) + pesados(r.t)
  const dia = (indice.dias[r.dia] ??= {})
  const q = (dia[r.modelo] ??= [0, 0, 0, 0])
  const s = (indice.sessoes[r.sessao] ??= { dia: r.dia, modelos: {} })
  if (r.dia > s.dia) s.dia = r.dia
  const qs = (s.modelos[r.modelo] ??= [0, 0, 0, 0])
  somar4(q, r.t)
  somar4(qs, r.t)
}

function podar(indice: Indice, agora: number) {
  const corte = diaLocal(agora - GUARDA_DIAS * DIA_MS)
  for (const d of Object.keys(indice.dias)) if (d < corte) delete indice.dias[d]
  for (const d of Object.keys(indice.projetos)) if (d < corte) delete indice.projetos[d]
  for (const [k, s] of Object.entries(indice.sessoes)) if (s.dia < corte) delete indice.sessoes[k]
  for (const [k, a] of Object.entries(indice.arquivos)) if (a.visto < corte) delete indice.arquivos[k]
}

async function varrer($: EngineInterface) {
  if (est.varrendo) return
  est.varrendo = true
  try {
    const agora = await $.clock.now()
    const desde = agora - cfg.historyDays * DIA_MS
    const indice = await lerIndice($)
    const hoje = diaLocal(agora)
    const home = await pastaPessoal($)
    const fila = (await listarArquivos($, desde)).filter(
      a => !indice.arquivos[a.caminho] || a.tamanho !== indice.arquivos[a.caminho]?.off,
    )
    let leituras = 0
    for (const arq of fila) {
      const pos = (indice.arquivos[arq.caminho] ??= { off: 0, id: null, visto: hoje })
      pos.visto = hoje
      if (pos.off > arq.tamanho) pos.off = 0 // arquivo reescrito
      while (pos.off < arq.tamanho) {
        const pedido = Math.min(PEDACO, arq.tamanho - pos.off)
        const texto = await $.fs.read(arq.caminho, { offset: pos.off, length: pedido })
        const r = lerPedaco(String(texto), pos.id, desde)
        for (const reg of r.registros) somar(indice, reg, reg.cwd ? nomeProjeto(reg.cwd, home) : arq.pasta)
        pos.id = r.ultimoId
        if (r.consumido > 0) pos.off += r.consumido
        else if (pedido === PEDACO) pos.off += pedido // linha gigante (saída de ferramenta): pula
        else break // última linha ainda sem \n
        if (++leituras >= LEITURAS_POR_VEZ) {
          await $.store.set('indice', indice)
          await $.clock.sleep(250)
          leituras = 0
        }
      }
    }
    podar(indice, agora)
    await $.store.set('indice', indice)
    await publicarSemana($, indice, agora)
  } catch (erro) {
    $.ui.log(`token-pace: JSONL scan stopped: ${String(erro).slice(0, 200)}`)
  } finally {
    est.varrendo = false
  }
}

async function publicarSemana($: EngineInterface, indice: Indice, agora: number) {
  const dias: DiaUso[] = []
  for (let i = 6; i >= 0; i--) {
    const dia = diaLocal(agora - i * DIA_MS)
    const porModelo: Record<string, number> = {}
    for (const [m, q] of Object.entries(indice.dias[dia] ?? {})) porModelo[m] = pesados(q)
    dias.push({ dia, porModelo })
  }
  await update($, semanaA, () => dias)

  // Para onde foi a semana: desde o início da janela da cota (ou os últimos 7 dias).
  const desde = diaLocal(est.inicioJanela ?? agora - 6 * DIA_MS)
  const soma = new Map<string, number>()
  for (const [dia, porProjeto] of Object.entries(indice.projetos)) {
    if (dia < desde) continue
    for (const [nome, n] of Object.entries(porProjeto)) soma.set(nome, (soma.get(nome) ?? 0) + n)
  }
  const lista = [...soma.entries()].map(([nome, tokens]) => ({ nome, tokens })).sort((a, b) => b.tokens - a.tokens)
  const projetos: Projetos = { desde, lista }
  await update($, projetosA, () => projetos)
}

// ---------- 2. Leitura ao vivo: contexto, cota, orçamento do dia ----------

async function atualizarAoVivo($: EngineInterface): Promise<Leitura> {
  const u = await $.session.usage()
  const agora = await $.clock.now()
  const semana = u.rateLimits.find(r => r.kind === 'seven_day') ?? null
  const cinco = u.rateLimits.find(r => r.kind === 'five_hour') ?? null
  const diario = await lerDiario($, diaLocal(agora))

  let orcamentoHoje: number | null = null
  let diasUteis: number | null = null
  if (semana) {
    // Primeira leitura do dia (ou a janela recomeçou): marca o ponto de partida.
    if (diario.inicioPct === null || semana.percentUsed < diario.inicioPct) {
      diario.inicioPct = semana.percentUsed
      await $.store.set('diario', diario)
    }
    const reset = semana.resetsAt ? Date.parse(semana.resetsAt) : NaN
    if (Number.isFinite(reset)) {
      est.inicioJanela = reset - 7 * DIA_MS
      const o = orcamentoDoDia(diario.inicioPct, agora, reset, cfg.workWeekends)
      orcamentoHoje = o.orcamento
      diasUteis = o.dias
    }
  }

  const leitura: Leitura = {
    ctxPct: u.context.percent ?? null,
    ctxTokens: u.context.tokens ?? null,
    ctxJanela: u.context.window,
    custoUsd: u.cost?.usd ?? null,
    cincoHorasPct: cinco?.percentUsed ?? null,
    cincoHorasReset: cinco?.resetsAt ?? null,
    semanaPct: semana?.percentUsed ?? null,
    semanaReset: semana?.resetsAt ?? null,
    acabaEm: semana ? preverFim(semana.percentUsed, semana.resetsAt ?? null, agora, cfg.workWeekends) : null,
    hojeInicioPct: semana ? diario.inicioPct : null,
    orcamentoHoje,
    diasUteis,
    modelo: await $.session.model().then(nomeModelo).catch(() => null),
  }
  const agentes = await $.agent.list().catch(() => [])
  const subs: Subagente[] = agentes.map(a => ({
    rotulo: a.label,
    modelo: nomeModelo(a.model ?? '?'),
    tokens: a.tokenCount,
    custoUsd: a.cost?.usd ?? null,
  }))
  const chave = JSON.stringify([leitura, subs])
  if (chave !== est.ultimoVivo) {
    est.ultimoVivo = chave
    await update($, leituraA, () => leitura)
    await update($, subagentesA, () => subs)
  }
  return leitura
}

/** O que ocupa o contexto, estimado localmente (sem chamada de API). */
async function atualizarContexto($: EngineInterface): Promise<Contexto | null> {
  const u = await $.session.usage({ breakdown: 'summary' })
  const b = u.context.breakdown
  if (!b) return null
  const categorias = b.categories
    .filter(c => c.kind === 'used' && c.tokens > 0)
    .map(c => ({ nome: c.name, tokens: c.tokens, cor: c.color }))
    .sort((x, y) => y.tokens - x.tokens)
  const livre = b.categories.filter(c => c.kind === 'free').reduce((n, c) => n + c.tokens, 0)
  const porServidor = new Map<string, { tokens: number; usado: boolean }>()
  for (const t of b.mcpTools) {
    if (!t.isLoaded) continue
    const s = porServidor.get(t.serverName) ?? { tokens: 0, usado: false }
    s.tokens += t.tokens
    const prefixo = `mcp__${t.serverName.replace(/[^A-Za-z0-9_-]/g, '_')}__`
    if (est.mcpUsadas.has(t.name) || [...est.mcpUsadas].some(n => n.startsWith(prefixo))) s.usado = true
    porServidor.set(t.serverName, s)
  }
  const mcp = [...porServidor.entries()]
    .map(([servidor, s]) => ({ servidor, ...s }))
    .sort((x, y) => y.tokens - x.tokens)
  const ctx: Contexto = { janela: b.rawMaxTokens, livre, categorias, mcp }
  await update($, contextoA, () => ctx)
  return ctx
}

// ---------- 3. Dicas na hora certa (uma por turno, no máximo) ----------

async function darDica($: EngineInterface, leitura: Leitura, ctx: Contexto | null) {
  if ((await usarIdioma($)).modo === 'desligado') return
  const agora = await $.clock.now()
  const diario = await lerDiario($, diaLocal(agora))
  if ((leitura.ctxPct ?? 0) < 50) {
    // Compactou ou limpou: os avisos de contexto podem voltar.
    est.dadasSessao.delete('ctx70')
    est.dadasSessao.delete('ctx85')
  }
  const ocioso = (ctx?.mcp ?? []).filter(m => !m.usado)
  const dadas = new Set([...est.dadasSessao, ...diario.avisos])
  const d = escolherDica(
    {
      agora,
      ctxPct: leitura.ctxPct,
      semanaPct: leitura.semanaPct,
      semanaReset: leitura.semanaReset,
      acabaEm: leitura.acabaEm,
      hojeUsado:
        leitura.semanaPct !== null && leitura.hojeInicioPct !== null
          ? Math.round((leitura.semanaPct - leitura.hojeInicioPct) * 10) / 10
          : null,
      orcamentoHoje: leitura.orcamentoHoje,
      cincoPct: leitura.cincoHorasPct,
      cincoReset: leitura.cincoHorasReset,
      modelo: est.ultimoModelo,
      caroSeguidos: est.caroSeguidos,
      turnosSessao: est.turnosSessao,
      ctxJanela: leitura.ctxJanela,
      mcpOcioso: { tokens: ocioso.reduce((n, m) => n + m.tokens, 0), nomes: ocioso.map(m => m.servidor) },
      primeiroTurnoDoDia: !diario.avisos.includes(`bomdia:${diario.dia}`),
    },
    dadas,
  )
  if (d === null) return
  if (d.chave.includes(':')) {
    diario.avisos = [...diario.avisos, d.chave].slice(-60)
    await $.store.set('diario', diario)
  } else {
    est.dadasSessao.add(d.chave)
  }
  await update($, dicaA, () => ({ texto: d.texto, nivel: d.nivel }))
  // A linha de dica basta; o aviso flutuante fica para o que pode travar o trabalho.
  if (d.nivel === 'alerta') $.ui.toast(d.texto)
}

/**
 * Tarefa simples no modelo caro? Pergunta. Tarefa complexa no Haiku? Avisa.
 * Devolve a instrução para o modelo principal quando a pessoa escolhe o subagente.
 */
async function perguntarModelo($: EngineInterface, texto: string): Promise<string | null> {
  if ((await usarIdioma($)).modo === 'desligado') return null
  const t = T()
  const av = avaliarTarefa(texto)
  if (av.tipo === 'neutra') return null
  const modelo = nomeModelo(await $.session.model())
  const agora = await $.clock.now()
  const diario = await lerDiario($, diaLocal(agora))

  if (av.tipo === 'complexa' && modelo === 'haiku') {
    if (est.dadasSessao.has('haiku')) return null
    est.dadasSessao.add('haiku')
    await update($, dicaA, () => ({ texto: t.haikuPesado(av.motivo), nivel: 'info' as const }))
    return null
  }

  const caro = modelo === 'opus' || modelo === 'fable'
  if (av.tipo !== 'simples' || !caro) return null
  if (diario.avisos.includes(`naoperguntar:${diario.dia}`)) return null
  // Quem escolheu manter o modelo não é perguntado de novo por 15 minutos.
  if (agora - est.ultimaPergunta < 15 * 60 * 1000) return null

  // A escolha é sempre da pessoa. Numa conversa grande, trocar relê tudo sem
  // cache e costuma sair mais caro: a pergunta diz isso e o padrão é manter.
  const l = await read($, leituraA)
  const ctxTok = l?.ctxTokens ?? 0
  const grande = ctxTok > 60000
  const usarSonnet = grande ? t.opSonnetMesmoAssim : t.opSonnet
  const sub = modeloDoSubagente(av.chave)
  const usarSubagente = t.opSubagente(sub)
  // Conversa grande: o subagente é o mais barato. Pequena: trocar a resposta é simples e barato.
  const opcoes = grande
    ? [usarSubagente, t.opManter(modelo), usarSonnet, t.opNaoPerguntar]
    : [usarSonnet, usarSubagente, t.opManter(modelo), t.opNaoPerguntar]
  const resposta = await $.ui
    .ask(grande ? t.perguntaGrande(av.motivo, modelo, fmt(ctxTok)) : t.pergunta(av.motivo, modelo), {
      header: t.cabecalhoPergunta,
      options: opcoes,
    })
    .catch(() => '')
  if (resposta === usarSubagente) {
    await update($, dicaA, () => ({ texto: t.vaiProSubagente(sub), nivel: 'info' as const }))
    return instrucaoSubagente(sub)
  }
  if (resposta === usarSonnet) {
    est.trocaPendente = true
    await update($, dicaA, () => ({ texto: t.vemDoSonnet, nivel: 'info' as const }))
  } else if (resposta === t.opNaoPerguntar) {
    diario.avisos = [...diario.avisos, `naoperguntar:${diario.dia}`].slice(-60)
    await $.store.set('diario', diario)
  } else {
    est.ultimaPergunta = agora
  }
  return null
}

/** Depois de uma pausa maior que a validade do cache, avisa antes da próxima mensagem. */
async function verificarCacheFrio($: EngineInterface) {
  if (est.avisouCacheFrio) return
  const prefs = await usarIdioma($)
  if (prefs.modo === 'desligado') return
  const l = await read($, leituraA)
  const agora = await $.clock.now()
  if (!cacheFrio(agora, est.ultimaResposta, est.validadeCache, l?.ctxTokens ?? null)) return
  est.avisouCacheFrio = true
  const pausa = duracao(agora - (est.ultimaResposta ?? agora))
  await update($, dicaA, () => ({ texto: T().dCacheFrio(pausa, fmt(l?.ctxTokens ?? 0)), nivel: 'info' as const }))
}

/** Compactação automática, quando a pessoa ligou e o contexto passou do limite. */
async function compactarSePreciso($: EngineInterface, leitura: Leitura) {
  const prefs = await usarIdioma($)
  const limite = prefs.compactarEm
  const agora = await $.clock.now()
  if (limite === null || leitura.ctxPct === null || leitura.ctxPct < limite) return
  if (est.compactando || agora - est.ultimaCompactacao < 10 * 60 * 1000) return
  est.compactando = true
  est.ultimaCompactacao = agora
  $.ui.toast(T().compactando(leitura.ctxPct, limite))
  // Depois que o turno fecha, para não compactar no meio dele.
  $.clock.after(500, async () => {
    try {
      const r = await $.session.compact()
      if (r.messages && r.tokensBefore !== undefined && r.tokensAfter !== undefined) {
        $.ui.toast(T().compactou(fmt(r.tokensBefore), fmt(r.tokensAfter)))
      }
    } catch (erro) {
      $.ui.log(`token-pace: auto-compact failed: ${String(erro).slice(0, 200)}`)
    } finally {
      est.compactando = false
      await atualizarAoVivo($).catch(() => undefined)
    }
  })
}

// ---------- Desenho ----------

function corDaCelula(c: Celula): { color?: string; dimColor?: boolean } {
  if (c.cor === 'linha') return { color: 'error', dimColor: true }
  if (c.cor === 'vazio') return {}
  return { color: c.cor }
}

function corDoSegmento(s: Segmento, cor: string): { color?: string; dimColor?: boolean; bold?: boolean } {
  if (s.tipo === 'cheio') return { color: cor }
  if (s.tipo === 'marca') return { color: 'text', bold: true }
  return { dimColor: true }
}

/** Situação da semana numa frase curta, para o painel. */
function fraseSemana(l: Leitura): { texto: string; cor: string } {
  const t = T()
  if (l.semanaPct === null) return { texto: t.aguardando, cor: 'subtle' }
  const usado = l.hojeInicioPct === null ? null : Math.max(0, l.semanaPct - l.hojeInicioPct)
  if (l.acabaEm !== null) return { texto: t.acabaAntes(diaDaSemana(l.acabaEm, true)), cor: 'error' }
  if (l.orcamentoHoje === null) return { texto: t.naoUtil, cor: 'subtle' }
  if (usado !== null && usado >= l.orcamentoHoje) return { texto: t.esgotado, cor: 'error' }
  if (usado !== null && usado >= l.orcamentoHoje * 0.75) return { texto: t.perto, cor: 'warning' }
  return { texto: t.noRitmo, cor: 'success' }
}

/** O idioma do sistema, pelo Intl ou pelas variáveis de ambiente. */
async function detectarIdioma($: EngineInterface): Promise<Idioma> {
  let local: string | undefined
  try {
    local = Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    local = undefined
  }
  if (!local) local = (await $.env.get('LC_ALL')) ?? (await $.env.get('LANG'))
  return idiomaDoLocal(local)
}

export const register: Register = (on, options) => {
  cfg.historyDays = Math.max(1, Math.min(60, Number(options.historyDays ?? 8)))
  cfg.workWeekends = options.workWeekends === true

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    cfg.idiomaSistema = await detectarIdioma($)
    const prefs = await lerPrefs($)
    await update($, prefsA, () => prefs)
    aplicarIdioma(prefs)
    await $.command.register({ name: 'pace', description: T().descricaoComando, argumentHint: T().dicaArgumentos })
    if (prefs.painelFixo) void abrirPainel($).catch(() => undefined)
    if ((await $.store.get('boasVindas')) !== true) {
      await $.store.set('boasVindas', true)
      $.ui.toast(T().boasVindas, { timeoutMs: 10000 })
    }
    const indice = await lerIndice($)
    await publicarSemana($, indice, await $.clock.now())
    await atualizarAoVivo($).catch(() => undefined)
    $.clock.after(4000, () => varrer($))
    $.clock.every(10 * 60 * 1000, () => varrer($))
    $.clock.every(15 * 1000, () =>
      atualizarAoVivo($)
        .then(() => verificarCacheFrio($))
        .catch(() => undefined),
    )
    return r
  })

  on('command.run', { command: 'pace' }, async ($, e) => {
    await usarIdioma($)
    const [primeira = '', ...resto] = e.args.trim().toLowerCase().split(/\s+/)
    const modo = MODOS[primeira]
    if (modo) {
      await mudarPrefs($, p => ({ ...p, modo }))
      const t = T()
      return { text: modo === 'completo' ? t.modoCompleto : modo === 'dicas' ? t.modoDicas : t.modoDesligado }
    }
    if (PALAVRA_IDIOMA.includes(primeira) || idiomaDoArgumento(primeira) !== null) {
      const escolhido = idiomaDoArgumento(PALAVRA_IDIOMA.includes(primeira) ? resto.join(' ') : primeira)
      if (escolhido === null) return { text: T().ajuda }
      await mudarPrefs($, p => ({ ...p, idioma: escolhido }))
      return { text: escolhido === 'auto' ? T().idiomaAuto : T().idiomaDefinido }
    }
    if (COMPACTAR.includes(primeira)) {
      const lim = limiteCompactar(resto.join(' '))
      if (lim === null) return { text: T().autoInvalido }
      const p = await mudarPrefs($, atual => ({ ...atual, compactarEm: lim === 'off' ? null : lim }))
      return { text: p.compactarEm === null ? T().autoDesligado : T().autoLigado(p.compactarEm) }
    }
    if (LEGENDA.includes(primeira)) {
      await update($, vistaA, () => 'legenda' as Vista)
      await abrirPainel($)
      return { text: T().tituloLegenda }
    }
    if (OCULTAR.includes(primeira)) {
      const p = await mudarPrefs($, atual => ({
        ...atual,
        ocultar: primeira === 'mostrar' || primeira === 'show' ? false : !atual.ocultar,
      }))
      return { text: p.ocultar ? T().nomesOcultos : T().nomesVisiveis }
    }
    if (FIXAR.includes(primeira) || SOLTAR.includes(primeira)) {
      const p = await mudarPrefs($, atual => ({ ...atual, painelFixo: SOLTAR.includes(primeira) ? false : !atual.painelFixo }))
      if (p.painelFixo) await abrirPainel($)
      return { text: p.painelFixo ? T().fixo : T().solto }
    }
    if (primeira !== '') return { text: AJUDA.includes(primeira) ? T().ajuda : T().desconhecido(primeira, T().ajuda) }
    const aberto = (await $.ui.panes()).some(p => p.id === PAINEL)
    if (aberto) {
      await $.ui.close({ id: PAINEL })
      return { text: T().fechado }
    }
    await abrirPainel($)
    return { text: T().aberto(T().ajuda) }
  })

  // A dica do turno anterior sai quando a pessoa manda a próxima mensagem;
  // e aqui entra o "tem certeza desse modelo para essa tarefa?".
  on('prompt.submit', async ($, e, next) => {
    await update($, dicaA, () => null)
    if (e.command || e.isMeta || e.turnId !== undefined) return next(e)
    const instrucao = await perguntarModelo($, e.text)
    // Escolheu o subagente: o modelo principal recebe a instrução de delegar.
    return instrucao ? next({ ...e, context: [...(e.context ?? []), instrucao] }) : next(e)
  }).catch(($, e, next) => next(e))

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) {
      est.ferramentasNoTurno = 0
      if (est.trocaPendente) {
        est.trocaTurno = e.turnId
        est.trocaPendente = false
      }
    }
    return next(e)
  })

  // Só o turno em que a pessoa escolheu "Usar Sonnet nesta" vai para o Sonnet.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && est.trocaTurno !== null && e.turnId === est.trocaTurno) {
      return yield* next({ ...e, model: 'sonnet' })
    }
    return yield* next(e)
  })

  // Só conta; se falhar, a chamada segue normalmente.
  on('tool.call', ($, e, next) => {
    est.ferramentasNoTurno += 1
    const nome = String(e.tool)
    if (nome.startsWith('mcp__')) est.mcpUsadas.add(nome)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    const u = e.usage
    if (!u) return r
    const agora = await $.clock.now()
    est.nEtapa += 1
    const etapa: Etapa = {
      n: est.nEtapa,
      hora: horaLocal(agora),
      modelo: nomeModelo(u.model),
      entrada: u.input_tokens + u.cache_creation_input_tokens,
      cacheLido: u.cache_read_input_tokens,
      saida: u.output_tokens,
      ferramentas: e.agentId === undefined ? est.ferramentasNoTurno : 0,
      agente: e.agentId ?? null,
    }
    await update($, etapasA, l => [...l, etapa].slice(-100))
    if (e.agentId !== undefined) return r
    if (est.trocaTurno === e.turnId) est.trocaTurno = null
    est.ultimaResposta = agora
    est.avisouCacheFrio = false
    if ((u.ephemeral_1h_input_tokens ?? 0) > 0) est.validadeCache = 60 * 60 * 1000
    else if ((u.ephemeral_5m_input_tokens ?? 0) > 0) est.validadeCache = 5 * 60 * 1000
    if (e.isAborted) return r

    est.turnosSessao += 1
    est.ultimoModelo = etapa.modelo
    const caro = etapa.modelo === 'opus' || etapa.modelo === 'fable'
    est.caroSeguidos = caro && etapa.saida < 800 && etapa.ferramentas <= 1 ? est.caroSeguidos + 1 : 0
    const leitura = await atualizarAoVivo($)
    if (leitura.ctxPct !== null) {
      const ponto: PontoCtx = { n: est.turnosSessao, pct: leitura.ctxPct }
      await update($, historicoA, h => [...h, ponto].slice(-200))
    }
    const ctx = await atualizarContexto($).catch(() => null)
    await darDica($, leitura, ctx)
    await compactarSePreciso($, leitura)
    return r
  })

  // ---------- A barra acima do prompt ----------

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const prefs = await usarIdioma($)
    const t = T()
    const l = await read($, leituraA)
    if (e.props.hasSurvey || l === null || prefs.modo === 'desligado') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const dica = await read($, dicaA)
    if (prefs.modo === 'dicas') {
      if (dica === null) return next(e)
      return (
        <Text color={dica.nivel === 'alerta' ? 'warning' : 'suggestion'}>
          {t.dica} · {dica.texto}
        </Text>
      )
    }
    const etapas = await read($, etapasA)
    const tokSessao = etapas.reduce((n, x) => n + x.entrada + x.saida, 0)
    const usadoHoje = l.semanaPct !== null && l.hojeInicioPct !== null ? Math.max(0, l.semanaPct - l.hojeInicioPct) : null
    const corS = corSemana(l.semanaPct, l.acabaEm, usadoHoje, l.orcamentoHoje)
    const marca = l.hojeInicioPct !== null && l.orcamentoHoje !== null ? l.hojeInicioPct + l.orcamentoHoje : null

    return (
      <Box flexDirection="column">
        <Box flexDirection="row">
          {l.semanaPct !== null && (
            <Box flexDirection="row">
              <Text dimColor>{t.semana} </Text>
              {segmentosBarra(l.semanaPct, marca, 12).map(s => (
                <Text {...corDoSegmento(s, corS)}>{s.t}</Text>
              ))}
              <Text color={corS}> {fmtPct(l.semanaPct)}</Text>
              {usadoHoje !== null && l.orcamentoHoje !== null && (
                <Text color={corS}> · {t.hojeDe(fmtPct(usadoHoje), fmtPct(l.orcamentoHoje))}</Text>
              )}
              <Text dimColor> │ </Text>
            </Box>
          )}
          {l.cincoHorasPct !== null && (
            <Box flexDirection="row">
              <Text dimColor>5h </Text>
              <Text color={corJanela(l.cincoHorasPct)}>{fmtPct(l.cincoHorasPct)}</Text>
              <Text dimColor> │ </Text>
            </Box>
          )}
          <Text dimColor>{t.contexto} </Text>
          <Text color={corContexto(l.ctxPct)}>{l.ctxPct === null ? '—' : `${l.ctxPct}%`}</Text>
          {l.ctxTokens !== null && <Text dimColor> · {t.releMsg(fmt(l.ctxTokens))}</Text>}
          {l.modelo !== null && (
            <Box flexDirection="row">
              <Text dimColor> │ {t.modelo} </Text>
              <Text color={corModelo(l.modelo)}>{l.modelo}</Text>
            </Box>
          )}
          <Text dimColor> │ {t.sessao} </Text>
          <Text>{fmt(tokSessao)} tok</Text>
          <Text dimColor> │ /pace</Text>
        </Box>
        {dica !== null && (
          <Text color={dica.nivel === 'alerta' ? 'warning' : 'suggestion'}>
            {t.dica} · {dica.texto}
          </Text>
        )}
      </Box>
    )
  })

  // ---------- O painel (/pace) ----------

  on('ui.render', { component: 'Pane', requestId: PAINEL }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    // Fora do terminal, fonte monoespaçada para as barras e os números alinharem.
    const MONO = e.surface === 'terminal' ? undefined : true
    const prefs = await usarIdioma($)
    const t = T()
    const l = await read($, leituraA)
    const ctx = await read($, contextoA)
    const etapas = await read($, etapasA)
    const subs = await read($, subagentesA)
    const semana = await read($, semanaA)
    const historico = await read($, historicoA)
    const projetos = await read($, projetosA)
    const vista = await read($, vistaA)
    // Para print: nomes de projeto, servidor MCP e subagente viram letras e números.
    const nomeVisivel = (tipo: 'projeto' | 'servidor' | 'subagente', nome: string, i: number) =>
      !prefs.ocultar
        ? nome
        : tipo === 'projeto'
          ? t.mascaraProjeto(letraMascara(i))
          : tipo === 'servidor'
            ? t.mascaraServidor(i + 1)
            : t.mascaraSubagente(i + 1)

    // Larguras fixas: rótulo | barra | valor. Terminal largo vira duas colunas.
    const cols = Math.max(40, e.props.bodyColumns ?? 80)
    const duas = cols >= 120
    const colW = duas ? Math.floor((cols - 1) / 2) : cols
    const dentro = colW - 4 // borda + respiro
    const ROT = 17
    const VAL = 22
    const W = Math.max(8, Math.min(36, dentro - ROT - VAL))
    const VALW = Math.max(6, dentro - ROT - W)
    // Altura: tudo tem que caber nas linhas que o painel tem, sem rolar.
    // Linha de botões: uma linha se couber; senão duas (modos | o resto); muito estreito, rótulos curtos.
    const rot = {
      completo: `${prefs.modo === 'completo' ? '●' : '○'} ${t.completa}`,
      dicas: `${prefs.modo === 'dicas' ? '●' : '○'} ${t.soDicas}`,
      desligado: `${prefs.modo === 'desligado' ? '●' : '○'} ${t.desligada}`,
      fixar: `${prefs.painelFixo ? '■' : '□'} ${t.painelFixo}`,
      idioma: `${t.idiomaBotao}: ${idioma().toUpperCase()}${prefs.idioma === 'auto' ? ' (auto)' : ''}`,
      ocultar: `${prefs.ocultar ? '■' : '□'} ${t.botaoOcultar}`,
      legenda: vista === 'legenda' ? t.botaoVoltar : t.botaoLegenda,
    }
    const largura = (partes: string[]) => partes.reduce((n, p) => n + p.length, 0) + 2 * (partes.length - 1)
    const botao = (s: string) => `x: ${s}` // um botão "plain" desenha "tecla: rótulo"
    const grupoA = [t.barra, botao(rot.completo), botao(rot.dicas), botao(rot.desligado)]
    const grupoB = [botao(rot.fixar), '│', botao(rot.idioma), '│', botao(rot.ocultar), '│', botao(rot.legenda)]
    // Fora do terminal as teclas viram caixinhas e a fonte muda: a conta de largura não vale, então
    // os botões vão em três linhas curtas.
    const noTerminal = e.surface === 'terminal'
    const umaLinha = noTerminal && largura([...grupoA, '│', ...grupoB]) <= cols - 2
    if (!umaLinha && largura(grupoB) > cols - 2) {
      rot.fixar = prefs.painelFixo ? '■' : '□'
      rot.idioma = idioma().toUpperCase()
      rot.ocultar = prefs.ocultar ? '■' : '□'
      rot.legenda = vista === 'legenda' ? '←' : '?'
    }
    const R = Math.max(10, (e.props.scroll?.bodyRows ?? e.viewport?.rows ?? 30) - (umaLinha ? 1 : noTerminal ? 2 : 3))
    const MOLDURA = 3 // borda de cima, título, borda de baixo

    const card = (titulo: string, cor: string, filhos: RenderChildren[]) => (
      <Box key={titulo} flexDirection="column" borderStyle="round" borderColor={cor} paddingX={1} width={colW}>
        <Text mono={MONO} bold color={cor}>
          {titulo}
        </Text>
        {filhos}
      </Box>
    )
    const linha = (rotulo: string, barraEl: RenderChildren, valor: string, corValor?: string) => (
      <Box key={rotulo} flexDirection="row">
        <Box width={ROT} flexShrink={0}>
          <Text mono={MONO} dimColor>{cortar(rotulo, ROT - 1)}</Text>
        </Box>
        <Box width={W} flexShrink={0} flexDirection="row">
          {barraEl}
        </Box>
        <Box width={VALW} flexShrink={0}>
          <Text mono={MONO} color={corValor}> {cortar(valor, VALW - 1)}</Text>
        </Box>
      </Box>
    )
    const barraEl = (pct: number, cor: string, marca: number | null = null) =>
      segmentosBarra(pct, marca, W).map(s => <Text mono={MONO} {...corDoSegmento(s, cor)}>{s.t}</Text>)
    const vazio = (k: string) => <Text mono={MONO} key={k}> </Text>

    // --- Sua cota da semana (sempre inteira) ---
    const usadoHoje = l && l.semanaPct !== null && l.hojeInicioPct !== null ? Math.max(0, l.semanaPct - l.hojeInicioPct) : null
    const corS = l ? corSemana(l.semanaPct, l.acabaEm, usadoHoje, l.orcamentoHoje) : 'subtle'
    const marca = l && l.hojeInicioPct !== null && l.orcamentoHoje !== null ? l.hojeInicioPct + l.orcamentoHoje : null
    const frase = l ? fraseSemana(l) : { texto: t.aguardando, cor: 'subtle' }
    const reset = l?.semanaReset ? Date.parse(l.semanaReset) : null
    const folgado = R >= 24
    const semanaLinhas: RenderChildren[] = []
    if (l?.semanaPct == null) {
      semanaLinhas.push(<Text mono={MONO} dimColor>{cortar(t.semDadosCota, dentro)}</Text>)
    } else {
      semanaLinhas.push(
        linha(
          t.semana,
          barraEl(l.semanaPct, corS, marca),
          marca === null ? fmtPct(l.semanaPct) : `${fmtPct(l.semanaPct)} · ${t.metaHoje(fmtPct(Math.min(100, marca)))}`,
          corS,
        ),
      )
      if (l.orcamentoHoje !== null && usadoHoje !== null) {
        semanaLinhas.push(
          linha(
            t.hoje,
            barraEl(Math.min(100, (usadoHoje / Math.max(0.1, l.orcamentoHoje)) * 100), corS),
            `${fmtPct(usadoHoje)} ${t.de} ${fmtPct(l.orcamentoHoje)}`,
            corS,
          ),
        )
      }
      if (l.cincoHorasPct !== null) {
        semanaLinhas.push(
          linha(
            t.janela5h,
            barraEl(l.cincoHorasPct, corJanela(l.cincoHorasPct)),
            `${fmtPct(l.cincoHorasPct)}${l.cincoHorasReset ? ` · ${t.libera(horaLocal(Date.parse(l.cincoHorasReset)))}` : ''}`,
            corJanela(l.cincoHorasPct),
          ),
        )
      }
      if (folgado) semanaLinhas.push(vazio('s-vazio'))
      semanaLinhas.push(<Text mono={MONO} color={frase.cor}>{cortar(frase.texto, dentro)}</Text>)
      semanaLinhas.push(
        <Text mono={MONO} dimColor>
          {cortar(`${reset !== null ? t.volta(quando(reset)) : ''}${l.diasUteis !== null ? t.diasTrabalho(l.diasUteis) : ''}`, dentro)}
        </Text>,
      )
      if (folgado && marca !== null) {
        semanaLinhas.push(<Text mono={MONO} dimColor>{cortar(t.legendaMarca(fmtPct(Math.min(100, marca))), dentro)}</Text>)
      }
    }
    const cardSemana = card(t.tituloCota, corS, semanaLinhas)
    const altSemana = MOLDURA + semanaLinhas.length

    // --- Contexto: o gráfico encolhe antes de sumir ---
    const montarContexto = (max: number) => {
      const corC = corContexto(l?.ctxPct ?? null)
      const janela = ctx?.janela ?? l?.ctxJanela ?? 1
      const itens: RenderChildren[] = [
        linha(
          t.ocupado,
          barraEl(l?.ctxPct ?? 0, corC),
          l?.ctxTokens == null ? '—' : `${l.ctxPct ?? 0}% · ${fmt(l.ctxTokens)} ${t.de} ${fmt(l.ctxJanela)}`,
          corC,
        ),
      ]
      let resta = max - 1
      if (prefs.compactarEm !== null && resta >= 6) {
        itens.push(<Text mono={MONO} dimColor>{cortar(`${' '.repeat(ROT)}${t.autoLinha(prefs.compactarEm)}`, dentro)}</Text>)
        resta -= 1
      }
      const ALT = resta >= 12 ? 6 : resta >= 8 ? 4 : 0
      if (ALT > 0) {
        const pontos = historico.slice(-Math.max(8, dentro - 5)).map(p => p.pct)
        itens.push(vazio('c-vazio1'))
        if (pontos.length === 0) {
          itens.push(<Text mono={MONO} dimColor>{cortar(t.graficoEmBreve, dentro)}</Text>)
          resta -= 2
        } else {
          const grafico = graficoContexto(pontos, ALT)
          const limiar = ALT - 1 - Math.min(ALT - 1, Math.floor(0.7 * ALT))
          const eixo = (i: number) => (i === 0 ? '100%' : i === limiar ? '70%' : i === ALT - 1 ? '0%' : '')
          grafico.forEach((segs, i) =>
            itens.push(
              <Box key={`g${i}`} flexDirection="row">
                <Box width={5} flexShrink={0}>
                  <Text mono={MONO} dimColor>{eixo(i).padStart(4)}</Text>
                </Box>
                {segs.map(c => (
                  <Text mono={MONO} {...corDaCelula(c)}>{c.t}</Text>
                ))}
              </Box>,
            ),
          )
          itens.push(<Text mono={MONO} dimColor>{cortar(t.legendaGrafico, dentro)}</Text>)
          resta -= ALT + 2
        }
      }
      const cats: { nome: string; tokens: number; cor: string }[] = []
      for (const c0 of ctx?.categorias ?? []) {
        const nome = nomeCategoria(c0.nome)
        const ja = cats.find(x => x.nome === nome)
        if (ja) ja.tokens += c0.tokens
        else cats.push({ nome, tokens: c0.tokens, cor: c0.cor })
      }
      cats.sort((a, b) => b.tokens - a.tokens)
      if (cats.length > 0 && resta >= 3) {
        const maxCat = Math.max(1, ...cats.map(c => c.tokens))
        const n = Math.min(5, cats.length, resta - 1)
        itens.push(vazio('c-vazio2'))
        cats.slice(0, n).forEach(c =>
          itens.push(
            linha(
              c.nome,
              barraEl((c.tokens / maxCat) * 100, c.cor),
              `${fmt(c.tokens)} · ${Math.round((c.tokens / janela) * 100)}%`,
            ),
          ),
        )
        resta -= n + 1
      }
      const mcp = ctx?.mcp ?? []
      if (mcp.length > 0 && resta >= 3) {
        const n = Math.min(4, mcp.length, resta - 1)
        itens.push(<Text mono={MONO} dimColor>{t.mcpCarregado}</Text>)
        mcp.slice(0, n).forEach((m, i) =>
          itens.push(
            <Box key={`mcp-${m.servidor}`} flexDirection="row">
              <Box width={ROT} flexShrink={0}>
                <Text mono={MONO} color={m.usado ? 'success' : 'warning'}>{m.usado ? t.usado : t.semUso}</Text>
              </Box>
              <Text mono={MONO}>{cortar(`${nomeVisivel('servidor', m.servidor, i)} · ${fmt(m.tokens)}`, dentro - ROT)}</Text>
            </Box>,
          ),
        )
      }
      return { el: card(t.tituloContexto, corC, itens), alt: MOLDURA + itens.length }
    }

    // --- Esta sessão: as etapas mais recentes que couberem ---
    const montarSessao = (max: number) => {
      const itens: RenderChildren[] = []
      const guia = max >= 9
      const comSubs = subs.length > 0 && max >= 12
      const nSubs = comSubs ? Math.min(3, subs.length) : 0
      const k = Math.max(1, max - (guia ? 4 : 0) - (comSubs ? nSubs + 1 : 0))
      const maxEtapa = Math.max(1, ...etapas.map(x => x.entrada + x.saida))
      if (etapas.length === 0) itens.push(<Text mono={MONO} dimColor>{t.nenhumTurno}</Text>)
      etapas.slice(-k).forEach(x =>
        itens.push(
          linha(
            `#${x.n} ${x.hora} ${x.modelo}`,
            segmentosBarra(((x.entrada + x.saida) / maxEtapa) * 100, null, W).map(s => (
              <Text mono={MONO} {...corDoSegmento(s, corModelo(x.modelo))}>{s.t}</Text>
            )),
            `${fmt(x.entrada + x.saida)}${x.agente ? t.sub : x.ferramentas ? t.ferr(x.ferramentas) : ''}`,
          ),
        ),
      )
      if (comSubs) {
        const maxSub = Math.max(1, ...subs.map(s => s.tokens))
        itens.push(<Text mono={MONO} dimColor>{t.subagentes}</Text>)
        subs.slice(-nSubs).forEach((s, i) =>
          itens.push(
            linha(
              nomeVisivel('subagente', s.rotulo, i),
              segmentosBarra((s.tokens / maxSub) * 100, null, W).map(g => (
                <Text mono={MONO} {...corDoSegmento(g, corModelo(s.modelo))}>{g.t}</Text>
              )),
              `${fmt(s.tokens)} · ${s.modelo}`,
            ),
          ),
        )
      }
      if (guia) {
        itens.push(<Text mono={MONO} dimColor>{t.qualModelo}</Text>)
        ;(
          [
            ['opus', t.usoOpus],
            ['sonnet', t.usoSonnet],
            ['haiku', t.usoHaiku],
          ] as const
        ).forEach(([m, uso]) =>
          itens.push(
            <Box key={`guia-${m}`} flexDirection="row">
              <Box width={ROT} flexShrink={0}>
                <Text mono={MONO} color={corModelo(m)}>{`  ■ ${m}`}</Text>
              </Box>
              <Text mono={MONO} dimColor>{cortar(uso, dentro - ROT)}</Text>
            </Box>,
          ),
        )
      }
      return { el: card(t.tituloSessao, 'claude', itens), alt: MOLDURA + itens.length }
    }

    // --- Últimos 7 dias (só entra inteiro) ---
    const ALT_DIAS = MOLDURA + 8
    const montarDias = () => {
      const totais = semana.map(d => Object.values(d.porModelo).reduce((a, b) => a + b, 0))
      const maxDia = Math.max(1, ...totais)
      const modelos = [...new Set(semana.flatMap(d => Object.keys(d.porModelo)))]
      const itens: RenderChildren[] = semana.map((d, i) => {
        const total = totais[i] ?? 0
        const w = Math.round((total / maxDia) * W)
        const partes = Object.entries(d.porModelo)
          .filter(([, v]) => v > 0)
          .sort((a, b) => b[1] - a[1])
        return (
          <Box key={d.dia} flexDirection="row">
            <Box width={ROT} flexShrink={0}>
              <Text mono={MONO} dimColor>{`${diaDaSemana(meioDia(d.dia))} ${idioma() === 'en' ? `${d.dia.slice(5, 7)}/${d.dia.slice(8, 10)}` : `${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}`}`}</Text>
            </Box>
            <Box width={W} flexShrink={0} flexDirection="row">
              {partes.map(([m, v]) => (
                <Text mono={MONO} color={corModelo(m)}>{'█'.repeat(Math.max(1, Math.round((v / Math.max(1, total)) * w)))}</Text>
              ))}
            </Box>
            <Text mono={MONO} dimColor> {total === 0 ? '—' : fmt(total)}</Text>
          </Box>
        )
      })
      itens.push(
        modelos.length > 0 ? (
          <Box key="legenda" flexDirection="row">
            <Box width={ROT} flexShrink={0}>
              <Text mono={MONO} dimColor>{t.legendaDias}</Text>
            </Box>
            {modelos.map(m => (
              <Text mono={MONO} color={corModelo(m)}>■ {m}  </Text>
            ))}
          </Box>
        ) : (
          <Text mono={MONO} dimColor>{t.lendoHistorico}</Text>
        ),
      )
      return card(t.tituloDias, 'suggestion', itens)
    }

    // --- Para onde foi a semana (por projeto) ---
    const montarProjetos = (max: number) => {
      const itens: RenderChildren[] = []
      const total = projetos.lista.reduce((n, p) => n + p.tokens, 0)
      if (total === 0) {
        itens.push(<Text mono={MONO} dimColor>{t.semProjetos}</Text>)
      } else {
        const n = Math.max(1, Math.min(5, max - 2, projetos.lista.length))
        const topo = projetos.lista.slice(0, projetos.lista.length > n ? n - 1 : n)
        const resto = projetos.lista.slice(topo.length).reduce((s, p) => s + p.tokens, 0)
        const linhas = [...topo.map((p, i) => ({ nome: nomeVisivel('projeto', p.nome, i), tokens: p.tokens }))]
        if (resto > 0) linhas.push({ nome: t.outros, tokens: resto })
        const maior = Math.max(1, ...linhas.map(p => p.tokens))
        linhas.forEach(p =>
          itens.push(
            linha(p.nome, barraEl((p.tokens / maior) * 100, 'merged'), `${Math.round((p.tokens / total) * 100)}% · ${fmt(p.tokens)}`),
          ),
        )
        const desde = projetos.desde ? diaDaSemana(meioDia(projetos.desde)) : ''
        itens.push(<Text mono={MONO} dimColor>{cortar(t.notaProjetos(desde), dentro)}</Text>)
      }
      return { el: card(t.tituloProjetos, 'merged', itens), alt: MOLDURA + itens.length }
    }

    // --- Legenda ---
    const cardLegenda = card(t.tituloLegenda, 'text', [
      ...t.legenda.map(([simbolo, cor, texto], i) => (
        <Box key={`leg${i}`} flexDirection="row">
          <Box width={8} flexShrink={0}>
            <Text mono={MONO} color={cor === 'dim' ? undefined : cor} dimColor={cor === 'dim'}>
              {simbolo}
            </Text>
          </Box>
          <Text mono={MONO}>{cortar(texto, cols - 14)}</Text>
        </Box>
      )),
      <Text mono={MONO} key="leg-vazio"> </Text>,
      <Text mono={MONO} key="leg-teclas" dimColor>
        {cortar(t.legendaTeclas, cols - 6)}
      </Text>,
    ])

    const opcao = (m: Modo, tecla: string) => (
      <Button
        key={`modo-${m}`}
        plain
        hotkey={tecla}
        dimColor={prefs.modo !== m}
        label={rot[m]}
        onPress={() => mudarPrefs($, p => ({ ...p, modo: m }))}
      />
    )
    const PROXIMO: Record<Idioma, Idioma> = { pt: 'en', en: 'es', es: 'pt' }
    const itensA = [<Text mono={MONO} dimColor>{t.barra}</Text>, opcao('completo', '1'), opcao('dicas', '2'), opcao('desligado', '3')]
    const itensB = [
      <Button
        key="fixar"
        plain
        hotkey="p"
        dimColor={!prefs.painelFixo}
        label={rot.fixar}
        onPress={() => mudarPrefs($, p => ({ ...p, painelFixo: !p.painelFixo }))}
      />,
      <Text mono={MONO} dimColor>│</Text>,
      <Button
        key="idioma"
        plain
        hotkey="l"
        label={rot.idioma}
        onPress={() => mudarPrefs($, p => ({ ...p, idioma: PROXIMO[idioma()] }))}
      />,
      <Text mono={MONO} dimColor>│</Text>,
      <Button
        key="ocultar"
        plain
        hotkey="m"
        dimColor={!prefs.ocultar}
        label={rot.ocultar}
        onPress={() => mudarPrefs($, p => ({ ...p, ocultar: !p.ocultar }))}
      />,
      <Text mono={MONO} dimColor>│</Text>,
      <Button
        key="legenda"
        plain
        hotkey="h"
        label={rot.legenda}
        onPress={() => update($, vistaA, v => (v === 'legenda' ? 'painel' : 'legenda'))}
      />,
    ]
    const controles = umaLinha ? (
      <Box key="controles" flexDirection="row" gap={2}>
        {itensA}
        <Text mono={MONO} dimColor>│</Text>
        {itensB}
      </Box>
    ) : noTerminal ? (
      <Box key="controles" flexDirection="column">
        <Box key="controles-a" flexDirection="row" gap={2}>
          {itensA}
        </Box>
        <Box key="controles-b" flexDirection="row" gap={2}>
          {itensB}
        </Box>
      </Box>
    ) : (
      <Box key="controles" flexDirection="column">
        <Box key="controles-a" flexDirection="row" gap={2}>
          {itensA}
        </Box>
        <Box key="controles-b" flexDirection="row" gap={2}>
          {itensB.slice(0, 3)}
        </Box>
        <Box key="controles-c" flexDirection="row" gap={2}>
          {itensB.slice(4)}
        </Box>
      </Box>
    )

    if (vista === 'legenda') {
      return (
        <Box flexDirection="column">
          {controles}
          <Box width={cols}>{cardLegenda}</Box>
        </Box>
      )
    }

    if (duas) {
      // Esquerda: cota + sessão. Direita: contexto + 7 dias (se couber).
      let restoEsq = R - altSemana
      const proj = restoEsq - MOLDURA >= 3 ? montarProjetos(restoEsq - MOLDURA - 5) : null
      restoEsq -= proj?.alt ?? 0
      const sessao = restoEsq - MOLDURA >= 2 ? montarSessao(restoEsq - MOLDURA) : null
      const temDias = R - ALT_DIAS - MOLDURA >= 9
      const contexto = montarContexto(R - (temDias ? ALT_DIAS : 0) - MOLDURA)
      return (
        <Box flexDirection="column">
          {controles}
          <Box flexDirection="row" gap={1}>
            <Box flexDirection="column" width={colW}>
              {cardSemana}
              {proj?.el ?? null}
              {sessao?.el ?? null}
            </Box>
            <Box flexDirection="column" width={colW}>
              {contexto.el}
              {temDias ? montarDias() : null}
            </Box>
          </Box>
        </Box>
      )
    }

    // Uma coluna: cota, contexto, sessão e 7 dias, na ordem, até acabar a altura.
    let resta = R - altSemana
    const proj = resta - MOLDURA >= 3 ? montarProjetos(Math.min(7, resta - MOLDURA)) : null
    resta -= proj?.alt ?? 0
    const contexto = resta - MOLDURA >= 4 ? montarContexto(Math.min(14, resta - MOLDURA)) : null
    resta -= contexto?.alt ?? 0
    const sessao = resta - MOLDURA >= 2 ? montarSessao(Math.min(8, resta - MOLDURA)) : null
    resta -= sessao?.alt ?? 0
    return (
      <Box flexDirection="column">
        {controles}
        {cardSemana}
        {proj?.el ?? null}
        {contexto?.el ?? null}
        {sessao?.el ?? null}
        {resta >= ALT_DIAS ? montarDias() : null}
      </Box>
    )
  })
}
