// Tree operations on an Inventory. Mutating ones change the draft passed in, as inside `update((inv) => ...)`.
import { normalize } from './aggregate.ts'
import { findUnit, newDrawer, newId, newUnit, nextNumber, type Drawer, type Inventory, type Item, type ItemInput, type Project, type Unit } from './types.ts'

/** Schema version this build reads and writes. */
export const SCHEMA_VERSION = 4

/** True when data.json comes from a newer app: never treat it as corrupt, never seed over it. */
export const isNewerVersion = (raw: unknown): boolean => {
  const v = (raw as { version?: unknown } | null)?.version
  return typeof v === 'number' && v > SCHEMA_VERSION
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object'

/** Every unit has a drawers array, every drawer is an object with an items array (and a boxes array from v4 on). */
const validUnits = (units: unknown[], withBoxes: boolean): boolean =>
  units.every(
    (u) =>
      isObj(u) &&
      Array.isArray(u.drawers) &&
      u.drawers.every((d) => isObj(d) && Array.isArray(d.items) && (!withBoxes || Array.isArray(d.boxes))),
  )

/**
 * Brings data.json content up to the current shape. v1 used Portuguese keys
 * (`gaveteiros[].gavetas[]`); v2 uses `units[].drawers[]`; v3 adds `projects[]`; v4 adds `boxes[]` to every drawer.
 * Items are unchanged (none starts in a Box). Returns the input itself when already v4, null when unrecognized.
 */
export function migrate(raw: unknown): Inventory | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { version?: unknown; units?: unknown; gaveteiros?: unknown; projects?: unknown }
  if (r.version === 4 && Array.isArray(r.units) && Array.isArray(r.projects)) return validUnits(r.units, true) ? (raw as Inventory) : null
  type V3Unit = Omit<Unit, 'drawers'> & { drawers: Omit<Drawer, 'boxes'>[] }
  let units: V3Unit[]
  let projects: Project[] = []
  if (r.version === 3 && Array.isArray(r.units) && Array.isArray(r.projects)) {
    units = r.units
    projects = r.projects
  } else if (r.version === 2 && Array.isArray(r.units)) units = r.units
  else if ((r.version === 1 || r.version === undefined) && Array.isArray(r.gaveteiros)) {
    const v1Units = r.gaveteiros as { gavetas?: unknown }[]
    if (!v1Units.every((u) => u && typeof u === 'object' && Array.isArray(u.gavetas))) return null
    units = v1Units.map(({ gavetas, ...unit }) => ({ ...(unit as Omit<Unit, 'drawers'>), drawers: gavetas as V3Unit['drawers'] }))
  } else return null
  if (!validUnits(units, false)) return null
  return { version: 4, units: units.map((u) => ({ ...u, drawers: u.drawers.map((d) => ({ ...d, boxes: [] })) })), projects }
}

export const findDrawer = (inv: Inventory, id: string): Drawer | undefined =>
  inv.units.flatMap((u) => u.drawers).find((d) => d.id === id)

export const findDrawerUnit = (inv: Inventory, drawerId: string): Unit | undefined =>
  inv.units.find((u) => u.drawers.some((d) => d.id === drawerId))

export const countItems = (u: Unit): number => u.drawers.reduce((n, d) => n + d.items.length, 0)

/** Same name already in the same place (same Box, or both loose): add to its quantity instead of duplicating. */
export function addItem(drawer: Drawer, input: ItemInput): void {
  const same = drawer.items.find((i) => i.boxId === input.boxId && normalize(i.name) === normalize(input.name))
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

// ---------- boxes ----------

export function addBox(drawer: Drawer): void {
  drawer.boxes.push({ id: newId(), name: `Caixa ${nextNumber('Caixa', drawer.boxes.map((b) => b.name))}` })
}

/** Deleting a Box never deletes Items: the ones inside become loose in the Drawer. */
export function removeBox(drawer: Drawer, boxId: string): void {
  drawer.boxes = drawer.boxes.filter((b) => b.id !== boxId)
  for (const i of drawer.items) if (i.boxId === boxId) delete i.boxId
}

/** Puts the Item into a Box of its Drawer; undefined makes it loose. */
export function moveItem(drawer: Drawer, itemId: string, boxId: string | undefined): void {
  const i = drawer.items.find((i) => i.id === itemId)!
  if (boxId) i.boxId = boxId
  else delete i.boxId
}

/** True swap: the two Drawers exchange Items and Boxes. Each keeps its own id, name and photo. */
export function swapDrawers(inv: Inventory, aId: string, bId: string): void {
  const a = findDrawer(inv, aId)!
  const b = findDrawer(inv, bId)!
  ;[a.items, b.items, a.boxes, b.boxes] = [b.items, a.items, b.boxes, a.boxes]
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

// ---------- projects ----------

/** Where an Item lives (loose or in a Box: Items stay in `drawer.items` either way). Item ids are unique across the whole inventory. Undefined once the Item is deleted. */
export function findItem(inv: Inventory, itemId: string): { unit: Unit; drawer: Drawer; item: Item } | undefined {
  for (const unit of inv.units)
    for (const drawer of unit.drawers) {
      const item = drawer.items.find((i) => i.id === itemId)
      if (item) return { unit, drawer, item }
    }
}

export const findProject = (inv: Inventory, id: string): Project | undefined => inv.projects.find((p) => p.id === id)

export function addProject(inv: Inventory): void {
  inv.projects.push({ id: newId(), name: `Projeto ${nextNumber('Projeto', inv.projects.map((p) => p.name))}`, items: [] })
}

export function removeProject(inv: Inventory, id: string): void {
  inv.projects = inv.projects.filter((p) => p.id !== id)
}

/** Item already linked: add to its quantity instead of duplicating. */
export function linkItem(project: Project, itemId: string, qty: number): void {
  const same = project.items.find((l) => l.itemId === itemId)
  if (same) same.qty += qty
  else project.items.push({ itemId, qty })
}

export function changeLinkQty(project: Project, itemId: string, delta: number): void {
  const l = project.items.find((l) => l.itemId === itemId)!
  l.qty = Math.max(0, l.qty + delta)
}

export function unlinkItem(project: Project, itemId: string): void {
  project.items = project.items.filter((l) => l.itemId !== itemId)
}

// ---------- photo files in fotos/ ----------

export type PhotoOwner = 'drawer' | 'item' | 'project'

// Drawer: <drawerId>-<ms><ext>. Item: item-<itemId>-<ms><ext>. Project: project-<projectId>-<ms><ext>. They never share a name.
const photoPrefix = (owner: PhotoOwner, id: string): string => (owner === 'drawer' ? `${id}-` : `${owner}-${id}-`)

export const photoFileName = (owner: PhotoOwner, id: string, ext: string, now = Date.now()): string =>
  `${photoPrefix(owner, id)}${now}${ext}`

/** Exact match on this owner's names only: another drawer's or item's file never matches, even with a longer id sharing the prefix. */
export function isOwnPhotoFile(owner: PhotoOwner, id: string, file: string): boolean {
  const p = photoPrefix(owner, id)
  return file.startsWith(p) && /^\d+(\.\w+)?$/.test(file.slice(p.length))
}

/** Every photo file name the data references: drawer, item and project photos. Tolerates any input shape (it comes over IPC). */
export function referencedPhotos(units: unknown, projects: unknown = []): Set<string> {
  const keep = new Set<string>()
  const add = (o: unknown) => {
    const p = (o as { photo?: unknown } | null)?.photo
    if (typeof p === 'string') keep.add(p)
  }
  if (Array.isArray(projects)) projects.forEach(add)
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
