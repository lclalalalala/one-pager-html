import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const templateUrl = new URL("../dev/one-pager-html/assets/template.html", import.meta.url);
const template = await readFile(templateUrl, "utf8");
const startMarker = "/* MARKDOWN_RENDERER_START */";
const endMarker = "/* MARKDOWN_RENDERER_END */";
const start = template.indexOf(startMarker);
const end = template.indexOf(endMarker);
if (start < 0 || end < 0 || end < start) {
  throw new Error("Template is missing the markdown renderer build markers");
}
const sourceDocument = template
  .slice(0, start)
  .concat(template.slice(template.indexOf("\n", end) + 1));
const sourceMatch = sourceDocument.match(
  /<script type="text\/markdown" id="onepager-source">([\s\S]*?)<\/script>/
);
if (!sourceMatch) throw new Error("Template is missing the Markdown source block");
if (/^(?: {4}|\t)\S/m.test(sourceMatch[1])) {
  throw new Error("The renderer build does not support indented code blocks in the source block");
}
const result = await build({
  stdin: {
    contents: `
      import { marked } from "marked";
      import DOMPurify from "dompurify";
      window.OnePagerMarkdown = {
        render(markdown) {
          return DOMPurify.sanitize(marked.parse(markdown), {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ["style", "img"]
          });
        }
      };
    `,
    resolveDir: fileURLToPath(new URL("..", import.meta.url)),
    sourcefile: "markdown-renderer.js",
  },
  bundle: true,
  format: "iife",
  target: "es2018",
  minify: true,
  write: false,
});
const renderer = `;(0,eval)(${JSON.stringify(result.outputFiles[0].text)});`
  .replaceAll("</script", "<\\/script");
const before = template.slice(0, template.indexOf("\n", start) + 1);
const after = template.slice(template.lastIndexOf("\n", end));
await writeFile(templateUrl, before + renderer.trim() + "\n" + after);
