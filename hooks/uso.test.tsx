import { expect, test } from 'claude-code/testing'

import {
  avaliarTarefa,
  instrucaoSubagente,
  modeloDoSubagente,
  bytesUtf8,
  definirFuso,
  definirIdioma,
  diaLocal,
  diasUteisRestantes,
  escolherDica,
  fmt,
  graficoContexto,
  lerPedaco,
  cacheFrio,
  duracao,
  letraMascara,
  limiteCompactar,
  nomeProjeto,
  orcamentoDoDia,
  preverFim,
  segmentosBarra,
} from './calculo'
import type { Situacao } from './calculo'

// Os testes rodam como em São Paulo (UTC-3), em português, em qualquer máquina.
definirFuso(-180)
definirIdioma('pt')

const linha = (id: string, ts: string, out: number) =>
  JSON.stringify({
    type: 'assistant',
    timestamp: ts,
    sessionId: 's1',
    message: {
      id,
      model: 'claude-opus-5-5',
      usage: { input_tokens: 10, output_tokens: out, cache_creation_input_tokens: 100, cache_read_input_tokens: 5000 },
    },
  })

test('lê só linhas completas e conta cada resposta uma vez', async () => {
  const texto = [
    linha('a', '2026-11-26T15:00:00Z', 50),
    linha('a', '2026-11-26T15:00:00Z', 50), // mesmo id: outro bloco da mesma resposta
    linha('b', '2026-11-26T02:00:00Z', 7), // 23h do dia 25 em São Paulo
    '{"type":"assistant","incompleta',
  ].join('\n')
  const r = lerPedaco(texto, null, 0)
  expect(r.registros.length).toBe(2)
  expect(r.registros[0]?.modelo).toBe('opus')
  expect(r.registros[1]?.dia).toBe('2026-11-25')
  expect(r.ultimoId).toBe('b')
  expect(r.consumido).toBe(bytesUtf8(texto.slice(0, texto.lastIndexOf('\n') + 1)))
  expect(lerPedaco(linha('b', '2026-11-26T02:00:00Z', 7) + '\n', 'b', 0).registros.length).toBe(0)
})

test('prevê o fim da cota por dias de trabalho, sem alarme no primeiro dia', async () => {
  const reset = Date.parse('2026-11-28T12:00:00Z') // sáb 09h em SP; janela começou sáb 21
  const quinta = Date.parse('2026-11-26T13:00:00Z') // 4 dias de trabalho corridos (seg a qui)
  const iso = new Date(reset).toISOString()
  // 85% em 4 dias (~21%/dia): sexta passa de 100%.
  expect(diaLocal(preverFim(85, iso, quinta) ?? 0)).toBe('2026-11-27')
  // 60% em 4 dias (15%/dia): sexta fecha em 75%, não acaba.
  expect(preverFim(60, iso, quinta)).toBe(null)
  // Primeiro dia da janela (o caso do print: 9% onze horas depois do reset): sem previsão.
  const resetQui = Date.parse('2026-12-03T13:00:00Z')
  expect(preverFim(9, new Date(resetQui).toISOString(), Date.parse('2026-11-27T00:00:00Z'))).toBe(null)
})

test('orçamento do dia: quinta com reset sábado 09h tem 2 dias de trabalho', async () => {
  const quinta = Date.parse('2026-11-26T13:00:00Z') // qui 10h em SP
  const sabado = Date.parse('2026-11-28T12:00:00Z') // sáb 09h em SP
  expect(diasUteisRestantes(quinta, sabado, false)).toBe(2)
  expect(orcamentoDoDia(70, quinta, sabado, false).orcamento).toBe(15)
  // Domingo, com reset na segunda às 9h: nada de dia útil antes do reset.
  const domingo = Date.parse('2026-11-29T15:00:00Z')
  const segunda = Date.parse('2026-11-30T12:00:00Z')
  expect(orcamentoDoDia(80, domingo, segunda, false).orcamento).toBe(null)
  // Quem trabalha no fim de semana conta o sábado quando o reset é à tarde.
  expect(diasUteisRestantes(quinta, sabado, true)).toBe(2)
  expect(diasUteisRestantes(quinta, Date.parse('2026-11-28T20:00:00Z'), true)).toBe(3)
})

