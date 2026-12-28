# Project settings

To use this skill in another project, rewrite this file. The repository, people, board and pending drafts are in [track-issues](../../track-issues/references/project.md).

## What to read for each area

Search the headings first and read only the sections that apply.

| Area | Read | Example to follow |
|---|---|---|
| Any | `README.md`: "Modelo de acceso", and the section about the feature | |
| `api/` | `README.md`: "API". `api/README.md`: "Estructura", "Agregar un endpoint" | The nearest file in `api/src/routes/` |
| `app/` | `app/README.md`: "Estructura", "Tema y componentes", "Idiomas (i18n)", and the screen's row in "Pantallas" | The nearest folder in `app/src/features/` |
| A screen or modal | Its mockup in `docs/mockups/HTML`, and the README at the end of `docs/mockups/prop-design-tokens.ts` | |
| Paid features | `README.md`: "Planes y acceso de pago". `app/README.md`: "Acceso de pago" | |
| Ticket agent | `docs/agent/propik-agent-plan.md`: the sections for this milestone. Decisions in `docs/decisions/` | |

If one of these files doesn't exist, say so and continue with the issue and the code.

## Things to settle in the plan

- A screen without a mockup is discussed with the user before building it.
- Visible text needs `es` and `en`, and a new error code needs its translation.
- A document that describes the changed behavior is updated in the same pull request.
- `docs/agent/issues-draft.md` says who owns which files. If the plan touches the other person's files, say so.
