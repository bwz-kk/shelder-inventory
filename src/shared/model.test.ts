import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDrawer, addItem, changeQty, countItems, findDrawer, findDrawerUnit, removeLastDrawer, removeUnit, updateItem } from './model.ts'
import type { Data, Gaveta } from './types.ts'

const drawer = (): Gaveta => ({ id: 'g1', name: 'Gaveta 1', items: [{ id: 'i1', name: 'Potenciômetro', qty: 2, note: 'old' }] })

const data = (): Data => ({
  version: 1,
  gaveteiros: [
    { id: 'u1', name: 'Gaveteiro 1', gavetas: [drawer(), { id: 'g2', name: 'Gaveta 2', items: [] }] },
    { id: 'u2', name: 'Gaveteiro 2', gavetas: [] },
  ],
})

test('addItem merges same normalized name and adds qty', () => {
  const g = drawer()
  addItem(g, { name: ' potenciometro ', qty: 3 })
  assert.equal(g.items.length, 1)
  assert.equal(g.items[0].qty, 5)
})

test('addItem: typed note replaces, empty note keeps the old one', () => {
  const g = drawer()
  addItem(g, { name: 'Potenciômetro', qty: 1 })
  assert.equal(g.items[0].note, 'old')
  addItem(g, { name: 'Potenciômetro', qty: 1, note: 'new' })
  assert.equal(g.items[0].note, 'new')
})

test('addItem pushes a new item for a new name', () => {
  const g = drawer()
  addItem(g, { name: 'ESP 32', qty: 1 })
  assert.equal(g.items.length, 2)
  assert.deepEqual({ ...g.items[1], id: '' }, { id: '', name: 'ESP 32', qty: 1 })
})

test('changeQty never goes below 0', () => {
  const g = drawer()
  changeQty(g, 'i1', -5)
  assert.equal(g.items[0].qty, 0)
  changeQty(g, 'i1', 1)
  assert.equal(g.items[0].qty, 1)
})

test('updateItem drops an empty note', () => {
  const g = drawer()
  updateItem(g, 'i1', { name: 'X', qty: 7 })
  assert.deepEqual(g.items[0], { id: 'i1', name: 'X', qty: 7 })
})

test('findDrawer, findDrawerUnit and countItems walk the tree', () => {
  const d = data()
  assert.equal(findDrawer(d, 'g2')?.name, 'Gaveta 2')
  assert.equal(findDrawerUnit(d, 'g2')?.id, 'u1')
  assert.equal(findDrawer(d, 'nope'), undefined)
  assert.equal(countItems(d.gaveteiros[0]), 1)
})

test('removeUnit removes only that unit', () => {
  const d = data()
  removeUnit(d, 'u1')
  assert.deepEqual(d.gaveteiros.map((u) => u.id), ['u2'])
})

test('addDrawer names after the highest number, past a gap', () => {
  const d = data()
  d.gaveteiros[0].gavetas[0].name = 'Gaveta 4'
  addDrawer(d, 'u1')
  assert.equal(d.gaveteiros[0].gavetas.at(-1)!.name, 'Gaveta 5')
  removeLastDrawer(d, 'u1')
  assert.equal(d.gaveteiros[0].gavetas.length, 2)
})