const base: Situacao = {
  agora: Date.parse('2026-11-26T13:00:00Z'),
  ctxPct: 30,
  semanaPct: 40,
  semanaReset: '2026-11-28T12:00:00Z',
  acabaEm: null,
  hojeUsado: 2,
  orcamentoHoje: 30,
  cincoPct: 10,
  cincoReset: '2026-11-26T18:00:00Z',
  modelo: 'opus',
  caroSeguidos: 0,
  turnosSessao: 1,
  ctxJanela: 200000,
  mcpOcioso: { tokens: 0, nomes: [] },
  primeiroTurnoDoDia: false,
}

test('dica: uma só, a mais urgente, e nunca repetida', async () => {
  expect(escolherDica(base, new Set())).toBe(null)

  const bomDia = escolherDica({ ...base, primeiroTurnoDoDia: true }, new Set())
  expect(bomDia?.chave).toBe('bomdia:2026-11-26')
  expect(bomDia?.texto).toContain('hoje cabem ~30%')

  // Contexto alto e orçamento estourado juntos: a cota vem primeiro.
  const s = { ...base, ctxPct: 88, hojeUsado: 31 }
  const primeira = escolherDica(s, new Set())
  expect(primeira?.chave).toBe('orc:2026-11-26')
  const segunda = escolherDica(s, new Set([primeira?.chave ?? '']))
  expect(segunda?.chave).toBe('ctx85')
  expect(escolherDica(s, new Set(['orc:2026-11-26', 'ctx85', 'ctx70']))).toBe(null)

  const cinco = escolherDica({ ...base, cincoPct: 84 }, new Set())
  expect(cinco?.texto).toContain('libera às 15:00')
})

test('barra com marcador da meta do dia', async () => {
  const segs = segmentosBarra(50, 75, 8)
  expect(segs.map(s => s.t).join('')).toBe('████░┃░░')
  expect(segs.map(s => s.tipo)).toEqual(['cheio', 'vazio', 'marca', 'vazio'])
})

test('formata em pt-BR e usa o fuso de São Paulo', async () => {
  expect(fmt(1234)).toBe('1,2 mil')
  expect(fmt(3456789)).toBe('3,5 mi')
  expect(diaLocal(Date.parse('2026-11-27T01:30:00Z'))).toBe('2026-11-26')
})

const LEITURA = {
  ctxPct: 72,
  ctxTokens: 144000,
  ctxJanela: 200000,
  custoUsd: 3.4,
  cincoHorasPct: 20,
  cincoHorasReset: '2026-11-26T18:00:00Z',
  semanaPct: 48,
  semanaReset: '2026-11-28T12:00:00Z',
  acabaEm: null,
  hojeInicioPct: 40,
  orcamentoHoje: 30,
  diasUteis: 2,
  modelo: 'opus',
}

const semear = (on: any) =>
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'leitura'
      ? { value: { value: { shape: 'leitura-3', value: LEITURA }, version: 1 } }
      : e.key === 'dica'
        ? { value: { value: { shape: 'dica-1', value: { texto: 'Contexto em 72%: teste', nivel: 'info' } }, version: 1 } }
        : next(e),
  )

test('a barra mostra semana, orçamento de hoje, 5h, contexto e a dica', async ($, on) => {
  semear(on)
  const ui = await $.ui.mount({
    plugin: 'token-pace',
    component: 'AbovePrompt',
    surface: 'terminal',
    props: { hasSurvey: false },
  } as any)
  expect((await ui.find({ type: 'Text', text: /hoje 8% de 30%/ }))?.text).toContain('hoje 8% de 30%')
  expect((await ui.find({ type: 'Text', text: /^20%$/ }))?.text).toBe('20%')
  expect((await ui.find({ type: 'Text', text: /^72%$/ }))?.text).toBe('72%')
  expect((await ui.find({ type: 'Text', text: /dica/ }))?.text).toContain('Contexto em 72%')
  await ui.unmount()
})

