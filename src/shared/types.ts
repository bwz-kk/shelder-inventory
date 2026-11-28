export type Item = { id: string; name: string; qty: number; note?: string }
export type ItemInput = Omit<Item, 'id'>
export type Gaveta = { id: string; name: string; photo?: string; items: Item[] }
export type Gaveteiro = { id: string; name: string; gavetas: Gaveta[] }
export type Data = { version: 1; gaveteiros: Gaveteiro[] }

export const newId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const newGaveta = (n: number): Gaveta => ({ id: newId(), name: `Gaveta ${n}`, items: [] })

// Next free number for "<prefix> N" names: highest existing N + 1, ignoring renamed entries.
export const nextNumber = (prefix: string, names: string[]): number =>
  Math.max(0, ...names.map((n) => Number(n.match(new RegExp(`^${prefix} (\\d+)$`))?.[1] ?? 0))) + 1

export const newGaveteiro = (n: number, drawers = 4): Gaveteiro => ({
  id: newId(),
  name: `Gaveteiro ${n}`,
  gavetas: Array.from({ length: drawers }, (_, i) => newGaveta(i + 1)),
})

export const seed = (): Data => ({ version: 1, gaveteiros: [newGaveteiro(1), newGaveteiro(2)] })

export const findGaveteiro = (d: Data, id: string): Gaveteiro => d.gaveteiros.find((u) => u.id === id)!

export const removeConfirmText = (name: string, itemCount: number): string =>
  itemCount ? `"${name}" tem ${itemCount} itens. Remover mesmo assim?` : `Remover "${name}"?`

/** Only http(s) URLs: rendered as links in notes, and the only ones main opens externally. */
export const isHttpLink = (s: string): boolean => /^https?:\/\/\S+$/.test(s)
