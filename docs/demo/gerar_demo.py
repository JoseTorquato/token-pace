"""Gera o vídeo de demonstração do token-pace (GIF para o README e MP4 para redes).

Desenha a tela do terminal caractere por caractere, como o Claude Code faz,
com os textos reais do mod. Os números são de exemplo.

Uso:  python -I gerar_demo.py <pasta de saída> [pt|en]
"""

import hashlib
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

# ---------- Aparência ----------

FONTE = 'C:/Windows/Fonts/CascadiaMono.ttf'
FONTE_LEGENDA = 'C:/Windows/Fonts/segoeui.ttf'
FONTE_LEGENDA_B = 'C:/Windows/Fonts/segoeuib.ttf'
TAM = 15
COLS, LINHAS = 140, 38
FPS = 12

COR = {
    'fundo': (24, 24, 27),
    'janela': (36, 36, 40),
    'text': (228, 228, 231),
    'dim': (130, 130, 138),
    'success': (78, 186, 101),
    'warning': (255, 193, 7),
    'error': (255, 107, 128),
    'claude': (215, 119, 87),
    'suggestion': (177, 185, 249),
    'merged': (175, 135, 255),
    'subtle': (80, 80, 88),
    'borda': (90, 90, 98),
    'mcp': (106, 182, 255),
    'skills': (255, 200, 60),
}

fonte = ImageFont.truetype(FONTE, TAM)
fonte_b = ImageFont.truetype(FONTE, TAM)
try:
    fonte_b.set_variation_by_name('Bold')
except Exception:
    pass
ASC, DESC = fonte.getmetrics()
CW = round(fonte.getlength('M'))
LH = ASC + DESC
MARGEM = 24
TOPO = 34  # barra da janela
LEG_H = 64
W = MARGEM * 2 + COLS * CW
H = TOPO + LINHAS * LH + MARGEM + LEG_H
W += W % 2
H += H % 2

# ---------- Textos (os mesmos do mod) ----------