test('o painel /pace desenha os quatro cartões em toda superfície', async ($, on) => {
  semear(on)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'token-pace',
      component: 'Pane',
      requestId: 'mapa-uso',
      surface,
      props: {
        title: 'Uso do Claude',
        isFocused: false,
        bodyColumns: 70,
        placement: 'dock',
        scroll: { offset: 0, bodyRows: 60 },
        view: {},
      },
    } as any)
    for (const t of ['SUA COTA DA SEMANA', 'CONTEXTO', 'ESTA SESSÃO', 'ÚLTIMOS 7 DIAS']) {
      expect((await ui.find({ type: 'Text', text: new RegExp(t) }))?.text).toContain(t)
    }
    expect((await ui.find({ type: 'Text', text: /No ritmo/ }))?.text).toContain('No ritmo')
    await ui.unmount()
  }
})

test('avalia a tarefa: simples, complexa ou nenhuma', async () => {
  expect(avaliarTarefa('traduz esse parágrafo para o inglês por favor').motivo).toBe('tradução')
  expect(avaliarTarefa('me dá 5 títulos para esse vídeo sobre tubarões').tipo).toBe('simples')
  expect(avaliarTarefa('o que é um webhook no n8n?').motivo).toBe('pergunta rápida')
  expect(avaliarTarefa('refatora o motor de render para usar filas').tipo).toBe('complexa')
  expect(avaliarTarefa('traduz o erro que aparece no deploy').tipo).toBe('complexa')
  expect(avaliarTarefa('pode seguir').tipo).toBe('neutra')
  expect(avaliarTarefa('vamos ajustar a cor do botão principal da tela').tipo).toBe('neutra')
})

test('gráfico do contexto: colunas por turno e a linha dos 70%', async () => {
  const g = graficoContexto([10, 50, 90], 4)
  expect(g.length).toBe(4)
  // Linha de cima: só a coluna de 90% chega lá (parcial).
  expect(g[0]?.map(c => c.t).join('')).toBe('  ▅')
  // Linha do limiar (70% de 4 = linha 2 de baixo): tracejada onde não há barra.
  expect(g[1]?.map(c => c.t).join('')).toBe('──█')
  expect(g[1]?.[1]?.cor).toBe('error')
  expect(g[3]?.map(c => c.t).join('')).toBe('▃██')
  expect(g[3]?.[0]?.cor).toBe('success')
})

test('tarefa simples no Opus: pergunta e, se aceitar, o turno vai para o Sonnet', async ($, on) => {
  let pergunta = ''
  let modeloDoPasso = ''
  const loja = new Map<string, unknown>()
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('clock.now', () => ({ value: Date.parse('2026-11-26T13:00:00Z') }))
  on('store.get', (_, e: any) => ({ value: loja.get(e.key) }) as any)
  on('store.set', (_, e: any) => {
    loja.set(e.key, e.value)
    return { value: {} } as any
  })
  on('tool.call', { tool: 'AskUserQuestion' }, (_, e: any) => {
    const q = e.questions?.[0]?.question ?? ''
    pergunta = q
    return { result: { questions: e.questions, answers: { [q]: 'Usar Sonnet nesta' } } } as any
  })
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }) as any)
  on('turn.step', async function* (_, e) {
    modeloDoPasso = e.model
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as any
  })

  await $.prompt.submit({ text: 'traduz esse parágrafo para o inglês por favor', wait: false } as any)
  expect(pergunta).toContain('Parece uma tarefa simples (tradução)')

  await $.turn.start({ text: 'x', turnId: 't1' } as any)
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1 } as any)) {
    // consome o stream
  }
  expect(modeloDoPasso).toBe('sonnet')
})

test('terminal largo: o painel vem em duas colunas, sem erro', async ($, on) => {
  semear(on)
  const ui = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'terminal',
    props: { title: 'Uso do Claude', isFocused: false, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 14 }, view: {} },
  } as any)
  // 14 linhas, como no print: cota, sessão e contexto aparecem; os 7 dias ficam de fora.
  for (const t of ['SUA COTA DA SEMANA', 'CONTEXTO', 'ESTA SESSÃO']) {
    expect((await ui.find({ type: 'Text', text: new RegExp(t) }))?.text).toContain(t)
  }
  expect(await ui.find({ type: 'Text', text: /ÚLTIMOS 7 DIAS/ })).toBeUndefined()
  await ui.unmount()

  // Com 30 linhas, tudo entra.
  const alto = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'terminal',
    props: { title: 'Uso do Claude', isFocused: false, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
  } as any)
  for (const t of ['SUA COTA DA SEMANA', 'CONTEXTO', 'ESTA SESSÃO', 'ÚLTIMOS 7 DIAS', 'Qual modelo usar']) {
    expect((await alto.find({ type: 'Text', text: new RegExp(t) }))?.text).toContain(t)
  }
  await alto.unmount()
})

