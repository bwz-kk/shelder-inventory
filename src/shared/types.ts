/** `boxId` set: the Item is inside that Box of its Drawer; unset: loose in the Drawer. */
export type Item = { id: string; name: string; qty: number; note?: string; photo?: string; boxId?: string }
export type ItemInput = Omit<Item, 'id'>
export type Box = { id: string; name: string }
export type Drawer = { id: string; name: string; photo?: string; items: Item[]; boxes: Box[] }
export type Unit = { id: string; name: string; drawers: Drawer[] }
/** A Project's use of one inventory Item: a reference by Item id plus the quantity used. Drawer stock is not changed. */
export type ProjectItem = { itemId: string; qty: number }
export type Project = { id: string; name: string; photo?: string; items: ProjectItem[] }
export type Inventory = { version: 4; units: Unit[]; projects: Project[] }

export const newId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

// Default names stay Portuguese: they are user-visible UI text.
export const newDrawer = (n: number): Drawer => ({ id: newId(), name: `Gaveta ${n}`, items: [], boxes: [] })

// Next free number for "<prefix> N" names: highest existing N + 1, ignoring renamed entries.
export const nextNumber = (prefix: string, names: string[]): number =>
  Math.max(0, ...names.map((n) => Number(n.match(new RegExp(`^${prefix} (\\d+)$`))?.[1] ?? 0))) + 1

export const newUnit = (n: number): Unit => ({
  id: newId(),
  name: `Gaveteiro ${n}`,
  drawers: Array.from({ length: 4 }, (_, i) => newDrawer(i + 1)),
})

export const seed = (): Inventory => ({ version: 4, units: [newUnit(1), newUnit(2)], projects: [] })

export const findUnit = (inv: Inventory, id: string): Unit => inv.units.find((u) => u.id === id)!

export const removeConfirmText = (name: string, itemCount: number): string =>
  itemCount ? `"${name}" tem ${itemCount} itens. Remover mesmo assim?` : `Remover "${name}"?`

/** Only http(s) URLs: rendered as links in notes, and the only ones main opens externally. */
export const isHttpLink = (s: string): boolean => /^https?:\/\/\S+$/.test(s)