TX = {
    'pt': dict(
        semana='semana', hoje='hoje', de='de', contexto='contexto', modelo='modelo', sessao='sessão', dica='dica', rele='relê',
        mil=' mil', dec=',', titulo_cota='SUA COTA DA SEMANA', titulo_ctx='CONTEXTO · o que cada mensagem relê',
        titulo_sessao='ESTA SESSÃO · tokens por etapa', titulo_dias='ÚLTIMOS 7 DIAS · esta máquina',
        janela='janela de 5h', ocupado='ocupado', libera='libera', meta='meta hoje ┃',
        ritmo='No ritmo: dá para chegar até o reset.', volta='Volta sáb 09:00 · 2 dias de trabalho até lá',
        legenda_graf='     cada coluna é um turno · passou dos 70%: /compact ou sessão nova',
        qual='Qual modelo usar:', opus='tarefa difícil, código grande, decisão', sonnet='o dia a dia',
        haiku='texto curto, tradução, formatação', barra='barra:', completa='completa', so_dicas='só dicas',
        desligada='desligada', fixo='painel fixo', idioma='idioma',
        cats=['Conversa', 'Ferramentas', 'MCP', 'Skills', 'CLAUDE.md'],
        semana_curta=['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'],
        ferr='ferr.', ocultar='ocultar nomes', bt_legenda='? legenda', bt_voltar='← painel',
        titulo_proj='PARA ONDE FOI A SEMANA · por projeto', outros='outros', projeto='projeto',
        nota_proj='% dos tokens desde sáb (estimativa: a cota não vem por projeto)',
        titulo_legenda='LEGENDA · o que cada coisa quer dizer',
        legenda=[
            ('┃', 'text', 'meta de hoje: até onde a semana pode ir no fim do dia para a cota durar até o reset'),
            ('█', 'success', 'verde: no ritmo · contexto abaixo de 50%'),
            ('█', 'warning', 'amarelo: perto do orçamento do dia · contexto entre 50% e 70%'),
            ('█', 'error', 'vermelho: passou do orçamento ou a cota vai faltar · contexto acima de 70%'),
            ('hoje', 'dim', '"hoje 4% de 15%": quanto da semana você gastou hoje, contra o orçamento do dia'),
            ('5h', 'dim', 'a janela de 5 horas do plano e a hora em que ela libera'),
            ('▁▃▅▇', 'success', 'gráfico do contexto: uma coluna por turno; a linha ── marca 70%'),
            ('✓ ○', 'warning', 'servidor MCP usado nesta sessão (✓) ou carregado sem uso (○), pesando em toda mensagem'),
            ('■', 'claude', 'opus'),
            ('■', 'suggestion', 'sonnet'),
            ('■', 'success', 'haiku'),
            ('tokens', 'dim', 'entrada + saída + cache escrito; o cache lido fica de fora (é barato)'),
            ('%', 'dim', '"por projeto" é estimativa pelos tokens: a Anthropic não informa a cota por projeto'),
        ],
        teclas='teclas: 1 2 3 modo da barra · p painel fixo · l idioma · m ocultar nomes · h legenda',
    ),
    'en': dict(
        semana='week', hoje='today', de='of', contexto='context', modelo='model', sessao='session', dica='tip', rele='re-reads',
        mil='k', dec='.', titulo_cota='YOUR WEEKLY QUOTA', titulo_ctx='CONTEXT · what every message re-reads',
        titulo_sessao='THIS SESSION · tokens per turn', titulo_dias='LAST 7 DAYS · this machine',
        janela='5h window', ocupado='used', libera='frees', meta="today's cap ┃",
        ritmo='On pace: the quota should last until the reset.', volta='Resets Sat 09:00 · 2 workdays left',
        legenda_graf='     each column is a turn · past 70%: /compact or a new session',
        qual='Which model to use:', opus='hard task, big codebase, decisions', sonnet='everyday work',
        haiku='short text, translation, formatting', barra='bar:', completa='full', so_dicas='tips only',
        desligada='off', fixo='pinned panel', idioma='language',
        cats=['Messages', 'Tools', 'MCP', 'Skills', 'CLAUDE.md'],
        semana_curta=['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        ferr='tools', ocultar='hide names', bt_legenda='? legend', bt_voltar='← panel',
        titulo_proj='WHERE THE WEEK WENT · by project', outros='others', projeto='project',
        nota_proj='% of tokens since Sat (estimate: not reported per project)',
        titulo_legenda='LEGEND · what everything means',
        legenda=[
            ('┃', 'text', "today's cap: how far the week can go by the end of the day for the quota to last until the reset"),
            ('█', 'success', 'green: on pace · context under 50%'),
            ('█', 'warning', "yellow: close to today's budget · context between 50% and 70%"),
            ('█', 'error', 'red: over budget or the quota will run out · context over 70%'),
            ('today', 'dim', '"today 4% of 15%": how much of the week you used today, against the daily budget'),
            ('5h', 'dim', "the plan's 5-hour window and the time it frees up"),
            ('▁▃▅▇', 'success', 'context chart: one column per turn; the ── line marks 70%'),
            ('✓ ○', 'warning', 'MCP server used this session (✓) or loaded but unused (○), weighing on every message'),
            ('■', 'claude', 'opus'),
            ('■', 'suggestion', 'sonnet'),
            ('■', 'success', 'haiku'),
            ('tokens', 'dim', 'input + output + cache writes; cache reads are left out (they are cheap)'),
            ('%', 'dim', '"by project" is an estimate from tokens: Anthropic does not report the quota per project'),
        ],
        teclas='keys: 1 2 3 bar mode · p pinned panel · l language · m hide names · h legend',
    ),
    'es': dict(
        semana='semana', hoje='hoy', de='de', contexto='contexto', modelo='modelo', sessao='sesión', dica='consejo', rele='relee',
        mil=' mil', dec=',', titulo_cota='TU CUOTA SEMANAL', titulo_ctx='CONTEXTO · lo que cada mensaje relee',
        titulo_sessao='ESTA SESIÓN · tokens por turno', titulo_dias='ÚLTIMOS 7 DÍAS · esta máquina',
        janela='ventana de 5h', ocupado='ocupado', libera='libera', meta='meta hoy ┃',
        ritmo='Al ritmo: la cuota alcanza hasta el reinicio.', volta='Se reinicia sáb 09:00 · 2 días laborables',
        legenda_graf='     cada columna es un turno · pasado el 70%: /compact o sesión nueva',
        qual='Qué modelo usar:', opus='tarea difícil, código grande, decisiones', sonnet='el día a día',
        haiku='texto corto, traducción, formato', barra='barra:', completa='completa', so_dicas='solo consejos',
        desligada='apagada', fixo='panel fijo', idioma='idioma',
        cats=['Conversación', 'Herramientas', 'MCP', 'Skills', 'CLAUDE.md'],
        semana_curta=['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'],
        ferr='herr.', ocultar='ocultar nombres', bt_legenda='? leyenda', bt_voltar='← panel',
        titulo_proj='A DÓNDE FUE LA SEMANA · por proyecto', outros='otros', projeto='proyecto',
        nota_proj='% de los tokens desde sáb (estimación: la cuota no viene por proyecto)',
        titulo_legenda='LEYENDA · qué significa cada cosa', legenda=[], teclas='',
    ),
}

LEGENDAS = {
    'pt': [
        ('Sua cota da semana sempre à vista', 'quanto cabe hoje (┃) para durar até o reset'),
        ('Tarefa simples no Opus? Ele pergunta antes', 'e só essa resposta vai para o Sonnet'),
        ('Dicas na hora certa, uma por vez', 'contexto cheio, cota apertada, MCP sem uso'),
        ('/pace abre o painel', 'cota, para onde foi a semana, contexto e últimos 7 dias'),
        ('Vai postar o print? Oculte os nomes', 'tecla m: projetos e servidores viram A, B, 1, 2'),
        ('Ficou na dúvida? Tem legenda', 'tecla h: o que cada símbolo, cor e número quer dizer'),
        ('Português, English, Español', '/pace language pt | en | es'),
    ],
    'en': [
        ('Your weekly quota, always in sight', "how much fits today (┃) to last until the reset"),
        ('Simple task on Opus? It asks first', 'and only that answer goes to Sonnet'),
        ('Tips at the right time, one at a time', 'full context, tight quota, unused MCP'),
        ('/pace opens the panel', 'quota, where the week went, context and last 7 days'),
        ('Posting a screenshot? Hide the names', 'key m: projects and servers become A, B, 1, 2'),
        ('Not sure what something means? Legend', 'key h: every symbol, color and number explained'),
        ('Português, English, Español', '/pace language pt | en | es'),
    ],
}

# ---------- Grade de caracteres ----------


class Tela:
    def __init__(self):
        self.g = [[(' ', 'text', False)] * COLS for _ in range(LINHAS)]

    def put(self, x, y, s, cor='text', bold=False):
        if not 0 <= y < LINHAS:
            return x
        for ch in s:
            if 0 <= x < COLS:
                self.g[y][x] = (ch, cor, bold)
            x += 1
        return x

    def spans(self, x, y, partes):
        for parte in partes:
            s, cor = parte[0], parte[1]
            bold = len(parte) > 2 and parte[2]
            x = self.put(x, y, s, cor, bold)
        return x

    def caixa(self, x, y, w, h, cor):
        self.put(x, y, '╭' + '─' * (w - 2) + '╮', cor)
        for i in range(1, h - 1):
            self.put(x, y + i, '│', cor)
            self.put(x + w - 1, y + i, '│', cor)
        self.put(x, y + h - 1, '╰' + '─' * (w - 2) + '╯', cor)

    def limpar(self, x, y, w, h):
        for j in range(y, y + h):
            self.put(x, j, ' ' * w)

    def chave(self):
        return hashlib.md5(repr(self.g).encode()).hexdigest()


def barra(pct, w, marca=None):
    cheio = max(0, min(w, round(pct / 100 * w)))
    m = -1 if marca is None else max(0, min(w - 1, round(marca / 100 * w) - 1))
    out = []
    for i in range(w):
        tipo = 'marca' if i == m else 'cheio' if i < cheio else 'vazio'
        ch = '┃' if tipo == 'marca' else '█' if tipo == 'cheio' else '░'
        if out and out[-1][0] == tipo:
            out[-1][1] += ch
        else:
            out.append([tipo, ch])
    return out


def barra_spans(pct, w, cor, marca=None):
    return [(s, cor if t == 'cheio' else 'text' if t == 'marca' else 'subtle', t == 'marca') for t, s in barra(pct, w, marca)]


def pct(v, L):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return s.replace('.', TX[L]['dec']) + '%'


def tok(v, L):
    s = f'{v / 1000:.0f}' if v >= 100000 else f'{v / 1000:.1f}'.rstrip('0').rstrip('.')
    return s.replace('.', TX[L]['dec']) + TX[L]['mil']


def cor_ctx(p):
    return 'success' if p < 50 else 'warning' if p < 70 else 'error'


# ---------- Peças da tela ----------

CONTEUDO = {
    'pt': dict(
        conversa=[
            [('> ', 'dim'), ('organiza as pautas da semana em uma tabela por dia', 'text')],
            [('● ', 'text'), ('Pronto. Montei a tabela com as 9 pautas, uma linha por dia, com gancho e formato.', 'text')],
            [],
        ],
        prompt='traduz esse parágrafo para o inglês: "O canal publica dois vídeos por semana sobre o oceano."',
        resposta='"The channel publishes two videos a week about the ocean."',
        prompt2='agora revisa os 12 roteiros da pasta e aponta onde o gancho está fraco',
        resposta2='Li os 12 roteiros. Os ganchos de 3, 7 e 11 demoram mais de 5 segundos para chegar no ponto…',
        dialogo_titulo=' Modelo ',
        pergunta='Parece uma tarefa simples (tradução). Responder esta mensagem com o Sonnet? Gasta bem menos cota que o opus.',
        opcoes=['Usar Sonnet nesta', 'Manter opus', 'Não perguntar hoje'],
        dica_sonnet='Esta resposta vem do Sonnet. Para trocar de vez: /model sonnet.',
        dica_ctx='Contexto em 72%: cada mensagem relê tudo e gasta mais cota. Mudou de assunto? /clear. Mesmo assunto? /compact.',
        idiomas=[('pt', 'PT (auto)'), ('en', 'EN'), ('es', 'ES')],
    ),
    'en': dict(
        conversa=[
            [('> ', 'dim'), ("put this week's video ideas in a table, one row per day", 'text')],
            [('● ', 'text'), ('Done. The table has all 9 ideas, one row per day, with hook and format.', 'text')],
            [],
        ],
        prompt='translate this paragraph into Spanish: "The channel posts two videos a week about the ocean."',
        resposta='"El canal publica dos videos por semana sobre el océano."',
        prompt2='now review the 12 scripts in the folder and point out where the hook is weak',
        resposta2='I read all 12 scripts. The hooks in 3, 7 and 11 take more than 5 seconds to get to the point…',
        dialogo_titulo=' Model ',
        pergunta='This looks like a simple task (translation). Answer this message with Sonnet? It uses far less quota than opus.',
        opcoes=['Use Sonnet for this', 'Keep opus', "Don't ask today"],
        dica_sonnet='This answer comes from Sonnet. To switch for good: /model sonnet.',
        dica_ctx='Context at 72%: every message re-reads it all and costs more quota. New topic? /clear. Same topic? /compact.',
        idiomas=[('en', 'EN (auto)'), ('es', 'ES'), ('pt', 'PT')],
    ),
}


def banda(t, y, L, semana, ini, orc, cinco, ctx, sessao, dica=None, modelo='opus'):
    T = TX[L]
    usado = semana - ini
    cor_s = 'success' if usado < orc * 0.75 else 'warning' if usado < orc else 'error'
    x = t.spans(0, y, [(T['semana'] + ' ', 'dim')] + barra_spans(semana, 12, cor_s, ini + orc))
    x = t.spans(x, y, [(' ' + pct(semana, L), cor_s), (f" · {T['hoje']} {pct(usado, L)} {T['de']} {pct(orc, L)}", cor_s), (' │ ', 'dim')])
    x = t.spans(x, y, [('5h ', 'dim'), (pct(cinco, L), 'success' if cinco < 60 else 'warning'), (' │ ', 'dim')])
    x = t.spans(x, y, [(T['contexto'] + ' ', 'dim'), (f'{ctx}%', cor_ctx(ctx)), (f" · {T['rele']} {tok(ctx * 2000, L)}/msg", 'dim'), (' │ ', 'dim')])
    x = t.spans(x, y, [(T['modelo'] + ' ', 'dim'), (modelo, 'claude' if modelo == 'opus' else 'suggestion')])
    t.spans(x, y, [(f" │ {T['sessao']} ", 'dim'), (tok(sessao, L) + ' tok', 'text'), (' │ /pace', 'dim')])
    if dica:
        texto, cor = dica
        t.spans(0, y + 1, [(f"{T['dica']} · {texto}", cor)])


def prompt(t, y, texto='', cursor=True):
    t.caixa(0, y, COLS, 3, 'borda')
    x = t.spans(2, y + 1, [('> ', 'dim'), (texto, 'text')])
    if cursor:
        t.put(x, y + 1, '▏', 'text')
    t.put(2, y + 3, '? for shortcuts', 'subtle')


def dialogo(t, y, escolha, C):
    t.caixa(0, y, COLS, 8, 'suggestion')
    t.spans(2, y + 1, [(C['dialogo_titulo'], 'suggestion', True)])
    t.put(2, y + 2, C['pergunta'])
    ops = C['opcoes']
    for i, o in enumerate(ops):
        sel = i == escolha
        t.spans(2, y + 4 + i, [('❯ ' if sel else '  ', 'suggestion'), (f'{i + 1}. {o}', 'suggestion' if sel else 'text', sel)])


ETAPAS = [
    ('#1 09:12 opus', 18.2, 'claude', '6 '),
    ('#2 09:20 opus', 41.5, 'claude', '11 '),
    ('#3 09:31 sonnet', 3.4, 'suggestion', ''),
    ('#4 09:40 opus', 62.0, 'claude', '14 '),
    ('#5 09:52 haiku', 1.9, 'success', ''),
    ('#6 10:05 opus', 27.3, 'claude', '7 '),
]
DIAS = [(3.1, 0.8, 0.1), (4.4, 1.2, 0.2), (2.2, 2.0, 0.3), (5.0, 0.6, 0.1), (1.4, 1.8, 0.4), (0.3, 0.2, 0.0), (0, 0, 0)]
CTX_HIST = [8, 11, 15, 19, 22, 27, 31, 35, 38, 44, 49, 53, 58, 61, 66, 71, 74, 12, 15, 19, 22, 26, 29, 33, 36, 40, 43, 47, 50, 54]


PROJETOS = [('site-loja', 38, '1,9'), ('canal-videos', 27, '1,4'), ('app-agenda', 18, '0,9'), ('~', 9, '0,5')]
OUTROS = (8, '0,4')


def painel(t, L, colunas_graf, cresce_dias, idioma_sel, ocultar=False, legenda=False, aperta=None):
    T = TX[L]
    y0 = 0
    t.limpar(0, y0, COLS, 31)
    t.caixa(0, y0, COLS, 31, 'borda')
    t.spans(2, y0, [(' token-pace ', 'text', True)])

    # controles (a tecla apertada acende por um instante)
    def tecla(k, rot, ligado):
        cor = 'warning' if aperta == k else 'text' if ligado else 'dim'
        return [(k, 'suggestion'), (': ' + rot + '  ', cor, aperta == k or ligado)]

    partes = [(T['barra'] + '  ', 'dim')]
    partes += tecla('1', '● ' + T['completa'], True) + tecla('2', '○ ' + T['so_dicas'], False)
    partes += tecla('3', '○ ' + T['desligada'], False) + [('│ ', 'dim')]
    partes += tecla('p', '□ ' + T['fixo'], False) + [('│ ', 'dim')]
    partes += tecla('l', f"{T['idioma']}: {idioma_sel}", True) + [('│ ', 'dim')]
    partes += tecla('m', ('■ ' if ocultar else '□ ') + T['ocultar'], ocultar) + [('│ ', 'dim')]
    partes += tecla('h', T['bt_voltar'] if legenda else T['bt_legenda'], legenda)
    t.spans(2, y0 + 1, partes)

    if legenda:
        t.caixa(2, y0 + 2, COLS - 4, 18, 'text')
        t.put(4, y0 + 3, T['titulo_legenda'], 'text', True)
        for i, (simb, cor, texto) in enumerate(T['legenda']):
            t.put(4, y0 + 4 + i, simb.ljust(8), cor)
            t.put(12, y0 + 4 + i, texto, 'text')
        t.put(4, y0 + 18, T['teclas'], 'dim')
        return

    cw = (COLS - 4) // 2
    xl, xr = 2, 2 + cw + 1
    dentro = cw - 4
    ROT, W_ = 17, min(30, dentro - 17 - 26)

    def linha(x, y, rot, spans_barra, valor, cor='text'):
        t.put(x, y, rot[:ROT - 1].ljust(ROT), 'dim')
        t.spans(x + ROT, y, spans_barra)
        cabe = dentro - ROT - W_ - 1
        t.put(x + ROT + W_, y, ' ' + (valor if len(valor) <= cabe else valor[: cabe - 1] + '…'), cor)

    # Cota
    y = y0 + 2
    t.caixa(xl, y, cw, 9, 'success')
    t.put(xl + 2, y + 1, T['titulo_cota'], 'success', True)
    linha(xl + 2, y + 2, T['semana'], barra_spans(31, W_, 'success', 43), f"31% · {T['meta']} 43%", 'success')
    linha(xl + 2, y + 3, T['hoje'], barra_spans(4 / 15 * 100, W_, 'success'), f"4% {T['de']} 15%", 'success')
    linha(xl + 2, y + 4, T['janela'], barra_spans(18, W_, 'success'), f"18% · {T['libera']} 14:20", 'success')
    t.put(xl + 2, y + 6, T['ritmo'], 'success')
    t.put(xl + 2, y + 7, T['volta'], 'dim')

    # Para onde foi a semana
    y = y0 + 11
    t.caixa(xl, y, cw, 9, 'merged')
    t.put(xl + 2, y + 1, T['titulo_proj'], 'merged', True)
    linhas_p = [((f"{T['projeto']} {'ABCD'[i]}" if ocultar else n), p, m) for i, (n, p, m) in enumerate(PROJETOS)]
    linhas_p.append((T['outros'], OUTROS[0], OUTROS[1]))
    for i, (n, p, m) in enumerate(linhas_p):
        milhoes = (m.replace(',', '.') + 'M') if L == 'en' else (m + ' mi')
        linha(xl + 2, y + 2 + i, n, barra_spans(p / 38 * 100, W_, 'merged'), f'{p}% · {milhoes}')
    t.put(xl + 2, y + 7, T['nota_proj'][: dentro], 'dim')

    # Sessão
    y = y0 + 20
    t.caixa(xl, y, cw, 10, 'claude')
    t.put(xl + 2, y + 1, T['titulo_sessao'], 'claude', True)
    mx = max(e[1] for e in ETAPAS)
    for i, (rot, v, cor, fe) in enumerate(ETAPAS):
        val = tok(v * 1000, L) + (f" · {fe}{T['ferr']}" if fe else '')
        linha(xl + 2, y + 2 + i, rot, barra_spans(v / mx * 100, W_, cor), val)

    # Contexto
    y = y0 + 2
    t.caixa(xr, y, cw, 17, 'warning')
    t.put(xr + 2, y + 1, T['titulo_ctx'], 'warning', True)
    linha(xr + 2, y + 2, T['ocupado'], barra_spans(54, W_, 'warning'), f"54% · 108{T['mil']} {T['de']} 200{T['mil']}", 'warning')
    ALT = 6
    pts = CTX_HIST[:colunas_graf]
    limiar = ALT - 1 - int(0.7 * ALT)
    for r in range(ALT - 1, -1, -1):
        yy = y + 4 + (ALT - 1 - r)
        rot = '100%' if r == ALT - 1 else '70%' if (ALT - 1 - r) == limiar else '0%' if r == 0 else ''
        t.put(xr + 2, yy, rot.rjust(4) + ' ', 'dim')
        for i, p in enumerate(pts):
            v = p / 100 * ALT
            ch = '▒' if v >= r + 1 else ' ▁▂▃▄▅▆▇█'[max(1, round((v - r) * 8))] if v > r else ''
            if ch:
                t.put(xr + 7 + i, yy, ch, cor_ctx(p))
            elif (ALT - 1 - r) == limiar:
                t.put(xr + 7 + i, yy, '─', 'error')
    lg = T['legenda_graf']
    t.put(xr + 2, y + 10, lg if len(lg) <= dentro else lg[: dentro - 1] + '…', 'dim')
    cats = [(T['cats'][0], 61, 'suggestion'), (T['cats'][1], 22, 'dim'), (T['cats'][2], 14, 'mcp'), (T['cats'][3], 6, 'skills'), (T['cats'][4], 4, 'merged')]
    for i, (n, v, cor) in enumerate(cats):
        linha(xr + 2, y + 11 + i, n, barra_spans(v / 61 * 100, W_, cor), f"{v}{T['mil']} · {round(v / 2)}%")

    # Últimos 7 dias
    y = y0 + 19
    t.caixa(xr, y, cw, 11, 'suggestion')
    t.put(xr + 2, y + 1, T['titulo_dias'], 'suggestion', True)
    mx = max(sum(d) for d in DIAS)
    for i, d in enumerate(DIAS):
        tot = sum(d) * cresce_dias
        t.put(xr + 2, y + 2 + i, f"{T['semana_curta'][i]} {17 + i:02d}/11".ljust(ROT), 'dim')
        w = round(tot / mx * W_)
        x = xr + 2 + ROT
        for v, cor in zip(d, ['claude', 'suggestion', 'success']):
            if v > 0 and w > 0:
                n = max(1, round(v / sum(d) * w))
                x = t.put(x, y + 2 + i, '█' * n, cor)
        rot_tot = (f'{tot:.1f}'.replace('.', T['dec']) + ('M' if L == 'en' else ' mi')) if tot else '—'
        t.put(xr + 2 + ROT + W_, y + 2 + i, ' ' + rot_tot, 'dim')
    t.spans(xr + 2, y + 9, [('tokens*'.ljust(ROT), 'dim'), ('■ opus  ', 'claude'), ('■ sonnet  ', 'suggestion'), ('■ haiku', 'success')])


# ---------- Cenas ----------

def cena(tempo, L):
    """Devolve (tela, índice da legenda ou None, cartão final?) para o instante `tempo`."""
    t = Tela()
    C = CONTEUDO[L]
    Y_BANDA, Y_PROMPT = LINHAS - 6, LINHAS - 4
    troca = [[('> ', 'dim'), (C['prompt'], 'text')], [('● ', 'text'), (C['resposta'], 'text')]]

    def conversa(extra=()):
        for i, l in enumerate(list(C['conversa']) + list(extra)):
            t.spans(0, i, l)

    if tempo < 4:  # 1. a barra
        k = min(1, tempo / 3)
        conversa()
        banda(t, Y_BANDA, L, 28 + 3 * k, 27, 15, 12 + 6 * k, 18, int(120000 + 90000 * k))
        prompt(t, Y_PROMPT)
        return t, 0, False
    if tempo < 9.5:  # 2. a pergunta do modelo
        conversa()
        dt = tempo - 4
        n = int(min(len(C['prompt']), dt / 1.8 * len(C['prompt'])))
        if dt < 2.2:
            banda(t, Y_BANDA, L, 31, 27, 15, 18, 18, 210000)
            prompt(t, Y_PROMPT, C['prompt'][:n])
        elif dt < 4.2:
            dialogo(t, LINHAS - 9, 0, C)
        else:
            conversa(troca)
            banda(t, Y_BANDA, L, 31.3, 27, 15, 18, 19, 214000, dica=(C['dica_sonnet'], 'suggestion'))
            prompt(t, Y_PROMPT)
        return t, 1, False
    if tempo < 13.5:  # 3. dica de contexto
        dt = tempo - 9.5
        conversa(troca + [[], [('> ', 'dim'), (C['prompt2'], 'text')], [('● ', 'text'), (C['resposta2'], 'text')]])
        k = min(1, dt / 1.5)
        dica = (C['dica_ctx'], 'suggestion') if dt > 1.7 else None
        banda(t, Y_BANDA, L, 31.3 + 6 * k, 27, 15, 18 + 9 * k, int(19 + k * 53), 214000 + int(380000 * k), dica=dica)
        prompt(t, Y_PROMPT)
        return t, 2, False
    if tempo < 20:  # 4. o painel
        dt = tempo - 13.5
        if dt < 0.9:
            banda(t, Y_BANDA, L, 37.3, 27, 15, 27, 72, 594000)
            prompt(t, Y_PROMPT, '/pace'[: int(dt / 0.6 * 5) + 1])
            return t, 3, False
        painel(t, L, min(len(CTX_HIST), int((dt - 0.9) / 0.12) + 1), min(1, (dt - 0.9) / 2), C['idiomas'][0][1])
        banda(t, Y_BANDA, L, 37.3, 27, 15, 27, 72, 594000)
        prompt(t, Y_PROMPT)
        return t, 3, False
    rot0 = C['idiomas'][0][1]
    if tempo < 23.5:  # 5. ocultar nomes
        dt = tempo - 20
        painel(t, L, len(CTX_HIST), 1, rot0, ocultar=dt >= 1.0, aperta='m' if 0.6 <= dt < 1.0 else None)
        banda(t, Y_BANDA, L, 37.3, 27, 15, 27, 72, 594000)
        prompt(t, Y_PROMPT)
        return t, 4, False
    if tempo < 28:  # 6. legenda
        dt = tempo - 23.5
        painel(t, L, len(CTX_HIST), 1, rot0, legenda=dt >= 0.6, aperta='h' if dt < 0.6 else None)
        banda(t, Y_BANDA, L, 37.3, 27, 15, 27, 72, 594000)
        prompt(t, Y_PROMPT)
        return t, 5, False
    if tempo < 32:  # 7. idiomas
        dt = tempo - 28
        L2, rot = C['idiomas'][0 if dt < 0.8 else 1 if dt < 2.2 else 2]
        painel(t, L2, len(CTX_HIST), 1, rot)
        banda(t, Y_BANDA, L2, 37.3, 27, 15, 27, 72, 594000)
        prompt(t, Y_PROMPT)
        return t, 6, False
    return t, None, True


DURACAO = 35.5

# ---------- Desenho dos quadros ----------

leg_f = ImageFont.truetype(FONTE_LEGENDA_B, 24)
leg_f2 = ImageFont.truetype(FONTE_LEGENDA, 18)
fim_titulo = ImageFont.truetype(FONTE_LEGENDA_B, 54)
fim_sub = ImageFont.truetype(FONTE_LEGENDA, 24)
fim_cod = ImageFont.truetype(FONTE, 20)


FORMAS = set('█▒░▁▂▃▄▅▆▇┃│─╭╮╰╯')  # ▒ = célula cheia do gráfico, sem fresta


def forma(d, ch, x0, y0, cor):
    """Barras e bordas desenhadas como formas, sem as frestas que a fonte deixa entre linhas."""
    x1, y1 = x0 + CW, y0 + LH
    cx, cy = x0 + CW // 2, y0 + LH // 2
    if ch == '█':
        d.rectangle([x0, y0 + 1, x1 - 1, y1 - 2], fill=cor)
    elif ch == '▒':
        d.rectangle([x0 + 1, y0, x1 - 1, y1 - 1], fill=cor)
    elif ch == '░':
        d.rectangle([x0, y0 + 1, x1 - 1, y1 - 2], fill=(52, 52, 58))
    elif ch in '▁▂▃▄▅▆▇':
        k = '▁▂▃▄▅▆▇'.index(ch) + 1
        d.rectangle([x0 + 1, y1 - 1 - round((LH - 1) * k / 8), x1 - 1, y1 - 1], fill=cor)
    elif ch == '┃':
        d.rectangle([cx - 1, y0, cx + 1, y1 - 1], fill=cor)
    elif ch == '│':
        d.line([cx, y0, cx, y1], fill=cor)
    elif ch == '─':
        d.line([x0, cy, x1, cy], fill=cor)
    elif ch == '╭':
        d.line([cx, cy, x1, cy], fill=cor)
        d.line([cx, cy, cx, y1], fill=cor)
    elif ch == '╮':
        d.line([x0, cy, cx, cy], fill=cor)
        d.line([cx, cy, cx, y1], fill=cor)
    elif ch == '╰':
        d.line([cx, y0, cx, cy], fill=cor)
        d.line([cx, cy, x1, cy], fill=cor)
    elif ch == '╯':
        d.line([cx, y0, cx, cy], fill=cor)
        d.line([x0, cy, cx, cy], fill=cor)


def desenhar_tela(t):
    img = Image.new('RGB', (W, H), COR['fundo'])
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([8, 8, W - 8, H - LEG_H - 4], radius=12, fill=COR['janela'])
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        d.ellipse([24 + i * 20, 18, 36 + i * 20, 30], fill=c)
    d.text((W // 2, 24), 'Claude Code', font=leg_f2, fill=COR['dim'], anchor='mm')
    for y, linha in enumerate(t.g):
        x = 0
        while x < COLS:
            ch, cor, bold = linha[x]
            if ch in FORMAS:
                forma(d, ch, MARGEM + x * CW, TOPO + y * LH, COR.get(cor, COR['text']))
                x += 1
                continue
            j = x
            run = ''
            while j < COLS and linha[j][1:] == (cor, bold) and linha[j][0] not in FORMAS:
                run += linha[j][0]
                j += 1
            if run.strip():
                d.text((MARGEM + x * CW, TOPO + y * LH), run, font=fonte_b if bold else fonte, fill=COR.get(cor, COR['text']))
            x = j
    return img


def legenda(img, idx, L, alpha=1.0):
    if idx is None:
        return img
    a, b = LEGENDAS[L][idx]
    d = ImageDraw.Draw(img)
    y = H - LEG_H + 6
    d.text((W // 2, y + 14), a, font=leg_f, fill=COR['text'], anchor='mm')
    d.text((W // 2, y + 42), b, font=leg_f2, fill=COR['dim'], anchor='mm')
    return img


def cartao_final(L):
    img = Image.new('RGB', (W, H), COR['fundo'])
    d = ImageDraw.Draw(img)
    cy = H // 2
    d.text((W // 2, cy - 110), 'token-pace', font=fim_titulo, fill=COR['text'], anchor='mm')
    sub = 'A cota do Claude Code sem surpresa' if L == 'pt' else 'Your Claude Code quota, no surprises'
    d.text((W // 2, cy - 55), sub, font=fim_sub, fill=COR['dim'], anchor='mm')
    cod = '/plugin install token-pace --marketplace JoseTorquato/token-pace'
    tw = fim_cod.getlength(cod)
    d.rounded_rectangle([W // 2 - tw / 2 - 24, cy - 8, W // 2 + tw / 2 + 24, cy + 44], radius=10, fill=COR['janela'])
    d.text((W // 2, cy + 18), cod, font=fim_cod, fill=COR['success'], anchor='mm')
    d.text((W // 2, cy + 90), 'github.com/JoseTorquato/token-pace', font=fim_sub, fill=COR['suggestion'], anchor='mm')
    d.text((W // 2, cy + 130), 'pt · en · es   ·   MIT', font=leg_f2, fill=COR['dim'], anchor='mm')
    return img


def main():
    saida = sys.argv[1]
    L = sys.argv[2] if len(sys.argv) > 2 else 'pt'
    quadros = os.path.join(saida, f'quadros-{L}')
    os.makedirs(quadros, exist_ok=True)
    cache = {}
    final = cartao_final(L)
    n = int(DURACAO * FPS)
    for i in range(n):
        tempo = i / FPS
        t, idx, fim = cena(tempo, L)
        if fim:
            img = final
        else:
            k = (t.chave(), idx)
            if k not in cache:
                cache[k] = legenda(desenhar_tela(t), idx, L)
            img = cache[k]
        img.save(os.path.join(quadros, f'q{i:04d}.png'))
    print(f'{n} quadros, {len(cache)} distintos')
    entrada = os.path.join(quadros, 'q%04d.png')
    gif = os.path.join(saida, f'demo-{L}.gif')
    mp4 = os.path.join(saida, f'demo-{L}.mp4')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', entrada,
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', mp4], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', entrada, '-vf',
                    'fps=10,scale=1000:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];'
                    '[b][p]paletteuse=dither=none:diff_mode=rectangle', gif], check=True)
    for f in (gif, mp4):
        print(f, round(os.path.getsize(f) / 1024), 'KB')


if __name__ == '__main__':
    main()