const comModo = (on: any, modo: string) =>
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'prefs'
      ? { value: { value: { shape: 'prefs-4', value: { modo, painelFixo: false, idioma: 'pt', ocultar: false, compactarEm: null } }, version: 1 } }
      : e.key === 'leitura'
        ? { value: { value: { shape: 'leitura-3', value: LEITURA }, version: 1 } }
        : e.key === 'dica'
          ? { value: { value: { shape: 'dica-1', value: { texto: 'Contexto em 72%: teste', nivel: 'info' } }, version: 1 } }
          : next(e),
  )

const BANDA = { plugin: 'token-pace', component: 'AbovePrompt', surface: 'terminal', props: { hasSurvey: false } } as any

test('modo "só dicas": a barra mostra só a linha da dica', async ($, on) => {
  comModo(on, 'dicas')
  const ui = await $.ui.mount(BANDA)
  expect((await ui.find({ type: 'Text', text: /dica/ }))?.text).toContain('Contexto em 72%')
  expect(await ui.find({ type: 'Text', text: /semana/ })).toBeUndefined()
  await ui.unmount()
})

test('modo "desligado": nada do mod acima do prompt', async ($, on) => {
  comModo(on, 'desligado')
  const ui = await $.ui.mount(BANDA)
  expect(await ui.find({ type: 'Text', text: /dica|semana/ })).toBeUndefined()
  await ui.unmount()
})

test('o painel tem os controles e um toque troca o modo', async ($, on) => {
  semear(on)
  let gravado: unknown = null
  on('store.set', (_, e: any) => {
    gravado = e.value
    return { value: {} } as any
  })
  const ui = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'terminal',
    props: { title: 'Uso do Claude', isFocused: true, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
  } as any)
  const dicas = await ui.find({ type: 'Button', key: 'modo-dicas' })
  expect(dicas?.props.label).toBe('○ só dicas')
  await ui.press({ key: 'modo-dicas' })
  expect((await ui.find({ type: 'Button', key: 'modo-dicas' }))?.props.label).toBe('● só dicas')
  // A escolha fica guardada para as próximas sessões.
  expect(gravado).toEqual({ modo: 'dicas', painelFixo: false, idioma: 'auto', ocultar: false, compactarEm: null })
  await ui.unmount()
})

test('inglês e espanhol: números, dicas e tarefas', async () => {
  definirIdioma('en')
  expect(fmt(1234)).toBe('1.2k')
  expect(fmt(3456789)).toBe('3.5M')
  const en = escolherDica({ ...base, primeiroTurnoDoDia: true }, new Set())
  expect(en?.texto).toBe("Week at 40%, resets Sat 09:00. To make it, today's budget is ~30%.")
  expect(avaliarTarefa('translate this paragraph into Spanish please').motivo).toBe('translation')
  expect(avaliarTarefa('refactor the render engine to use queues').tipo).toBe('complexa')

  definirIdioma('es')
  expect(fmt(1234)).toBe('1,2 mil')
  const es = escolherDica({ ...base, ctxPct: 88 }, new Set())
  expect(es?.texto).toContain('Contexto al 88%')
  expect(avaliarTarefa('traduce este párrafo al inglés por favor').motivo).toBe('traducción')
  expect(avaliarTarefa('¿qué es un webhook en n8n?').tipo).toBe('simples')
  definirIdioma('pt')
})

test('a barra e o painel em inglês', async ($, on) => {
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'prefs'
      ? { value: { value: { shape: 'prefs-4', value: { modo: 'completo', painelFixo: false, idioma: 'en', ocultar: false, compactarEm: null } }, version: 1 } }
      : e.key === 'leitura'
        ? { value: { value: { shape: 'leitura-3', value: LEITURA }, version: 1 } }
        : next(e),
  )
  const banda = await $.ui.mount(BANDA)
  expect((await banda.find({ type: 'Text', text: /today 8% of 30%/ }))?.text).toContain('today 8% of 30%')
  await banda.unmount()
  const painel = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'terminal',
    props: { title: 'token-pace', isFocused: false, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
  } as any)
  for (const t of ['YOUR WEEKLY QUOTA', 'CONTEXT', 'THIS SESSION', 'LAST 7 DAYS', "today's cap"]) {
    expect((await painel.find({ type: 'Text', text: new RegExp(t) }))?.text).toContain(t)
  }
  await painel.unmount()
  definirIdioma('pt')
})

