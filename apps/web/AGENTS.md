<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Testes mínimos essenciais do RPG2

Siga a diretriz permanente em `../../AGENTS.md` e `.agent/RULES.md`: rode somente testes diretamente relacionados, reutilize evidências válidas do mesmo código e não repita suítes completas/gates de CI sem necessidade técnica. Para mudanças apenas visuais, valide desktop e mobile. Preserve verificações críticas de Auth/segurança e não reporte testes não executados como aprovados. Prefira Luna Low nas próximas implementações; Luna Médio/Sol somente se estritamente necessário.