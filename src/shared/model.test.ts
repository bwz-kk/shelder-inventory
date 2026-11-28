import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDrawer, addItem, changeQty, countItems, findDrawer, findDrawerUnit, migrate, removeLastDrawer, removeUnit, updateItem } from './model.ts'
import type { Drawer, Inventory } from './types.ts'

const drawer = (): Drawer => ({ id: 'g1', name: 'Gaveta 1', items: [{ id: 'i1', name: 'Potenciômetro', qty: 2, note: 'old' }] })

const inventory = (): Inventory => ({
  version: 2,
  units: [
    { id: 'u1', name: 'Gaveteiro 1', drawers: [drawer(), { id: 'g2', name: 'Gaveta 2', items: [] }] },
    { id: 'u2', name: 'Gaveteiro 2', drawers: [] },
  ],
})

test('addItem merges same normalized name and adds qty', () => {
  const d = drawer()
  addItem(d, { name: ' potenciometro ', qty: 3 })
  assert.equal(d.items.length, 1)
  assert.equal(d.items[0].qty, 5)
})

test('addItem: typed note replaces, empty note keeps the old one', () => {
  const d = drawer()
  addItem(d, { name: 'Potenciômetro', qty: 1 })
  assert.equal(d.items[0].note, 'old')
  addItem(d, { name: 'Potenciômetro', qty: 1, note: 'new' })
  assert.equal(d.items[0].note, 'new')
})

test('addItem pushes a new item for a new name', () => {
  const d = drawer()
  addItem(d, { name: 'ESP 32', qty: 1 })
  assert.equal(d.items.length, 2)
  assert.deepEqual({ ...d.items[1], id: '' }, { id: '', name: 'ESP 32', qty: 1 })
})

test('changeQty never goes below 0', () => {
  const d = drawer()
  changeQty(d, 'i1', -5)
  assert.equal(d.items[0].qty, 0)
  changeQty(d, 'i1', 1)
  assert.equal(d.items[0].qty, 1)
})

test('updateItem drops an empty note', () => {
  const d = drawer()
  updateItem(d, 'i1', { name: 'X', qty: 7 })
  assert.deepEqual(d.items[0], { id: 'i1', name: 'X', qty: 7 })
})

test('findDrawer, findDrawerUnit and countItems walk the tree', () => {
  const inv = inventory()
  assert.equal(findDrawer(inv, 'g2')?.name, 'Gaveta 2')
  assert.equal(findDrawerUnit(inv, 'g2')?.id, 'u1')
  assert.equal(findDrawer(inv, 'nope'), undefined)
  assert.equal(countItems(inv.units[0]), 1)
})

test('removeUnit removes only that unit', () => {
  const inv = inventory()
  removeUnit(inv, 'u1')
  assert.deepEqual(inv.units.map((u) => u.id), ['u2'])
})

test('addDrawer names after the highest number, past a gap', () => {
  const inv = inventory()
  inv.units[0].drawers[0].name = 'Gaveta 4'
  addDrawer(inv, 'u1')
  assert.equal(inv.units[0].drawers.at(-1)!.name, 'Gaveta 5')
  removeLastDrawer(inv, 'u1')
  assert.equal(inv.units[0].drawers.length, 2)
})

const v1 = () => ({
  version: 1,
  gaveteiros: [
    {
      id: 'u1',
      name: 'Bancada',
      gavetas: [
        { id: 'g1', name: 'Gaveta 1', photo: 'g1-123.jpg', items: [{ id: 'i1', name: 'ESP 32', qty: 2, note: 'https://x.dev/ds.pdf' }] },
        { id: 'g2', name: 'Parafusos', items: [] },
      ],
    },
    { id: 'u2', name: 'Gaveteiro 2', gavetas: [] },
  ],
})

test('migrate: v1 becomes v2 keeping ids, names, photos, items and notes', () => {
  assert.deepEqual(migrate(v1()), {
    version: 2,
    units: [
      {
        id: 'u1',
        name: 'Bancada',
        drawers: [
          { id: 'g1', name: 'Gaveta 1', photo: 'g1-123.jpg', items: [{ id: 'i1', name: 'ESP 32', qty: 2, note: 'https://x.dev/ds.pdf' }] },
          { id: 'g2', name: 'Parafusos', items: [] },
        ],
      },
      { id: 'u2', name: 'Gaveteiro 2', drawers: [] },
    ],
  })
  const { version: _, ...noVersion } = v1()
  assert.deepEqual(migrate(noVersion), migrate(v1()))
})

test('migrate: v2 passes through unchanged', () => {
  const inv = inventory()
  assert.equal(migrate(inv), inv)
  assert.deepEqual(inv, inventory())
})

test('migrate: unrecognized input returns null', () => {
  for (const junk of [null, undefined, 42, 'x', [], {}, { version: 3, units: [] }, { version: 2 }, { gaveteiros: [{ id: 'u1' }] }, { version: 2, gaveteiros: [] }]) {
    assert.equal(migrate(junk), null, JSON.stringify(junk))
  }
})
