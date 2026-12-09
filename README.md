# one-pager-html

A [Codex / Agent skill](https://github.com/vercel-labs/skills) for building **single-file, self-contained HTML one-pagers**.

A one-pager communicates fast without losing richness. Every page ships three layers in one `.html` file:

1. **Text source** — a Markdown block embedded in `<head>`, the single source of truth for the message.
2. **Visual body** — a hand-built projection of the text; layout, charts, and styling are yours to decide.
3. **Appendix** — depth collapsed in `<details>`, available on demand without cluttering the page.

The file works offline with zero external requests, so it survives being passed around in chat or email without losing information.

## Install

```sh
npx skills add lclalalalala/one-pager-html --skill one-pager-html
```

Then ask your agent for a one-pager on any topic.

## What the skill provides

- `assets/template.html` — a starter skeleton with responsive layout primitives, neutral design tokens, an editable plain-text dialog with live Markdown preview, and appendix wiring. Every part is replaceable.
- `scripts/validate.py` — checks self-containment, text/visual section coverage, appendix wiring, and file size.

## Editing a generated page

Open the `纯文本` button, then `编辑原文` to change the embedded Markdown directly. Edits write back to the text layer live and re-render the preview. `保存 HTML` writes the file back through the browser's save picker, so choose the original file to overwrite it; browsers without the File System Access API fall back to downloading a copy. Visual sections are a manual projection and do not re-sync automatically.

## Layout

| Dir | Purpose |
| --- | --- |
| `dev/` | Skill under development |
| `release/` | Published skill, installable via `npx skills` |
| `scripts/` | Publish, renderer build, and browser test helpers |
| `test/` | Workflow tests and eval fixtures |
| `preview/` | Local preview artifacts, not tracked |

## Development

```sh
./scripts/publish.sh --all
npm run test:markdown-dialog
uv run --no-project python test/test_skill_workflow.py
```
