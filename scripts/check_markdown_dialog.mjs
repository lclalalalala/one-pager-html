import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import CDP from "chrome-remote-interface";

const templateUrl = new URL("../dev/one-pager-html/assets/template.html", import.meta.url);
const template = await readFile(templateUrl, "utf8");
const source = `# 阅读标题

## 核心结论

**重点**与[链接](https://example.com)。

- 第一项
- 第二项

## 关键数据

| 指标 | 数值 |
| --- | --- |
| 收入 | 100 |
`;
const start = template.indexOf('<script type="text/markdown" id="onepager-source">');
const contentStart = template.indexOf("\n", start) + 1;
const contentEnd = template.indexOf("</script>", contentStart);
const directory = await mkdtemp(join(tmpdir(), "one-pager-test-"));
const page = join(directory, "index.html");
await writeFile(page, template.slice(0, contentStart) + source + template.slice(contentEnd));

const client = await CDP({ port: 9222 });
try {
  await client.Page.enable();
  await client.Page.navigate({ url: pathToFileURL(page).href });
  await new Promise((resolve) => client.Page.loadEventFired(resolve));
  const { result } = await client.Runtime.evaluate({
    expression: `(() => {
      const dialog = document.getElementById('plain-text-dialog');
      const rendered = document.getElementById('markdown-rendered');
      const pre = document.getElementById('plain-text-pre');
      const toggle = document.getElementById('plain-text-toggle');
      const tags = Array.from(rendered.querySelectorAll('*'), el => el.tagName.toLowerCase());
      toggle.click();
      const rawVisible = !pre.hidden;
      toggle.click();
      return JSON.stringify({
        tags,
        rawVisible,
        raw: pre.textContent,
        renderedRestored: pre.hidden && !rendered.hidden,
        source: document.getElementById('onepager-source').textContent.trim()
      });
    })()`,
    returnByValue: true,
  });
  const state = JSON.parse(result.value);
  for (const tag of ["h1", "h2", "strong", "ul", "li", "table", "th", "td", "a"]) {
    assert.ok(state.tags.includes(tag), `Missing rendered ${tag}`);
  }
  assert.equal(state.rawVisible, true);
  assert.equal(state.raw, source.trim());
  assert.equal(state.renderedRestored, true);
  assert.equal(state.source, source.trim());
  console.log("PASS: Markdown rendering, source toggle, and source preservation");
} finally {
  await client.close();
}
