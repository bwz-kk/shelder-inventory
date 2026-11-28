import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextNumber } from './types.ts'

test('nextNumber goes past the highest number, not the count', () => {
  assert.equal(nextNumber('Gaveta', ['Gaveta 1', 'Gaveta 3', 'Gaveta 4']), 5)
})

test('nextNumber ignores renamed entries', () => {
  assert.equal(nextNumber('Gaveta', ['Ferramentas', 'Gaveta 2']), 3)
})

test('nextNumber starts at 1 for an empty list', () => {
  assert.equal(nextNumber('Gaveta', []), 1)
})
