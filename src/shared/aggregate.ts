import type { Drawer, Inventory, Item, Unit } from './types.ts'

export type Location = { drawerId: string; label: string; qty: number }
export type Summary = { name: string; total: number; locations: Location[] }

/** Lowercase, no accents, no whitespace: "Potenciômetro " and "potenciometro" match, as do "ESP 32" and "ESP32". */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '')

/** Sums items with the same name across all drawers, filtered by query (matches name or note). */
export function sumByName(inv: Inventory, query = ''): Summary[] {
  const q = normalize(query)
  const byName = new Map<string, Summary>()
  for (const unit of inv.units) {
    for (const drawer of unit.drawers) {
      for (const item of drawer.items) {
        if (q && !normalize(item.name).includes(q) && !normalize(item.note ?? '').includes(q)) continue
        const key = normalize(item.name)
        let s = byName.get(key)
        if (!s) byName.set(key, (s = { name: item.name.trim(), total: 0, locations: [] }))
        s.total += item.qty
        s.locations.push({ drawerId: drawer.id, label: placeLabel(unit, drawer, item), qty: item.qty })
      }
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

/** "Unit › Drawer", plus " › Box" when the Item is in a Box. */
export function placeLabel(unit: Unit, drawer: Drawer, item: Item): string {
  const box = drawer.boxes.find((b) => b.id === item.boxId)
  return [unit.name, drawer.name, box?.name].filter(Boolean).join(' › ')
}
