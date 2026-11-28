import { useEffect, useState } from 'react'
import { normalize } from '../../shared/aggregate'
import { photoUrl } from '../../shared/ipc'
import { findGaveteiro, isHttpLink, newId, removeConfirmText, type Data, type Gaveta, type Item, type ItemInput } from '../../shared/types'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { data: Data; gavetaId: string; update: Update; back: () => void }

const findDrawer = (d: Data, id: string): Gaveta | undefined =>
  d.gaveteiros.flatMap((u) => u.gavetas).find((g) => g.id === id)

export default function DrawerPage({ data, gavetaId, update, back }: Props) {
  const unit = data.gaveteiros.find((u) => u.gavetas.some((g) => g.id === gavetaId))
  const drawer = findDrawer(data, gavetaId)
  useEffect(() => {
    if (!drawer) back()
  })
  if (!unit || !drawer) return null

  const edit = (change: (g: Gaveta) => void) => update((d) => change(findDrawer(d, gavetaId)!))
  const editItem = (id: string, change: (it: Item) => void) => edit((g) => change(g.items.find((i) => i.id === id)!))

  const removeDrawer = () => {
    const n = drawer.items.length
    if (!confirm(removeConfirmText(drawer.name, n))) return
    update((d) => {
      const u = findGaveteiro(d, unit.id)
      u.gavetas = u.gavetas.filter((g) => g.id !== gavetaId)
    })
  }

  const pickPhoto = async () => {
    const name = await window.api.pickPhoto(gavetaId)
    if (name) edit((g) => void (g.photo = name))
  }

  return (
    <div className="page">
      <header className="glass topbar">
        <button className="gel" onClick={back}>
          <Icon name="back" /> Voltar
        </button>
        <h1 className="title small">
          {unit.name} ·{' '}
          <InlineEdit value={drawer.name} onSave={(name) => edit((g) => void (g.name = name))} />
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
              <button className="gel silver" onClick={() => edit((g) => void delete g.photo)}>
                Remover foto
              </button>
            )}
          </div>
        </section>

        <section className="glass items-panel">
          <ItemFields
            init={null}
            submitLabel="+ Adicionar"
            onSubmit={(input) =>
              edit((g) => {
                // Same name already in this drawer: add to its quantity instead of duplicating.
                const same = g.items.find((i) => normalize(i.name) === normalize(input.name))
                if (same) {
                  same.qty += input.qty
                  if (input.note) same.note = input.note // typed note replaces; empty keeps the old one
                }
                else g.items.push({ id: newId(), ...input })
              })
            }
          />
          {drawer.items.length === 0 && <p className="empty">Gaveta vazia.</p>}
          <ul className="items">
            {drawer.items.map((it) => (
              <ItemRow
                key={it.id}
                item={it}
                onQty={(delta) => editItem(it.id, (i) => void (i.qty = Math.max(0, i.qty + delta)))}
                onSave={({ name, qty, note }) =>
                  editItem(it.id, (i) => {
                    i.name = name
                    i.qty = qty
                    if (note) i.note = note
                    else delete i.note
                  })
                }
                onDelete={() => {
                  if (confirm(`Excluir "${it.name}"?`)) edit((g) => void (g.items = g.items.filter((i) => i.id !== it.id)))
                }}
              />
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}

type SaveFn = (input: ItemInput) => void

function ItemFields({ init, submitLabel, onSubmit, onCancel }: { init: Item | null; submitLabel: string; onSubmit: SaveFn; onCancel?: () => void }) {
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

function ItemRow({ item, onQty, onSave, onDelete }: { item: Item; onQty: (d: number) => void; onSave: SaveFn; onDelete: () => void }) {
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
