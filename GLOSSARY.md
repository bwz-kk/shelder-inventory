# Glossary

Code uses the English term. The UI (everything the user sees) uses Portuguese.

| Code (English) | UI (Portuguese) | Meaning |
| --- | --- | --- |
| Inventory | — | Everything stored in `data.json`: all units. |
| Unit | Gaveteiro | A cabinet holding a stack of drawers. |
| Drawer | Gaveta | One drawer in a unit; may have a photo; holds items. |
| Item | Item | A named part with a quantity and optional note or link. |

Kept in Portuguese on purpose: UI text, default names ("Gaveteiro N", "Gaveta N"),
the data folder `gavetas-dados/` with `fotos/`, and CSS class names.

`data.json` v1 used `gaveteiros[].gavetas[]`; v2 uses `units[].drawers[]`.
`migrate()` in `src/shared/model.ts` converts on load, keeping `data.v1-backup.json`.
