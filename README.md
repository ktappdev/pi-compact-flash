# pi-compact-flash ⚡

Delegate Pi's conversation compaction to a cheaper, faster model.

## Why

Pi compacts old messages when your context window fills up. By default, it uses your *conversation model* — the same model you're chatting with. That burns tokens from your main model and ties it up summarising old chat instead of doing real work.

pi-compact-flash intercepts compaction and hands it to a model you choose — `deepseek-v4-flash` by default. Your main model never sees the summarisation work. Compacts finish faster, cost less, and your conversation keeps flowing.

## What you get

- **Faster compacts** — flash models are quicker at summarisation
- **Token savings** — your pro model isn't wasting context on housekeeping
- **Seamless** — works for manual `/compact` and auto-compaction on overflow
- **Safe fallback** — if the compaction model is down, Pi falls back to default

## Install

```bash
pi install git:github.com/ktappdev/pi-compact-flash
```

Try without installing:

```bash
pi -e git:github.com/ktappdev/pi-compact-flash
```

## Configure

Edit `extensions/compact-flash.ts` — two lines at the top:

```typescript
const PROVIDER = "deepseek";
const MODEL = "deepseek-v4-flash";
```

Change to any provider and model you have configured. It pulls API keys from your Pi auth automatically — no extra setup.

## How it works

```
You chat with pro model → context window fills up
                              ↓
                     Pi fires session_before_compact
                              ↓
                  pi-compact-flash intercepts
                              ↓
               sends summary prompt to flash model
                              ↓
                  returns structured summary to Pi
                              ↓
               conversation continues, main model
                  never touched the compaction
```

## Fallback

Three failure modes, all safe:

| If this happens | Pi does this |
|----------------|-------------|
| Compaction model unavailable | Falls back to default compaction with conversation model |
| API call fails | Falls back to default compaction |
| Summary returns empty | Falls back to default compaction |

Zero risk. The extension either delivers a summary, or gets out of the way.

## Requirements

- Pi 0.80+
- A configured model to use for compaction (default: `deepseek-v4-flash`)

## License

MIT
