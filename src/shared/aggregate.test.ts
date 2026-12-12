import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sumByName } from './aggregate.ts'
import type { Inventory } from './types.ts'

const inv: Inventory = {
  version: 4,
  units: [
    {
      id: 'u1',
      name: 'Gaveteiro 1',
      drawers: [
        { id: 'g1', name: 'Gaveta 1', items: [{ id: 'a', name: 'ESP 32', qty: 2 }, { id: 'b', name: 'Potenciômetro', qty: 3 }], boxes: [] },
        { id: 'g2', name: 'Gaveta 2', items: [{ id: 'c', name: 'Arduino', qty: 0, note: 'Uno R3', boxId: 'b1' }], boxes: [{ id: 'b1', name: 'Caixa 1' }] },
      ],
    },
    {
      id: 'u2',
      name: 'Gaveteiro 2',
      drawers: [{ id: 'g3', name: 'Gaveta 1', items: [{ id: 'd', name: ' potenciometro ', qty: 2 }, { id: 'e', name: 'ESP32', qty: 1 }], boxes: [] }],
    },
  ],
  projects: [],
}

test('sums duplicates across drawers, ignoring case, accents and spaces', () => {
  const pot = sumByName(inv).find((s) => s.name === 'Potenciômetro')
  assert.equal(pot?.total, 5)
  assert.deepEqual(pot?.locations.map((l) => l.label), ['Gaveteiro 1 › Gaveta 1', 'Gaveteiro 2 › Gaveta 1'])
})

test('search matches name or note; qty 0 still listed', () => {
  assert.deepEqual(sumByName(inv, 'uno').map((s) => [s.name, s.total]), [['Arduino', 0]])
  assert.deepEqual(sumByName(inv, 'esp').map((s) => s.name), ['ESP 32'])
  assert.equal(sumByName(inv, 'nada').length, 0)
  assert.equal(sumByName(inv).length, 3)
})

test('names differing only in spaces sum together; spaced query matches', () => {
  const esp = sumByName(inv).find((s) => s.name === 'ESP 32')
  assert.equal(esp?.total, 3)
  assert.deepEqual(sumByName(inv, 'esp 32').map((s) => [s.name, s.total]), [['ESP 32', 3]])
  assert.deepEqual(sumByName(inv, 'esp32').map((s) => s.name), ['ESP 32'])
})

test('Items inside a Box are found and their location shows the Box', () => {
  assert.deepEqual(sumByName(inv, 'arduino')[0].locations, [{ drawerId: 'g2', label: 'Gaveteiro 1 › Gaveta 2 › Caixa 1', qty: 0 }])
})
