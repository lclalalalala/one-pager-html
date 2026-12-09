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
const editedSource = `# 阅读标题

## 核心结论

修改后的**重点**。

## 关键数据

| 指标 | 数值 |
| --- | --- |
| 收入 | 200 |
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
      const editor = document.getElementById('plain-text-editor');
      const status = document.getElementById('plain-text-status');
      const toggle = document.getElementById('plain-text-toggle');
      const sourceEl = document.getElementById('onepager-source');
      const tags = Array.from(rendered.querySelectorAll('*'), el => el.tagName.toLowerCase());
      toggle.click();
      const editorVisible = !editor.hidden;
      const editorInitial = editor.value;
      const sourceBeforeInvalid = sourceEl.textContent;
      editor.value = '# 标题\\n</script>';
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      const invalidRejected = sourceEl.textContent === sourceBeforeInvalid;
      const invalidStatus = status.dataset.state;
      editor.value = ${JSON.stringify(editedSource)};
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      const sourceAfterEdit = sourceEl.textContent.trim();
      const renderedAfterEdit = rendered.textContent;
      toggle.click();
      return JSON.stringify({
        tags,
        editorVisible,
        editorInitial,
        invalidRejected,
        invalidStatus,
        sourceAfterEdit,
        renderedAfterEdit,
        renderedRestored: editor.hidden && !rendered.hidden,
        source: sourceEl.textContent.trim()
      });
    })()`,
    returnByValue: true,
  });
  const state = JSON.parse(result.value);
  for (const tag of ["h1", "h2", "strong", "ul", "li", "table", "th", "td", "a"]) {
    assert.ok(state.tags.includes(tag), `Missing rendered ${tag}`);
  }
  assert.equal(state.editorVisible, true);
  assert.equal(state.editorInitial, source.trim());
  assert.equal(state.invalidRejected, true);
  assert.equal(state.invalidStatus, "error");
  assert.equal(state.sourceAfterEdit, editedSource.trim());
  assert.match(state.renderedAfterEdit, /修改后的/);
  assert.match(state.renderedAfterEdit, /200/);
  assert.equal(state.renderedRestored, true);
  assert.equal(state.source, editedSource.trim());

  const download = await client.Runtime.evaluate({
    expression: `(async () => {
      const button = document.getElementById('plain-text-download');
      let blob = null;
      let filename = '';
      const originalCreate = URL.createObjectURL;
      const originalClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = function (value) { blob = value; return 'blob:test'; };
      HTMLAnchorElement.prototype.click = function () { filename = this.download; };
      button.click();
      URL.createObjectURL = originalCreate;
      HTMLAnchorElement.prototype.click = originalClick;
      const html = await blob.text();
      return JSON.stringify({
        filename,
        includesEdit: html.includes('修改后的'),
        dialogOpen: /<dialog[^>]*id="plain-text-dialog"[^>]*\\sopen[\\s>]/.test(html)
      });
    })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  const downloadState = JSON.parse(download.result.value);
  assert.match(downloadState.filename, /阅读标题\.html$/);
  assert.equal(downloadState.includesEdit, true);
  assert.equal(downloadState.dialogOpen, false);
  console.log("PASS: Markdown rendering, inline editing, validation, re-render, and HTML download");
} finally {
  await client.close();
}
