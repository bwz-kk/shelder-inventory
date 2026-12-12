import { useEffect, useState } from 'react'
import { photoUrl } from '../../shared/ipc'
import { changeLinkQty, findItem, findProject, linkItem, removeProject, unlinkItem } from '../../shared/model'
import { removeConfirmText, type Inventory, type Project } from '../../shared/types'
import type { Update } from './App'
import { PhotoOverlay } from './DrawerPage'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { inventory: Inventory; projectId: string; update: Update; back: () => void }

/** One Project: its picture and the inventory Items it uses. Links only reference Items; drawer stock never changes. */
export default function ProjectPage({ inventory, projectId, update, back }: Props) {
  const [itemId, setItemId] = useState('')
  const [zoomed, setZoomed] = useState<{ src: string; alt: string } | null>(null)
  const [qty, setQty] = useState('1')
  const project = findProject(inventory, projectId)
  useEffect(() => {
    if (!project) back()
  })
  if (!project) return null

  const updateProject = (change: (p: Project) => void) => update((inv) => change(findProject(inv, projectId)!))
  const where = (unitName: string, drawerName: string) => `${unitName} › ${drawerName}`
  const options = inventory.units.flatMap((u) =>
    u.drawers.flatMap((d) => d.items.map((i) => ({ id: i.id, label: `${i.name} — ${where(u.name, d.name)}` }))),
  )

  const pickPhoto = async () => {
    const name = await window.api.pickPhoto('project', projectId)
    if (name) updateProject((p) => void (p.photo = name))
  }

  return (
    <div className="page">
      <header className="glass topbar">
        <button className="gel" onClick={back}>
          <Icon name="back" /> Voltar
        </button>
        <h1 className="title small">
          <InlineEdit value={project.name} onSave={(name) => updateProject((p) => void (p.name = name))} />
        </h1>
        <button
          className="gel red"
          onClick={() => confirm(removeConfirmText(project.name, project.items.length)) && update((inv) => removeProject(inv, projectId))}
        >
          <Icon name="trash" /> Remover projeto
        </button>
      </header>

      <main className="drawer-page">
        <section className="glass photo-panel">
          {project.photo ? (
            <img className="photo" src={photoUrl(project.photo)} alt={`Foto de ${project.name}`} />
          ) : (
            <div className="photo placeholder">
              <Icon name="camera" />
              <span>Sem foto</span>
            </div>
          )}
          <div className="row">
            <button className="gel" onClick={pickPhoto}>
              <Icon name="camera" /> {project.photo ? 'Trocar foto' : 'Adicionar foto'}
            </button>
            {project.photo && (
              <button className="gel silver" onClick={() => updateProject((p) => void delete p.photo)}>
                Remover foto
              </button>
            )}
          </div>
        </section>

        <section className="glass items-panel">
          <form
            className="item-form"
            onSubmit={(e) => {
              e.preventDefault()
              const q = Math.max(1, Math.floor(Number(qty)) || 1)
              if (!itemId) return
              updateProject((p) => linkItem(p, itemId, q))
              setItemId('')
              setQty('1')
            }}
          >
            <input className="field qty-field" type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantidade usada" />
            <select className="field" value={itemId} onChange={(e) => setItemId(e.target.value)} aria-label="Item do inventário" disabled={!options.length}>
              <option value="">{options.length ? 'Escolha um item do inventário…' : 'Nenhum item no inventário'}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <button className="gel green" type="submit" disabled={!itemId}>
              + Adicionar
            </button>
          </form>
          {project.items.length === 0 && <p className="empty">Nenhum item neste projeto.</p>}
          <ul className="items">
            {project.items.map((link) => {
              const found = findItem(inventory, link.itemId)
              const onDelete = () => updateProject((p) => unlinkItem(p, link.itemId))
              // Deleted from the inventory: the link stays, shown as missing, until the user removes it.
              if (!found)
                return (
                  <li key={link.itemId} className="item zero">
                    <span className="qty">{link.qty}x</span>
                    <div className="item-text">
                      <strong>Item excluído</strong>
                      <small>Não está mais no inventário.</small>
                    </div>
                    <IconButton icon="trash" title="Remover do projeto" tone="red" onClick={onDelete} />
                  </li>
                )
              const { unit, drawer, item } = found
              return (
                <li key={link.itemId} className={`item ${link.qty === 0 ? 'zero' : ''}`}>
                  {item.photo && (
                    <button
                      className="item-thumb"
                      title="Ampliar foto"
                      aria-label="Ampliar foto"
                      onClick={() => setZoomed({ src: photoUrl(item.photo!), alt: `Foto de ${item.name}` })}
                    >
                      <img src={photoUrl(item.photo)} alt={`Foto de ${item.name}`} />
                    </button>
                  )}
                  <div className="qty-ctrl">
                    <button className="gel orb" aria-label="Diminuir" onClick={() => updateProject((p) => changeLinkQty(p, link.itemId, -1))} disabled={link.qty === 0}>
                      −
                    </button>
                    <span className="qty">{link.qty}x</span>
                    <button className="gel orb green" aria-label="Aumentar" onClick={() => updateProject((p) => changeLinkQty(p, link.itemId, 1))}>
                      +
                    </button>
                  </div>
                  <div className="item-text">
                    <strong>{item.name}</strong>
                    <small>
                      {where(unit.name, drawer.name)} · {item.qty} em estoque
                    </small>
                  </div>
                  <IconButton icon="trash" title="Remover do projeto" tone="red" onClick={onDelete} />
                </li>
              )
            })}
          </ul>
          {zoomed && <PhotoOverlay src={zoomed.src} alt={zoomed.alt} onClose={() => setZoomed(null)} />}
        </section>
      </main>
    </div>
  )
}
