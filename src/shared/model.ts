// Tree operations on an Inventory. Mutating ones change the draft passed in, as inside `update((inv) => ...)`.
import { normalize } from './aggregate.ts'
import { findUnit, newDrawer, newId, newUnit, nextNumber, type Drawer, type Inventory, type Item, type ItemInput, type Unit } from './types.ts'

/**
 * Brings data.json content up to the current shape. v1 used Portuguese keys
 * (`gaveteiros[].gavetas[]`); v2 uses `units[].drawers[]`. Drawers and items
 * are unchanged. Returns the input itself when already v2, null when unrecognized.
 */
export function migrate(raw: unknown): Inventory | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { version?: unknown; units?: unknown; gaveteiros?: unknown }
  if (r.version === 2 && Array.isArray(r.units)) return raw as Inventory
  if ((r.version === 1 || r.version === undefined) && Array.isArray(r.gaveteiros)) {
    const v1Units = r.gaveteiros as { gavetas?: unknown }[]
    if (!v1Units.every((u) => u && typeof u === 'object' && Array.isArray(u.gavetas))) return null
    return {
      version: 2,
      units: v1Units.map(({ gavetas, ...unit }) => ({ ...(unit as Omit<Unit, 'drawers'>), drawers: gavetas as Drawer[] })),
    }
  }
  return null
}

export const findDrawer = (inv: Inventory, id: string): Drawer | undefined =>
  inv.units.flatMap((u) => u.drawers).find((d) => d.id === id)

export const findDrawerUnit = (inv: Inventory, drawerId: string): Unit | undefined =>
  inv.units.find((u) => u.drawers.some((d) => d.id === drawerId))

export const countItems = (u: Unit): number => u.drawers.reduce((n, d) => n + d.items.length, 0)

/** Same name already in this drawer: add to its quantity instead of duplicating. */
export function addItem(drawer: Drawer, input: ItemInput): void {
  const same = drawer.items.find((i) => normalize(i.name) === normalize(input.name))
  if (same) {
    same.qty += input.qty
    if (input.note) same.note = input.note // typed note replaces; empty keeps the old one
  } else drawer.items.push({ id: newId(), ...input })
}

export function updateItem(drawer: Drawer, id: string, { name, qty, note }: ItemInput): void {
  const i = drawer.items.find((i) => i.id === id)!
  i.name = name
  i.qty = qty
  if (note) i.note = note
  else delete i.note
}

export function changeQty(drawer: Drawer, id: string, delta: number): void {
  const i = drawer.items.find((i) => i.id === id)!
  i.qty = Math.max(0, i.qty + delta)
}

/** Sets the item's stored photo file name; undefined removes it (the file goes in the next save's cleanup). */
export function setItemPhoto(drawer: Drawer, id: string, photo: string | undefined): void {
  const i = drawer.items.find((i) => i.id === id)!
  if (photo) i.photo = photo
  else delete i.photo
}

export function deleteItem(drawer: Drawer, id: string): void {
  drawer.items = drawer.items.filter((i) => i.id !== id)
}

export function removeDrawer(inv: Inventory, unitId: string, drawerId: string): void {
  const u = findUnit(inv, unitId)
  u.drawers = u.drawers.filter((d) => d.id !== drawerId)
}

export function removeLastDrawer(inv: Inventory, unitId: string): void {
  findUnit(inv, unitId).drawers.pop()
}

export function addDrawer(inv: Inventory, unitId: string): void {
  const u = findUnit(inv, unitId)
  u.drawers.push(newDrawer(nextNumber('Gaveta', u.drawers.map((d) => d.name))))
}

export function addUnit(inv: Inventory): void {
  inv.units.push(newUnit(nextNumber('Gaveteiro', inv.units.map((u) => u.name))))
}

export function removeUnit(inv: Inventory, id: string): void {
  inv.units = inv.units.filter((u) => u.id !== id)
}

// ---------- photo files in fotos/ ----------

export type PhotoOwner = 'drawer' | 'item'

// Drawer: <drawerId>-<ms><ext>. Item: item-<itemId>-<ms><ext>, so the two never share a name.
const photoPrefix = (owner: PhotoOwner, id: string): string => (owner === 'item' ? `item-${id}-` : `${id}-`)

export const photoFileName = (owner: PhotoOwner, id: string, ext: string, now = Date.now()): string =>
  `${photoPrefix(owner, id)}${now}${ext}`

/** Exact match on this owner's names only: another drawer's or item's file never matches, even with a longer id sharing the prefix. */
export function isOwnPhotoFile(owner: PhotoOwner, id: string, file: string): boolean {
  const p = photoPrefix(owner, id)
  return file.startsWith(p) && /^\d+(\.\w+)?$/.test(file.slice(p.length))
}

/** Every photo file name the data references: drawer photos plus item photos. Tolerates any input shape (it comes over IPC). */
export function referencedPhotos(units: unknown): Set<string> {
  const keep = new Set<string>()
  const add = (o: unknown) => {
    const p = (o as { photo?: unknown } | null)?.photo
    if (typeof p === 'string') keep.add(p)
  }
  if (!Array.isArray(units)) return keep
  for (const u of units) {
    const drawers = (u as { drawers?: unknown } | null)?.drawers
    if (!Array.isArray(drawers)) continue
    for (const d of drawers) {
      add(d)
      const items = (d as { items?: unknown } | null)?.items
      if (Array.isArray(items)) items.forEach(add)
    }
  }
  return keep
}

/** Display order for a drawer's items. 'az' sorts by name (pt-BR collation); 'added' keeps stored order. Never mutates. */
export type ItemOrder = 'az' | 'added'
export const orderItems = (items: Item[], order: ItemOrder): Item[] =>
  order === 'az' ? [...items].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })) : items
