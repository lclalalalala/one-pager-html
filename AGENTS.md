# one-pager-html

这是一个开发 Codex skill 的项目。skill 本身与其开发工具、素材、测试分离存放。

## 目录结构

- `dev/` — 正在开发中的 skill，每个子目录一个 skill（如 `dev/one-pager-html/`，内含 `SKILL.md`）。
- `release/` — 准备发布的 skill。开发稳定后从 `dev/` 迁移至此，保持可直接分发。
- `test/` — 测试相关：测试用例、测试输入素材、验证脚本与产出。
- `preview/` — 每次更新后产出物的预览，不被 git track（已在 `.gitignore`）；只放可打开查看的成品，不放源文件。
- 项目根目录 — skill 开发场地，只放与 skill 本身无关的工具脚本和素材，不要把开发工具混入 `dev/` 或 `release/` 的 skill 目录内。

## 发布与安装

- 发布：`./scripts/publish.sh <skill-name>` 或 `./scripts/publish.sh --all`，将 `dev/` 中的 skill 校验后同步到 `release/`（rsync --delete，排除 node_modules 等杂物）。
- 校验规则：必须有 `SKILL.md`，frontmatter 的 `name` 与目录名一致、`description` 非空，且未标记 `metadata.internal: true`。
- 安装：仓库根的 `skills.sh.json` 已把 `./release` 声明为 skills CLI 的发现路径，用户可通过 `npx skills add <owner>/one-pager-html --skill <name>` 安装。
- `release/` 内容由脚本生成，不要手工编辑；改动一律在 `dev/` 中做再重新发布。

## 约定

- skill 目录内容应保持自包含：只包含 skill 运行所需的 `SKILL.md`、脚本、模板与参考资料。
- 修改 skill 时优先在 `dev/` 中迭代，验证通过后再同步到 `release/`。
- 测试产出（渲染结果、截图等）放在 `test/` 下，不污染 skill 目录。
- 供人工预览的产出物（如重构后的 one-pager html、截图）放在 `preview/` 下，按 `<skill-name>/<日期>-<描述>/` 命名，例如 `preview/one-pager-html/2026-11-26-v3-uat/`。
- Git 提交遵循 Conventional Commits，一个 commit 只做一件事。

## 环境

- Python 使用 `uv run`（无项目脚本用 `uv run --no-project`），不要直接调用裸 `python`/`python3`。
- 全局环境与技术偏好见 `~/.codex/AGENTS.md`。