test('a meta de hoje vem escrita ao lado da barra da semana', async ($, on) => {
  semear(on)
  const ui = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'terminal',
    props: { title: 'token-pace', isFocused: false, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 14 }, view: {} },
  } as any)
  expect((await ui.find({ type: 'Text', text: /meta hoje/ }))?.text).toContain('48% · meta hoje ┃ 70%')
  await ui.unmount()
})

test('projeto: nome curto, pasta pessoal vira ~', async () => {
  expect(nomeProjeto('C:\\Users\\fulano\\Desktop\\site-loja', 'C:/Users/fulano')).toBe('site-loja')
  expect(nomeProjeto('C:\\Users\\fulano', 'C:/Users/fulano')).toBe('~')
  expect(nomeProjeto('/home/ana/projetos/app/', '/home/ana')).toBe('app')
  expect(letraMascara(0)).toBe('A')
  expect(letraMascara(27)).toBe('AB')
  const linhaCwd = JSON.stringify({
    type: 'assistant',
    timestamp: '2026-11-26T15:00:00Z',
    sessionId: 's1',
    cwd: '/home/ana/projetos/app',
    message: { id: 'x', model: 'claude-sonnet-5-5', usage: { input_tokens: 1, output_tokens: 2 } },
  })
  expect(lerPedaco(linhaCwd + '\n', null, 0).registros[0]?.cwd).toBe('/home/ana/projetos/app')
})

const PROJ = { desde: '2026-11-21', lista: [{ nome: 'site-loja', tokens: 600000 }, { nome: 'canal', tokens: 300000 }, { nome: '~', tokens: 100000 }] }

const comProjetos = (on: any, ocultar: boolean, vista = 'painel') =>
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'prefs'
      ? { value: { value: { shape: 'prefs-4', value: { modo: 'completo', painelFixo: false, idioma: 'pt', ocultar, compactarEm: null } }, version: 1 } }
      : e.key === 'leitura'
        ? { value: { value: { shape: 'leitura-3', value: LEITURA }, version: 1 } }
        : e.key === 'projetos'
          ? { value: { value: { shape: 'proj-1', value: PROJ }, version: 1 } }
          : e.key === 'vista'
            ? { value: { value: { shape: 'vista-1', value: vista }, version: 1 } }
            : next(e),
  )

const PAINEL_30 = {
  plugin: 'token-pace',
  component: 'Pane',
  requestId: 'mapa-uso',
  surface: 'terminal',
  props: { title: 'token-pace', isFocused: true, bodyColumns: 210, placement: 'dock', scroll: { offset: 0, bodyRows: 34 }, view: {} },
} as any

test('para onde foi a semana: % por projeto, e nomes ocultos para print', async ($, on) => {
  comProjetos(on, false)
  const ui = await $.ui.mount(PAINEL_30)
  expect((await ui.find({ type: 'Text', text: /PARA ONDE FOI A SEMANA/ }))?.text).toContain('por projeto')
  expect((await ui.find({ type: 'Text', text: /site-loja/ }))?.text).toContain('site-loja')
  expect((await ui.find({ type: 'Text', text: /60% · 600 mil/ }))?.text).toContain('60%')
  await ui.unmount()
})

test('com "ocultar nomes" o painel não mostra o nome do projeto', async ($, on) => {
  comProjetos(on, true)
  const ui = await $.ui.mount(PAINEL_30)
  expect(await ui.find({ type: 'Text', text: /site-loja/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /projeto A/ }))?.text).toContain('projeto A')
  await ui.unmount()
})

test('a legenda explica a marca da meta e as cores', async ($, on) => {
  comProjetos(on, false, 'legenda')
  const ui = await $.ui.mount(PAINEL_30)
  expect((await ui.find({ type: 'Text', text: /LEGENDA/ }))?.text).toContain('LEGENDA')
  expect((await ui.find({ type: 'Text', text: /meta de hoje/ }))?.text).toContain('meta de hoje')
  expect((await ui.find({ type: 'Button', key: 'legenda' }))?.props.label).toBe('← painel')
  await ui.unmount()
})

