# token-pace

[🇧🇷 Português](README.md) · 🇺🇸 English · [🇪🇸 Español](README.es.md)

For people on Claude Code's Pro (or Max) plan who don't want their weekly quota to run out on Thursday when it only resets on Saturday.

![token-pace in action](docs/demo-en.gif)

Works on the Pro and Max plans. If you use Claude Code with an API key there is no weekly quota: the bar shows only context, model and session, and everything else works the same.

## Install

In the terminal, inside Claude Code:

```
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

Answer `y` to add the source and press Enter to install it for yourself. The bar shows up in the current session.

From the shell, outside Claude Code:

```
claude plugin install token-pace --marketplace JoseTorquato/token-pace
```

In the desktop app, where `/plugin` doesn't run: click + next to the message box, then **Plugins**, **Add marketplace** with `JoseTorquato/token-pace`, then **Add plugin**.

The language follows your system's. To pick one: `/pace language en` (or `pt`, `es`, `auto`).

**Installed it earlier as `uso-tokens`?** The mod is now called `token-pace`. Remove the old one and install the new one:

```
/plugin uninstall uso-tokens
/plugin install token-pace --marketplace JoseTorquato/token-pace
```

Preferences (bar mode, language) start fresh under the new name, and the command changed from `/uso` to `/pace`.

## Your way

| Command | What it does |
| --- | --- |
| `/pace` | Opens the panel; again, closes it |
| `/pace full` | Bar with the numbers (quota, context, model) plus tips. The default |
| `/pace tips` | Only the tip line, when there is something to say |
| `/pace off` | No bar, no tips, no questions. `/pace` still opens the panel |
| `/pace pin` | The panel opens by itself every session (again, unpins) |
| `/pace language en` | Changes the language: `pt`, `en`, `es` or `auto` |
| `/pace compact 60` | The mod runs `/compact` by itself when context passes 60% (40 to 90). `/pace compact off` turns it off. Off by default |
| `/pace legend` | Opens the legend: what every symbol, color and number means |
| `/pace hide` | Hides project, MCP server and subagent names ("project A", "server 1"), handy for screenshots. Again, shows them |

The same options sit at the top of the panel as buttons: keys `1` full, `2` tips only, `3` off, `p` pinned panel, `l` language, `m` hide names, `h` legend. Your choice is kept for the next sessions.

## What you see

**Bar above the prompt:**

```
week ███████┃░░░░ 62% · today 9% of 15% │ 5h 23% │ context 41% │ model opus │ session 380k tok │ /pace
tip · Context at 72%: every message re-reads it all and costs more quota. New topic? /clear. Same topic? /compact.
```

- `┃` is today's cap: how far the week can go by the end of the day for the quota to last until the reset.
- "today 9% of 15%" is the daily budget: what's left of the quota divided by the workdays until the reset.
- Colors follow the pace. Green means on pace, yellow means close to today's budget, and red means over it or the quota will run out.

**`/pace`** opens the panel, in five parts:

1. **Your weekly quota**: week, today (against the budget) and the 5-hour window, with the day and time the quota resets.
2. **Where the week went**: how much each project weighed since the quota window started. It's an estimate from tokens, since Anthropic doesn't report the quota per project.
3. **Context**: turn-by-turn chart with a line at 70%, what fills the window (messages, tools, MCP, memory) and which MCP servers are loaded but unused.
4. **This session**: tokens per turn and per subagent, plus a quick guide on which model to use.
5. **Last 7 days**: tokens per day and per model, read from the JSONL files in `~/.claude/projects`.

## Tips at the right time

At most one per turn, with whatever can block your work first. Each one shows up once (per day, per window or per session) on the tip line, until your next message. The quota ones also show as a pop-up.

1. Weekly quota at 90% or more
2. 5-hour window at 80% or more, with the time it frees up
3. "At this pace the weekly quota runs out on Thursday, before it resets"
4. Today's budget used up
5. Context at 85%, then at 70%: `/compact` or `/clear`
6. Back from a break longer than the cache lifetime (5 min or 1 h, from what the last response wrote): the next message re-reads everything at full price, so if it's a new topic, `/clear` first
7. Loaded MCP servers with no use taking up context
8. Three small tasks in a row on Opus: `/model sonnet`
9. First response of the day: how much fits today

## "Are you sure about this model for this task?"

When your message looks simple (translation, summary, caption, title, formatting, quick question, git) and you're on Opus, the mod asks before sending whether you want Sonnet to answer:

- **Use Sonnet for this**: only this answer goes to Sonnet. `/model` stays the same.
- **Haiku subagent** (or Sonnet, for summaries and proofreading): Claude hands the task, with the full text, to a cheap subagent that doesn't re-read the conversation. In a long conversation it's the cheapest option and comes first.
- **Keep**: stays on the current model.
- **Don't ask today**: the question won't come back that day.

If you keep the model, it won't ask again for 15 minutes. In a long conversation (over 60k tokens of context) it still asks, but warns that switching now re-reads everything without cache and usually costs more for that message; keeping becomes the default, and the choice stays yours. If the task looks heavy and you're on Haiku, a tip suggests Sonnet.

## Privacy

Everything stays on your machine and nothing is sent anywhere. Dates and times use your computer's time zone. From the JSONL files the mod reads only usage numbers. The text of your message is checked by simple rules on your machine, only to tell whether the task is simple; it is not stored or sent to any model.

## Settings

In `/config`:

- `workWeekends`: counts Saturday and Sunday in the budget. Default: off.
- `historyDays`: how many days the chart reads. Default: 8.
