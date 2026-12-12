import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { photoUrl } from '../../shared/ipc'
import { addItem, changeQty, orderItems, type ItemOrder, deleteItem, findDrawer, findDrawerUnit, removeDrawer as removeDrawerFrom, setItemPhoto, updateItem } from '../../shared/model'
import { isHttpLink, removeConfirmText, type Drawer, type Inventory, type Item, type ItemInput } from '../../shared/types'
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
        </section>

        <section className="glass items-panel">
          <ItemFields
            init={null}
            submitLabel="+ Adicionar"
            onSubmit={(input) => updateDrawer((d) => addItem(d, input))}
          />
          {drawer.items.length === 0 ? (
            <p className="empty">Gaveta vazia.</p>
          ) : (
            <div className="row">
              <button className="gel silver" onClick={toggleOrder} title="Mudar ordem dos itens">
                {order === 'az' ? 'Ordem: A–Z' : 'Ordem: adicionados'}
              </button>
            </div>
          )}
          <ul className="items">
            {orderItems(drawer.items, order).map((it) => (
              <ItemRow
                key={it.id}
                item={it}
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
            ))}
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

type ItemRowProps = { item: Item; onQty: (delta: number) => void; onSave: SubmitItem; onDelete: () => void; onPickPhoto: () => void; onRemovePhoto: () => void }

function ItemRow({ item, onQty, onSave, onDelete, onPickPhoto, onRemovePhoto }: ItemRowProps) {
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
    <li className={`item ${item.qty === 0 ? 'zero' : ''}`}>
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
