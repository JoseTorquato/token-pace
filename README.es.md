# token-pace

[🇧🇷 Português](README.md) · [🇺🇸 English](README.en.md) · 🇪🇸 Español

Para quien usa Claude Code en el plan Pro (o Max) y no quiere quedarse sin cuota semanal un jueves cuando el reinicio es recién el sábado.

![token-pace en acción](docs/demo-en.gif)

Funciona en los planes Pro y Max. Si usas Claude Code con una clave de API no hay cuota semanal: la barra muestra solo el contexto, el modelo y la sesión, y lo demás funciona igual.

## Instalar

En la terminal, dentro de Claude Code:

```
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

Responde `y` para agregar la fuente y pulsa Enter para instalarlo solo para ti. La barra aparece en la sesión actual.

Desde el shell, fuera de Claude Code:

```
claude plugin install token-pace --marketplace JoseTorquato/token-pace
```

En la app de escritorio, donde `/plugin` no funciona: haz clic en + junto a la caja de mensajes, luego en **Plugins**, **Add marketplace** con `JoseTorquato/token-pace` y **Add plugin**.

El idioma sigue el de tu sistema. Para elegir uno: `/pace language es` (o `pt`, `en`, `auto`).

**¿Lo instalaste antes como `uso-tokens`?** El mod ahora se llama `token-pace`. Quita el anterior e instala el nuevo:

```
/plugin uninstall uso-tokens
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

Las preferencias (modo de la barra, idioma) empiezan de cero con el nombre nuevo, y el comando pasó de `/uso` a `/pace`, con las opciones en inglés.

## A tu manera

| Comando | Qué hace |
| --- | --- |
| `/pace` | Abre el panel; otra vez, lo cierra |
| `/pace full` | Barra con los números (cuota, contexto, modelo) y los consejos. Es lo predeterminado |
| `/pace tips` | Solo la línea de consejo, cuando hay algo que decir |
| `/pace off` | Sin barra, sin consejos, sin preguntas. `/pace` sigue abriendo el panel |
| `/pace pin` | El panel se abre solo en cada sesión (otra vez, lo suelta) |
| `/pace language es` | Cambia el idioma: `pt`, `en`, `es` o `auto` |
| `/pace compact 60` | El mod ejecuta `/compact` solo cuando el contexto pase del 60% (de 40 a 90). `/pace compact off` lo apaga. Viene apagado |
| `/pace legend` | Abre la leyenda: qué significa cada símbolo, color y número |
| `/pace hide` | Oculta nombres de proyecto, servidor MCP y subagente ("proyecto A", "servidor 1"), útil para capturas. Otra vez, los muestra |

Las mismas opciones están arriba en el panel como botones: teclas `1` completa, `2` solo consejos, `3` apagada, `p` panel fijo, `l` idioma, `m` ocultar nombres, `h` leyenda. Tu elección se guarda para las próximas sesiones.

## Qué aparece

**Barra sobre el prompt:**

```
semana ███████┃░░░░ 62% · hoy 9% de 15% │ 5h 23% │ contexto 41% │ modelo opus │ sesión 380 mil tok │ /pace
consejo · Contexto al 72%: cada mensaje relee todo y gasta más cuota. ¿Tema nuevo? /clear. ¿Mismo tema? /compact.
```

- `┃` es la meta de hoy: hasta dónde puede llegar la semana al final del día para que la cuota dure hasta el reinicio.
- "hoy 9% de 15%" es el presupuesto del día: lo que queda de la cuota dividido entre los días laborables hasta el reinicio.
- Los colores siguen el ritmo. Verde es al ritmo, amarillo es cerca del presupuesto de hoy y rojo es que lo pasaste o que la cuota no va a alcanzar.

**`/pace`** abre el panel, en cinco partes:

1. **Tu cuota semanal**: semana, hoy (contra el presupuesto) y la ventana de 5h, con el día y la hora en que se reinicia.
2. **A dónde fue la semana**: cuánto pesó cada proyecto desde que empezó la ventana de la cuota. Es una estimación por tokens, porque Anthropic no informa la cuota por proyecto.
3. **Contexto**: gráfico turno a turno con una línea en el 70%, qué ocupa la ventana (conversación, herramientas, MCP, memoria) y qué servidores MCP están cargados sin uso.
4. **Esta sesión**: tokens por turno y por subagente, más una guía rápida de qué modelo usar.
5. **Últimos 7 días**: tokens por día y por modelo, leídos de los JSONL en `~/.claude/projects`.

## Consejos en el momento justo

Como máximo uno por turno, primero lo que puede frenar tu trabajo. Cada uno aparece una vez (por día, por ventana o por sesión) en la línea de consejo, hasta tu próximo mensaje. Los de cuota también aparecen como aviso flotante.

1. Cuota semanal al 90% o más
2. Ventana de 5h al 80% o más, con la hora en que se libera
3. "A este paso la cuota semanal se acaba el jueves, antes de reiniciarse"
4. Presupuesto de hoy agotado
5. Contexto al 85% y luego al 70%: `/compact` o `/clear`
6. Vuelta de una pausa más larga que la vigencia de la caché (5 min o 1 h, según lo que grabó la última respuesta): el próximo mensaje relee todo a precio completo, así que si es otro tema, `/clear` antes
7. Servidores MCP cargados y sin uso ocupando contexto
8. Tres tareas pequeñas seguidas en Opus: `/model sonnet`
9. Primera respuesta del día: cuánto cabe hoy

## "¿Seguro de este modelo para esta tarea?"

Cuando tu mensaje parece simple (traducción, resumen, subtítulo, título, formato, pregunta rápida, git) y estás en Opus, el mod pregunta antes de enviar si quieres que responda Sonnet:

- **Usar Sonnet en esta**: solo esta respuesta va a Sonnet. `/model` sigue igual.
- **Subagente Haiku** (o Sonnet, para resúmenes y revisión de texto): Claude pasa la tarea, con el texto completo, a un subagente barato que no relee la conversación. En una conversación larga es la opción más barata y aparece primero.
- **Mantener**: sigue en el modelo actual.
- **No preguntar hoy**: la pregunta no vuelve ese día.

Si eliges mantener el modelo, no vuelve a preguntar por 15 minutos. En una conversación larga (más de 60 mil tokens de contexto) igual pregunta, pero avisa que cambiar ahora relee todo sin caché y suele salir más caro en ese mensaje; mantener pasa a ser la opción por defecto, y la elección sigue siendo tuya. Si la tarea parece pesada y estás en Haiku, un consejo sugiere Sonnet.

## Privacidad

Todo queda en tu máquina y no se envía nada a ningún lado. Fechas y horas usan la zona horaria de tu computadora. De los JSONL el mod lee solo los números de uso. El texto de tu mensaje se revisa con reglas simples en tu máquina, solo para saber si la tarea es simple; no se guarda ni se envía a ningún modelo.

## Configuración

En `/config`:

- `workWeekends`: cuenta sábado y domingo en el presupuesto. Predeterminado: apagado.
- `historyDays`: cuántos días lee el gráfico. Predeterminado: 8.
