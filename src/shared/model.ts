// Tree operations on Data. Mutating ones change the draft passed in, as inside `update((d) => ...)`.
import { normalize } from './aggregate.ts'
import { findGaveteiro, newGaveta, newGaveteiro, newId, nextNumber, type Data, type Gaveta, type Gaveteiro, type ItemInput } from './types.ts'

export const findDrawer = (d: Data, id: string): Gaveta | undefined =>
  d.gaveteiros.flatMap((u) => u.gavetas).find((g) => g.id === id)

export const findDrawerUnit = (d: Data, gavetaId: string): Gaveteiro | undefined =>
  d.gaveteiros.find((u) => u.gavetas.some((g) => g.id === gavetaId))

export const countItems = (u: Gaveteiro): number => u.gavetas.reduce((n, g) => n + g.items.length, 0)

/** Same name already in this drawer: add to its quantity instead of duplicating. */
export function addItem(g: Gaveta, input: ItemInput): void {
  const same = g.items.find((i) => normalize(i.name) === normalize(input.name))
  if (same) {
    same.qty += input.qty
    if (input.note) same.note = input.note // typed note replaces; empty keeps the old one
  } else g.items.push({ id: newId(), ...input })
}

export function updateItem(g: Gaveta, id: string, { name, qty, note }: ItemInput): void {
  const i = g.items.find((i) => i.id === id)!
  i.name = name
  i.qty = qty
  if (note) i.note = note
  else delete i.note
}

export function changeQty(g: Gaveta, id: string, delta: number): void {
  const i = g.items.find((i) => i.id === id)!
  i.qty = Math.max(0, i.qty + delta)
}

export function deleteItem(g: Gaveta, id: string): void {
  g.items = g.items.filter((i) => i.id !== id)
}

export function removeDrawer(d: Data, unitId: string, gavetaId: string): void {
  const u = findGaveteiro(d, unitId)
  u.gavetas = u.gavetas.filter((g) => g.id !== gavetaId)
}

export function removeLastDrawer(d: Data, unitId: string): void {
  findGaveteiro(d, unitId).gavetas.pop()
}

export function addDrawer(d: Data, unitId: string): void {
  const u = findGaveteiro(d, unitId)
  u.gavetas.push(newGaveta(nextNumber('Gaveta', u.gavetas.map((g) => g.name))))
}

export function addUnit(d: Data): void {
  d.gaveteiros.push(newGaveteiro(nextNumber('Gaveteiro', d.gaveteiros.map((g) => g.name))))
}

export function removeUnit(d: Data, id: string): void {
  d.gaveteiros = d.gaveteiros.filter((u) => u.id !== id)
}
