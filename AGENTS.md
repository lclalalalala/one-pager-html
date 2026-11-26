# one-pager-html

这是一个开发 Codex skill 的项目。skill 本身与其开发工具、素材、测试分离存放。

## 目录结构

- `dev/` — 正在开发中的 skill，每个子目录一个 skill（如 `dev/one-pager-html/`，内含 `SKILL.md`）。
- `release/` — 准备发布的 skill。开发稳定后从 `dev/` 迁移至此，保持可直接分发。
- `test/` — 测试相关：测试用例、测试输入素材、验证脚本与产出。
- 项目根目录 — skill 开发场地，只放与 skill 本身无关的工具脚本和素材，不要把开发工具混入 `dev/` 或 `release/` 的 skill 目录内。

## 约定

- skill 目录内容应保持自包含：只包含 skill 运行所需的 `SKILL.md`、脚本、模板与参考资料。
- 修改 skill 时优先在 `dev/` 中迭代，验证通过后再同步到 `release/`。
- 测试产出（渲染结果、截图等）放在 `test/` 下，不污染 skill 目录。
- Git 提交遵循 Conventional Commits，一个 commit 只做一件事。

## 环境

- Python 使用 `uv run`（无项目脚本用 `uv run --no-project`），不要直接调用裸 `python`/`python3`。
- 全局环境与技术偏好见 `~/.codex/AGENTS.md`。
