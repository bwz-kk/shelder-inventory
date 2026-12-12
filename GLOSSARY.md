# Glossary

Code uses the English term. The UI (everything the user sees) uses Portuguese.

| Code (English) | UI (Portuguese) | Meaning |
| --- | --- | --- |
| Inventory | — | Everything stored in `data.json`: all units. |
| Unit | Gaveteiro | A cabinet holding a stack of drawers. |
| Drawer | Gaveta | One drawer in a unit; may have a photo; holds items. |
| Item | Item | A named part with a quantity and optional note or link. |
| Project | Projeto | A named build with an optional photo; lists the Items it uses, each by Item id with a quantity used. Linking never changes drawer stock. |

Kept in Portuguese on purpose: UI text, default names ("Gaveteiro N", "Gaveta N", "Projeto N"),
the data folder `gavetas-dados/` with `fotos/`, and CSS class names.

`data.json` v1 used `gaveteiros[].gavetas[]`; v2 uses `units[].drawers[]`; v3 adds `projects[]`.
`migrate()` in `src/shared/model.ts` converts on load, keeping the original as `data.v1-backup.json` or `data.v2-backup.json`.
