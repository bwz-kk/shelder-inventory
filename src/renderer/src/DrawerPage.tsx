import { useEffect, useState } from 'react'
import { photoUrl } from '../../shared/ipc'
import { addItem, changeQty, deleteItem, findDrawer, findDrawerUnit, removeDrawer as removeDrawerFrom, updateItem } from '../../shared/model'
import { isHttpLink, removeConfirmText, type Drawer, type Inventory, type Item, type ItemInput } from '../../shared/types'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { inventory: Inventory; drawerId: string; update: Update; back: () => void }

export default function DrawerPage({ inventory, drawerId, update, back }: Props) {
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
    const name = await window.api.pickPhoto(drawerId)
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
          {drawer.items.length === 0 && <p className="empty">Gaveta vazia.</p>}
          <ul className="items">
            {drawer.items.map((it) => (
              <ItemRow
                key={it.id}
                item={it}
                onQty={(delta) => updateDrawer((d) => changeQty(d, it.id, delta))}
                onSave={(input) => updateDrawer((d) => updateItem(d, it.id, input))}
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

function ItemRow({ item, onQty, onSave, onDelete }: { item: Item; onQty: (delta: number) => void; onSave: SubmitItem; onDelete: () => void }) {
  const [editing, setEditing] = useState(false)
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
      <IconButton icon="edit" title="Editar" tone="yellow" onClick={() => setEditing(true)} />
      <IconButton icon="trash" title="Excluir" tone="red" onClick={onDelete} />
    </li>
  )
}
