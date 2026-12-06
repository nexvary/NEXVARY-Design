# Architecture

The repository uses a single locked toolchain with application and reusable package directories. P00 and P01 compile the package sources through the showcase. Package publishing and consumer entry point integrity are later milestones.

| Location | Responsibility |
| --- | --- |
| `apps/admin-showcase` | Hash routes, bilingual fixtures, browser preference storage and example views |
| `packages/admin` | Configurable navigation groups and shared shell, independent of frameworks and account models |
| `packages/ui` | Reusable card, metric and status primitives |
| `packages/icons` | Typed generic icons and the licensed redirect art |
| `packages/tokens` | CSS theme contract, Arabic fonts and appearance preferences |
| `tests` | Browser behavior, responsive checks and automated accessibility sampling |

A host supplies routes, product context, authorization decisions and service data. The shell takes navigation data and a callback from the host. The reference uses browser hashes and reads only its synthetic data. CSS custom properties provide product theming. A future integration adapter can handle the product's navigation and service payloads without changing component internals.

See [the dependency inventory](DEPENDENCY-INVENTORY.md) and [architecture decision 0001](DECISIONS/0001-standalone-source-packages.md).