test('cache frio: só depois da validade e com contexto pesado', async () => {
  const h = 60 * 60 * 1000
  expect(cacheFrio(10 * h, 8.5 * h, h, 144000)).toBe(true)
  expect(cacheFrio(10 * h, 9.5 * h, h, 144000)).toBe(false)
  expect(cacheFrio(10 * h, 9.5 * h, 5 * 60 * 1000, 144000)).toBe(true)
  expect(cacheFrio(10 * h, 8 * h, h, 5000)).toBe(false) // contexto leve: não vale avisar
  expect(cacheFrio(10 * h, 8 * h, null, 144000)).toBe(false) // validade desconhecida
  expect(duracao(45 * 60 * 1000)).toBe('45 min')
  expect(duracao(90 * 60 * 1000)).toBe('1h30')
  expect(duracao(2 * h)).toBe('2h')
})

test('compactar: só 40 a 90, ou off', async () => {
  expect(limiteCompactar('60')).toBe(60)
  expect(limiteCompactar('60%')).toBe(60)
  expect(limiteCompactar('off')).toBe('off')
  expect(limiteCompactar('20')).toBe(null)
  expect(limiteCompactar('muito')).toBe(null)
})

test('a barra mostra quanto cada mensagem relê', async ($, on) => {
  semear(on)
  const ui = await $.ui.mount(BANDA)
  expect((await ui.find({ type: 'Text', text: /relê 144 mil\/msg/ }))?.text).toContain('relê 144 mil/msg')
  await ui.unmount()
})

test('conversa grande: a pergunta aparece com o custo, e "mesmo assim" troca para o Sonnet', async ($, on) => {
  let pergunta = ''
  let opcoes: string[] = []
  let modeloDoPasso = ''
  const loja = new Map<string, unknown>()
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'leitura' ? { value: { value: { shape: 'leitura-3', value: { ...LEITURA, ctxTokens: 380000 } }, version: 1 } } : next(e),
  )
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('clock.now', () => ({ value: Date.parse('2026-11-26T13:00:00Z') }))
  on('store.get', (_, e: any) => ({ value: loja.get(e.key) }) as any)
  on('store.set', (_, e: any) => {
    loja.set(e.key, e.value)
    return { value: {} } as any
  })
  on('tool.call', { tool: 'AskUserQuestion' }, (_, e: any) => {
    const q = e.questions?.[0]
    pergunta = q?.question ?? ''
    opcoes = (q?.options ?? []).map((o: any) => o.label)
    return { result: { questions: e.questions, answers: { [pergunta]: 'Usar Sonnet mesmo assim' } } } as any
  })
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }) as any)
  on('turn.step', async function* (_, e) {
    modeloDoPasso = e.model
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as any
  })

  await $.prompt.submit({ text: 'traduza uma frase para o inglês', wait: false } as any)
  expect(pergunta).toContain('esta conversa já tem 380 mil tokens')
  expect(pergunta).toContain('subagente')
  expect(opcoes[0]).toBe('Subagente haiku (não relê a conversa)')
  expect(opcoes).toContain('Usar Sonnet mesmo assim')
  await $.turn.start({ text: 'x', turnId: 't9' } as any)
  for await (const _ of $.turn.step({ turnId: 't9', index: 0, model: 'claude-opus-5-5', messageCount: 1 } as any)) {
    // consome o stream
  }
  expect(modeloDoPasso).toBe('sonnet')
})

test('subagente barato: Haiku no mecânico, Sonnet quando o texto pede qualidade', async () => {
  expect(modeloDoSubagente(avaliarTarefa('traduz para o inglês: bom dia, equipe').chave)).toBe('haiku')
  expect(modeloDoSubagente(avaliarTarefa('faz um resumo desse texto em 3 linhas por favor').chave)).toBe('sonnet')
  expect(instrucaoSubagente('haiku')).toContain('model "haiku"')
})

