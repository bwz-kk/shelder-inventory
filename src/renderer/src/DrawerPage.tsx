import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { photoUrl } from '../../shared/ipc'
import { addBox, addItem, changeQty, orderItems, type ItemOrder, deleteItem, findDrawer, findDrawerUnit, moveItem, removeBox, removeDrawer as removeDrawerFrom, setItemPhoto, swapDrawers, updateItem } from '../../shared/model'
import { isHttpLink, removeConfirmText, type Box, type Drawer, type Inventory, type Item, type ItemInput } from '../../shared/types'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { inventory: Inventory; drawerId: string; update: Update; back: () => void }

const ORDER_KEY = 'itemOrder'
const savedOrder = (): ItemOrder => {
  try {
    return localStorage.getItem(ORDER_KEY) === 'added' ? 'added' : 'az'
  } catch {
    return 'az'
  }
}

export default function DrawerPage({ inventory, drawerId, update, back }: Props) {
  const [order, setOrder] = useState<ItemOrder>(savedOrder)
  const [swapUnitId, setSwapUnitId] = useState('')
  const [swapDrawerId, setSwapDrawerId] = useState('')
  const toggleOrder = () => {
    const next = order === 'az' ? 'added' : 'az'
    setOrder(next)
    try {
      localStorage.setItem(ORDER_KEY, next) // UI preference only; inventory data is untouched
    } catch {}
  }
  const unit = findDrawerUnit(inventory, drawerId)
  const drawer = findDrawer(inventory, drawerId)
  useEffect(() => {
    if (!drawer) back()
  })
  if (!unit || !drawer) return null

  const updateDrawer = (change: (d: Drawer) => void) => update((inv) => change(findDrawer(inv, drawerId)!))

  const removeDrawer = () => {
    const n = drawer.items.length
    if (!confirm(removeConfirmText(drawer.name, n))) return
    update((inv) => removeDrawerFrom(inv, unit.id, drawerId))
  }

  const swapUnit = inventory.units.find((u) => u.id === swapUnitId)
  const swapTarget = swapUnit?.drawers.find((d) => d.id === swapDrawerId && d.id !== drawerId)
  const swap = () => {
    if (!swapUnit || !swapTarget) return
    const msg = `Trocar todo o conteúdo de "${unit.name} › ${drawer.name}" (${drawer.items.length} itens) com "${swapUnit.name} › ${swapTarget.name}" (${swapTarget.items.length} itens)? Nomes e fotos das gavetas não mudam.`
    if (!confirm(msg)) return
    update((inv) => swapDrawers(inv, drawerId, swapTarget.id))
    setSwapDrawerId('')
  }

  // Loose Items first, then each Box with its Items. An Item pointing at a missing Box shows as loose.
  const isLoose = (it: Item) => !drawer.boxes.some((b) => b.id === it.boxId)
  const groups: { box?: Box; items: Item[] }[] = [
    { items: drawer.items.filter(isLoose) },
    ...drawer.boxes.map((box) => ({ box, items: drawer.items.filter((i) => i.boxId === box.id) })),
  ]
  const deleteBox = (box: Box, n: number) => {
    const msg = n ? `Remover "${box.name}"? Os ${n} itens dentro ficam soltos na gaveta.` : `Remover "${box.name}"?`
    if (confirm(msg)) updateDrawer((d) => removeBox(d, box.id))
  }

  const pickPhoto = async () => {
    const name = await window.api.pickPhoto('drawer', drawerId)
    if (name) updateDrawer((d) => void (d.photo = name))
  }

  return (
    <div className="page">
      <header className="glass topbar">
        <button className="gel" onClick={back}>
          <Icon name="back" /> Voltar
        </button>
        <h1 className="title small">
          {unit.name} ·{' '}
          <InlineEdit value={drawer.name} onSave={(name) => updateDrawer((d) => void (d.name = name))} />
        </h1>
        <button className="gel red" onClick={removeDrawer}>
          <Icon name="trash" /> Remover gaveta
        </button>
      </header>

      <main className="drawer-page">
        <section className="glass photo-panel">
          {drawer.photo ? (
            <img className="photo" src={photoUrl(drawer.photo)} alt={`Foto de ${drawer.name}`} />
          ) : (
            <div className="photo placeholder">
              <Icon name="camera" />
              <span>Sem foto</span>
            </div>
          )}
          <div className="row">
            <button className="gel" onClick={pickPhoto}>
              <Icon name="camera" /> {drawer.photo ? 'Trocar foto' : 'Adicionar foto'}
            </button>
            {drawer.photo && (
              <button className="gel silver" onClick={() => updateDrawer((d) => void delete d.photo)}>
                Remover foto
              </button>
            )}
          </div>
          <div className="row">
            <select
              className="field"
              value={swapUnitId}
              onChange={(e) => {
                setSwapUnitId(e.target.value)
                setSwapDrawerId('')
              }}
              aria-label="Gaveteiro para trocar"
            >
              <option value="">Trocar com gaveteiro…</option>
              {inventory.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <select className="field" value={swapDrawerId} onChange={(e) => setSwapDrawerId(e.target.value)} disabled={!swapUnit} aria-label="Gaveta para trocar">
              <option value="">Gaveta…</option>
              {swapUnit?.drawers
                .filter((d) => d.id !== drawerId)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
            <button className="gel" onClick={swap} disabled={!swapTarget} title="Troca itens e caixas entre as duas gavetas">
              Trocar conteúdo
            </button>
          </div>
        </section>

        <section className="glass items-panel">
          <ItemFields
            init={null}
            submitLabel="+ Adicionar"
            onSubmit={(input) => updateDrawer((d) => addItem(d, input))}
          />
          {drawer.items.length === 0 && <p className="empty">Gaveta vazia.</p>}
          <div className="row">
            {drawer.items.length > 0 && (
              <button className="gel silver" onClick={toggleOrder} title="Mudar ordem dos itens">
                {order === 'az' ? 'Ordem: A–Z' : 'Ordem: adicionados'}
              </button>
            )}
            <button className="gel green" onClick={() => updateDrawer(addBox)}>
              + Caixa
            </button>
          </div>
          <ul className="items">
            {groups.flatMap(({ box, items }) => [
              box && (
                <li key={box.id} className="box-head">
                  <InlineEdit value={box.name} onSave={(name) => updateDrawer((d) => void (d.boxes.find((b) => b.id === box.id)!.name = name))}>
                    <strong>{box.name}</strong>
                  </InlineEdit>
                  <IconButton icon="trash" title="Remover caixa" tone="red" onClick={() => deleteBox(box, items.length)} />
                  {items.length === 0 && <span className="empty">Caixa vazia.</span>}
                </li>
              ),
              ...orderItems(items, order).map((it) => (
                <ItemRow
                  key={it.id}
                  item={it}
                  boxes={drawer.boxes}
                  onMove={(boxId) => updateDrawer((d) => moveItem(d, it.id, boxId))}
                  onQty={(delta) => updateDrawer((d) => changeQty(d, it.id, delta))}
                  onSave={(input) => updateDrawer((d) => updateItem(d, it.id, input))}
                  onPickPhoto={async () => {
                    const name = await window.api.pickPhoto('item', it.id)
                    if (name) updateDrawer((d) => setItemPhoto(d, it.id, name))
                  }}
                  onRemovePhoto={() => updateDrawer((d) => setItemPhoto(d, it.id, undefined))}
                  onDelete={() => {
                    if (confirm(`Excluir "${it.name}"?`)) updateDrawer((d) => deleteItem(d, it.id))
                  }}
                />
              )),
            ])}
          </ul>
        </section>
      </main>
    </div>
  )
}

type SubmitItem = (input: ItemInput) => void

function ItemFields({ init, submitLabel, onSubmit, onCancel }: { init: Item | null; submitLabel: string; onSubmit: SubmitItem; onCancel?: () => void }) {
  const [name, setName] = useState(init?.name ?? '')
  const [qty, setQty] = useState(String(init?.qty ?? 1))
  const [note, setNote] = useState(init?.note ?? '')
  return (
    <form
      className="item-form"
      onSubmit={(e) => {
        e.preventDefault()
        const n = name.trim()
        const q = Math.max(0, Math.floor(Number(qty)) || 0)
        const t = note.trim()
        if (!n) return
        onSubmit({ name: n, qty: q, ...(t && { note: t }) })
        if (!init) {
          setName('')
          setQty('1')
          setNote('')
        }
      }}
    >
      <input className="field qty-field" type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantidade" />
      <input className="field" placeholder="Item (ex.: ESP 32)" value={name} onChange={(e) => setName(e.target.value)} autoFocus={!!init} aria-label="Nome" />
      <input className="field" placeholder="Nota ou link (opcional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Nota" />
      <button className="gel green" type="submit">
        {submitLabel}
      </button>
      {onCancel && (
        <button className="gel silver" type="button" onClick={onCancel}>
          Cancelar
        </button>
      )}
    </form>
  )
}

type ItemRowProps = { item: Item; boxes: Box[]; onMove: (boxId: string | undefined) => void; onQty: (delta: number) => void; onSave: SubmitItem; onDelete: () => void; onPickPhoto: () => void; onRemovePhoto: () => void }

function ItemRow({ item, boxes, onMove, onQty, onSave, onDelete, onPickPhoto, onRemovePhoto }: ItemRowProps) {
  const [editing, setEditing] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  if (editing) {
    return (
      <li className="item editing">
        <ItemFields
          init={item}
          submitLabel="Salvar"
          onSubmit={(input) => {
            onSave(input)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }
  const isLink = isHttpLink(item.note ?? '')
  return (
    <li className={`item ${item.qty === 0 ? 'zero' : ''} ${boxes.some((b) => b.id === item.boxId) ? 'in-box' : ''}`}>
      {item.photo ? (
        <button className="item-thumb" title="Ampliar foto" aria-label="Ampliar foto" onClick={() => setZoomed(true)}>
          <img src={photoUrl(item.photo)} alt={`Foto de ${item.name}`} />
        </button>
      ) : (
        <button className="item-thumb empty-thumb" title="Adicionar foto" aria-label="Adicionar foto" onClick={onPickPhoto}>
          <Icon name="camera" />
        </button>
      )}
      {zoomed && item.photo && <PhotoOverlay src={photoUrl(item.photo)} alt={`Foto de ${item.name}`} onClose={() => setZoomed(false)} />}
      <div className="qty-ctrl">
        <button className="gel orb" aria-label="Diminuir" onClick={() => onQty(-1)} disabled={item.qty === 0}>
          −
        </button>
        <span className="qty">{item.qty}x</span>
        <button className="gel orb green" aria-label="Aumentar" onClick={() => onQty(1)}>
          +
        </button>
      </div>
      <div className="item-text">
        <strong>{item.name}</strong>
        {item.note &&
          (isLink ? (
            <a href={item.note} target="_blank" rel="noreferrer">
              {item.note}
            </a>
          ) : (
            <small>{item.note}</small>
          ))}
      </div>
      {boxes.length > 0 && (
        <select className="field move-field" value={item.boxId ?? ''} onChange={(e) => onMove(e.target.value || undefined)} title="Mover para" aria-label="Mover para">
          <option value="">Solto na gaveta</option>
          {boxes.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      )}
      {item.photo && (
        <>
          <IconButton icon="camera" title="Trocar foto" onClick={onPickPhoto} />
          <IconButton icon="close" title="Remover foto" tone="silver" onClick={onRemovePhoto} />
        </>
      )}
      <IconButton icon="edit" title="Editar" tone="yellow" onClick={() => setEditing(true)} />
      <IconButton icon="trash" title="Excluir" tone="red" onClick={onDelete} />
    </li>
  )
}

/** Photo shown large on glass over the whole window. Any click or Esc closes it. */
export function PhotoOverlay({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // Portal: .glass ancestors use backdrop-filter, which would trap a fixed overlay inside the panel.
  return createPortal(
    <div className="photo-overlay" role="dialog" aria-label={alt} onClick={onClose}>
      <img className="photo" src={src} alt={alt} />
    </div>,
    document.body,
  )
}
