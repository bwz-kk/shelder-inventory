# Glossary

Code uses the English term. The UI (everything the user sees) uses Portuguese.

| Code (English) | UI (Portuguese) | Meaning |
| --- | --- | --- |
| Inventory | — | Everything stored in `data.json`: all units. |
| Unit | Gaveteiro | A cabinet holding a stack of drawers. |
| Drawer | Gaveta | One drawer in a unit; may have a photo; holds items and boxes. |
| Box | Caixa | A named box inside a Drawer. An Item is either loose in its Drawer or in exactly one Box (`Item.boxId`). Deleting a Box makes its Items loose. |
| Item | Item | A named part with a quantity and optional note or link. |
| Project | Projeto | A named build with an optional photo; lists the Items it uses, each by Item id with a quantity used. Linking never changes drawer stock. |

Drawer swap (Trocar conteúdo): two Drawers exchange all their Items and Boxes; each keeps its own name and photo.

Kept in Portuguese on purpose: UI text, default names ("Gaveteiro N", "Gaveta N", "Caixa N", "Projeto N"),
the data folder `gavetas-dados/` with `fotos/`, and CSS class names.

`data.json` v1 used `gaveteiros[].gavetas[]`; v2 uses `units[].drawers[]`; v3 adds `projects[]`; v4 adds `boxes[]` to every drawer and optional `boxId` to items.
`migrate()` in `src/shared/model.ts` converts on load, keeping the original as `data.v1-backup.json`, `data.v2-backup.json` or `data.v3-backup.json`.
