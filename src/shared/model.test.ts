import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addBox, addDrawer, addItem, addProject, changeLinkQty, changeQty, countItems, findDrawer, findDrawerUnit, findItem, isNewerVersion, isOwnPhotoFile, linkItem, migrate, SCHEMA_VERSION, moveItem, orderItems, photoFileName, referencedPhotos, removeBox, removeLastDrawer, removeProject, removeUnit, setItemPhoto, swapDrawers, unlinkItem, updateItem } from './model.ts'
import type { Drawer, Inventory } from './types.ts'

const drawer = (): Drawer => ({ id: 'g1', name: 'Gaveta 1', items: [{ id: 'i1', name: 'Potenciômetro', qty: 2, note: 'old' }], boxes: [] })

const inventory = (): Inventory => ({
  version: 4,
  units: [
    { id: 'u1', name: 'Gaveteiro 1', drawers: [drawer(), { id: 'g2', name: 'Gaveta 2', items: [], boxes: [] }] },
    { id: 'u2', name: 'Gaveteiro 2', drawers: [] },
  ],
  projects: [],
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

test('migrate: v1 becomes v4 keeping ids, names, photos, items and notes', () => {
  assert.deepEqual(migrate(v1()), {
    version: 4,
    units: [
      {
        id: 'u1',
        name: 'Bancada',
        drawers: [
          { id: 'g1', name: 'Gaveta 1', photo: 'g1-123.jpg', items: [{ id: 'i1', name: 'ESP 32', qty: 2, note: 'https://x.dev/ds.pdf' }], boxes: [] },
          { id: 'g2', name: 'Parafusos', items: [], boxes: [] },
        ],
      },
      { id: 'u2', name: 'Gaveteiro 2', drawers: [] },
    ],
    projects: [],
  })
  const { version: _, ...noVersion } = v1()
  assert.deepEqual(migrate(noVersion), migrate(v1()))
})

// The same inventory as stored by v3: drawers without boxes.
const v3 = () => {
  const inv = inventory()
  return { ...inv, version: 3, units: inv.units.map((u) => ({ ...u, drawers: u.drawers.map(({ boxes: _, ...d }) => d) })) }
}

test('migrate: v2 becomes v4 with no projects and empty boxes', () => {
  const { projects: _, ...rest } = v3()
  const v2 = { ...rest, version: 2 }
  assert.deepEqual(migrate(v2), inventory())
  assert.equal(v2.version, 2) // input not mutated
})

test('migrate: v3 becomes v4, every drawer gets empty boxes, projects kept', () => {
  const old = { ...v3(), projects: [{ id: 'p1', name: 'Projeto 1', items: [{ itemId: 'i1', qty: 1 }] }] }
  const before = structuredClone(old)
  assert.deepEqual(migrate(old), { ...inventory(), projects: old.projects })
  assert.deepEqual(old, before) // input not mutated
})

test('migrate: v4 passes through unchanged', () => {
  const inv = inventory()
  assert.equal(migrate(inv), inv)
  assert.deepEqual(inv, inventory())
})

test('migrate: unrecognized input returns null', () => {
  for (const junk of [null, undefined, 42, 'x', [], {}, { version: 3, units: [] }, { version: 4, units: [] }, { version: 5, units: [], projects: [] }, { version: 3, units: [{ id: 'u1' }], projects: [] }, { version: 2 }, { gaveteiros: [{ id: 'u1' }] }, { version: 2, gaveteiros: [] }]) {
    assert.equal(migrate(junk), null, JSON.stringify(junk))
  }
})

test('setItemPhoto sets and removes; addItem merge and updateItem keep the photo', () => {
  const d = drawer()
  setItemPhoto(d, 'i1', 'item-i1-5.jpg')
  addItem(d, { name: 'potenciometro', qty: 1 })
  updateItem(d, 'i1', { name: 'Potenciômetro', qty: 3 })
  assert.equal(d.items[0].photo, 'item-i1-5.jpg')
  setItemPhoto(d, 'i1', undefined)
  assert.equal('photo' in d.items[0], false)
})

test('isOwnPhotoFile: an owner matches only its own files, never another drawer or item', () => {
  const files = ['g1-100.jpg', 'g1-200', 'g1-1-300.jpg', 'g10-400.png', 'item-g1-500.jpg', 'item-i1-600.webp', 'item-i1-2-700.jpg', 'item-i10-800.jpg', 'g1-x.jpg', 'data.json']
  const own = (owner: 'drawer' | 'item', id: string) => files.filter((f) => isOwnPhotoFile(owner, id, f))
  assert.deepEqual(own('drawer', 'g1'), ['g1-100.jpg', 'g1-200'])
  assert.deepEqual(own('drawer', 'g1-1'), ['g1-1-300.jpg'])
  assert.deepEqual(own('item', 'g1'), ['item-g1-500.jpg'])
  assert.deepEqual(own('item', 'i1'), ['item-i1-600.webp'])
  assert.deepEqual(own('item', 'i1-2'), ['item-i1-2-700.jpg'])
  assert.deepEqual(own('drawer', 'item'), [])
  assert.equal(photoFileName('item', 'i1', '.jpg', 42), 'item-i1-42.jpg')
  assert.equal(photoFileName('drawer', 'g1', '.png', 42), 'g1-42.png')
  assert.ok(isOwnPhotoFile('item', 'i1', photoFileName('item', 'i1', '.jpg')))
})

test('referencedPhotos collects drawer and item photos and ignores junk', () => {
  const inv = inventory()
  inv.units[0].drawers[0].photo = 'g1-1.jpg'
  inv.units[0].drawers[0].items[0].photo = 'item-i1-2.jpg'
  inv.units[1].drawers.push({ id: 'g3', name: 'Gaveta 3', items: [{ id: 'i3', name: 'LED', qty: 1, photo: 'item-i3-3.png' }], boxes: [] })
  assert.deepEqual([...referencedPhotos(inv.units)].sort(), ['g1-1.jpg', 'item-i1-2.jpg', 'item-i3-3.png'])
  assert.equal(referencedPhotos([null, 1, { drawers: [null, { photo: 7, items: [null, { photo: 'a.jpg' }] }] }]).size, 1)
  assert.equal(referencedPhotos('x').size, 0)
  assert.deepEqual([...referencedPhotos([], [{ id: 'p1', name: 'P', photo: 'project-p1-4.jpg', items: [] }, null, { photo: 1 }])], ['project-p1-4.jpg'])
})

test('project photo names never collide with drawer or item photos', () => {
  assert.equal(photoFileName('project', 'p1', '.jpg', 42), 'project-p1-42.jpg')
  assert.ok(isOwnPhotoFile('project', 'p1', 'project-p1-42.jpg'))
  for (const [owner, id] of [['drawer', 'p1'], ['drawer', 'project'], ['item', 'p1']] as const) assert.equal(isOwnPhotoFile(owner, id, 'project-p1-42.jpg'), false)
  assert.equal(isOwnPhotoFile('project', 'p1', 'item-p1-42.jpg'), false)
})

test('projects: add, link merges qty, change qty never below 0, unlink, remove', () => {
  const inv = inventory()
  addProject(inv)
  addProject(inv)
  assert.deepEqual(inv.projects.map((p) => p.name), ['Projeto 1', 'Projeto 2'])
  const p = inv.projects[0]
  linkItem(p, 'i1', 2)
  linkItem(p, 'i1', 3)
  linkItem(p, 'gone', 1)
  assert.deepEqual(p.items, [{ itemId: 'i1', qty: 5 }, { itemId: 'gone', qty: 1 }])
  changeLinkQty(p, 'i1', -9)
  assert.equal(p.items[0].qty, 0)
  unlinkItem(p, 'gone')
  assert.deepEqual(p.items, [{ itemId: 'i1', qty: 0 }])
  assert.equal(inv.units[0].drawers[0].items[0].qty, 2) // drawer stock untouched
  removeProject(inv, p.id)
  assert.deepEqual(inv.projects.map((p) => p.name), ['Projeto 2'])
})

test('findItem locates unit and drawer; undefined once the item is deleted', () => {
  const inv = inventory()
  const hit = findItem(inv, 'i1')!
  assert.equal(hit.unit.id, 'u1')
  assert.equal(hit.drawer.id, 'g1')
  assert.equal(hit.item.name, 'Potenciômetro')
  inv.units[0].drawers[0].items = []
  assert.equal(findItem(inv, 'i1'), undefined)
})

test('orderItems sorts A-Z (accents/case natural, qty 0 in place) without mutating; added keeps order', () => {
  const items = [
    { id: 'a', name: 'resistor', qty: 0 },
    { id: 'b', name: 'Arduino', qty: 1 },
    { id: 'c', name: 'Ímã', qty: 2 },
    { id: 'd', name: 'esp32', qty: 3 },
  ]
  assert.deepEqual(orderItems(items, 'az').map((i) => i.id), ['b', 'd', 'c', 'a'])
  assert.deepEqual(items.map((i) => i.id), ['a', 'b', 'c', 'd'])
  assert.equal(orderItems(items, 'added'), items)
})

test('isNewerVersion: only a numeric version above SCHEMA_VERSION counts as newer', () => {
  assert.equal(isNewerVersion({ version: SCHEMA_VERSION + 1, units: [] }), true)
  assert.equal(migrate({ version: SCHEMA_VERSION + 1, units: [], projects: [] }), null)
  for (const raw of [{ version: SCHEMA_VERSION }, { version: 1 }, {}, { version: '9' }, null, undefined, 'x'])
    assert.equal(isNewerVersion(raw), false)
})

test('boxes: add numbers past the highest, move in and out, delete makes its Items loose', () => {
  const d = drawer()
  addBox(d)
  addBox(d)
  assert.deepEqual(d.boxes.map((b) => b.name), ['Caixa 1', 'Caixa 2'])
  const [b1, b2] = d.boxes
  moveItem(d, 'i1', b1.id)
  assert.equal(d.items[0].boxId, b1.id)
  addItem(d, { name: 'potenciometro', qty: 1 }) // loose: not merged into the boxed one
  addItem(d, { name: 'potenciometro', qty: 4, boxId: b1.id }) // same box: merged
  assert.deepEqual(d.items.map((i) => [i.qty, i.boxId]), [[6, b1.id], [1, undefined]])
  moveItem(d, d.items[1].id, b2.id)
  moveItem(d, 'i1', undefined)
  assert.equal('boxId' in d.items[0], false)
  moveItem(d, 'i1', b2.id)
  removeBox(d, b2.id)
  assert.deepEqual(d.boxes, [b1])
  assert.equal(d.items.length, 2)
  assert.ok(d.items.every((i) => !('boxId' in i)))
})

test('swapDrawers exchanges Items and Boxes across units; names, photos and ids stay; project links still resolve', () => {
  const inv = inventory()
  const g1 = inv.units[0].drawers[0]
  g1.photo = 'g1-1.jpg'
  addBox(g1)
  moveItem(g1, 'i1', g1.boxes[0].id)
  inv.units[1].drawers.push({ id: 'g3', name: 'Gaveta 3', items: [{ id: 'i3', name: 'LED', qty: 1 }], boxes: [] })
  const boxes = g1.boxes
  swapDrawers(inv, 'g1', 'g3')
  const [a, b] = [findDrawer(inv, 'g1')!, findDrawer(inv, 'g3')!]
  assert.deepEqual([a.name, a.photo, a.items.map((i) => i.id), a.boxes], ['Gaveta 1', 'g1-1.jpg', ['i3'], []])
  assert.deepEqual([b.name, b.photo, b.items.map((i) => i.id), b.boxes], ['Gaveta 3', undefined, ['i1'], boxes])
  const hit = findItem(inv, 'i1')!
  assert.deepEqual([hit.unit.id, hit.drawer.id, hit.item.boxId], ['u2', 'g3', boxes[0].id])
})

test('migrate: a malformed drawer makes the file unrecognized instead of crashing the page later', () => {
  const unit = (drawers: unknown[]) => ({ id: 'u', name: 'G', drawers })
  assert.equal(migrate({ version: 4, units: [unit([{ id: 'd', name: 'g', items: [] }])], projects: [] }), null) // no boxes
  assert.equal(migrate({ version: 4, units: [{ id: 'u', name: 'G' }], projects: [] }), null) // no drawers
  assert.equal(migrate({ version: 3, units: [unit([null])], projects: [] }), null)
  assert.equal(migrate({ version: 2, units: [unit([{ id: 'd', name: 'g' }])] }), null) // no items
  const ok = { version: 4, units: [unit([{ id: 'd', name: 'g', items: [], boxes: [] }])], projects: [] }
  assert.equal(migrate(ok), ok)
})