test('escolheu o subagente: o modelo principal recebe a instrução de delegar, sem trocar de modelo', async ($, on) => {
  let contexto: readonly string[] = []
  let modeloDoPasso = ''
  const loja = new Map<string, unknown>()
  on('state.get', (_: unknown, e: any, next: any) =>
    e.key === 'leitura' ? { value: { value: { shape: 'leitura-3', value: { ...LEITURA, ctxTokens: 380000 } }, version: 1 } } : next(e),
  )
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('clock.now', () => ({ value: Date.parse('2026-11-26T13:00:00Z') }))
  on('store.get', (_, e: any) => ({ value: loja.get(e.key) }) as any)
  on('store.set', (_, e: any) => {
    loja.set(e.key, e.value)
    return { value: {} } as any
  })
  on('tool.call', { tool: 'AskUserQuestion' }, (_, e: any) => {
    const q = e.questions?.[0]?.question ?? ''
    return { result: { questions: e.questions, answers: { [q]: 'Subagente haiku (não relê a conversa)' } } } as any
  })
  on('prompt.submit', (_, e: any) => {
    contexto = e.context ?? []
    return { text: e.text }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }) as any)
  on('turn.step', async function* (_, e) {
    modeloDoPasso = e.model
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as any
  })

  await $.prompt.submit({ text: 'traduza o parágrafo acima para o inglês', wait: false } as any)
  expect(contexto.join(' ')).toContain('model "haiku"')
  await $.turn.start({ text: 'x', turnId: 't10' } as any)
  for await (const _ of $.turn.step({ turnId: 't10', index: 0, model: 'claude-opus-5-5', messageCount: 1 } as any)) {
    // consome o stream
  }
  expect(modeloDoPasso).toBe('claude-opus-5-5')
})

test('linha de botões: uma linha no terminal largo, duas no estreito, sempre com todos os botões', async ($, on) => {
  semear(on)
  for (const [colunas, duasLinhas] of [[210, false], [140, false], [130, true], [100, true], [80, true], [60, true]] as const) {
    const ui = await $.ui.mount({
      plugin: 'token-pace',
      component: 'Pane',
      requestId: 'mapa-uso',
      surface: 'terminal',
      props: { title: 'token-pace', isFocused: true, bodyColumns: colunas, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
    } as any)
    for (const k of ['modo-completo', 'modo-dicas', 'modo-desligado', 'fixar', 'idioma', 'ocultar', 'legenda']) {
      expect(await ui.find({ type: 'Button', key: k })).toBeDefined()
    }
    expect(`${colunas}:${(await ui.find({ type: 'Box', key: 'controles-b' })) !== undefined}`).toBe(`${colunas}:${duasLinhas}`)
    expect((await ui.find({ type: 'Text', text: /SUA COTA DA SEMANA/ }))?.text).toContain('SUA COTA')
    await ui.unmount()
  }
})

test('projeto: pastas geradas e genéricas contam para a de cima', async () => {
  expect(nomeProjeto('C:/Users/fulano/OpenBot/Agents/agent-1e50281e', 'C:/Users/fulano')).toBe('OpenBot')
  expect(nomeProjeto('/home/ana/app/.claude/worktrees/agent-a5993ab0', '/home/ana')).toBe('app')
  expect(nomeProjeto('/home/ana/projetos/site-loja', '/home/ana')).toBe('site-loja')
  expect(nomeProjeto('/home/ana/.claude/worktrees/3f2a9c1d7e4b', '/home/ana')).toBe('~')
  expect(nomeProjeto('/home/ana/x/1f0e6a3c-9b2d-4e8f-a1b2-c3d4e5f60718', '/home/ana')).toBe('x')
  expect(nomeProjeto('/home/ana/projetos/cafe2024', '/home/ana')).toBe('cafe2024')
})

test('app desktop: botões em três linhas, todos presentes', async ($, on) => {
  semear(on)
  const ui = await $.ui.mount({
    plugin: 'token-pace',
    component: 'Pane',
    requestId: 'mapa-uso',
    surface: 'desktop',
    props: { title: 'token-pace', isFocused: true, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
  } as any)
  for (const k of ['modo-completo', 'modo-dicas', 'modo-desligado', 'fixar', 'idioma', 'ocultar', 'legenda']) {
    expect(await ui.find({ type: 'Button', key: k })).toBeDefined()
  }
  expect(await ui.find({ type: 'Box', key: 'controles-c' })).toBeDefined()
  await ui.unmount()
})
