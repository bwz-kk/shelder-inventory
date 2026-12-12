import type { ReactNode } from 'react'
import { photoUrl } from '../../shared/ipc'
import { addProject, findProject, removeProject } from '../../shared/model'
import { removeConfirmText, type Inventory } from '../../shared/types'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { inventory: Inventory; update: Update; tabs: ReactNode; openProject: (projectId: string) => void }

/** Project cards, same glass cards as the units grid: name on top, picture in the center. */
export default function Projects({ inventory, update, tabs, openProject }: Props) {
  return (
    <div className="page">
      <header className="glass topbar">
        <h1 className="title">Inventário de Gavetas Infinitas 2000</h1>
        {tabs}
      </header>

      <main className="units projects">
        {inventory.projects.map((p) => (
          <article key={p.id} className="glass unit">
            <header className="unit-head">
              <InlineEdit value={p.name} onSave={(name) => update((inv) => void (findProject(inv, p.id)!.name = name))}>
                <h2>{p.name}</h2>
              </InlineEdit>
              <IconButton
                icon="trash"
                title="Remover projeto"
                tone="red"
                onClick={() => confirm(removeConfirmText(p.name, p.items.length)) && update((inv) => removeProject(inv, p.id))}
              />
            </header>
            <button className="project-pic" title={`Abrir ${p.name}`} onClick={() => openProject(p.id)}>
              {p.photo ? (
                <img className="photo" src={photoUrl(p.photo)} alt={`Foto de ${p.name}`} />
              ) : (
                <span className="photo placeholder">
                  <Icon name="camera" />
                  Sem foto
                </span>
              )}
            </button>
            <span className="badge">
              {p.items.length} {p.items.length === 1 ? 'item' : 'itens'}
            </span>
          </article>
        ))}

        <button className="glass add-unit" onClick={() => update(addProject)}>
          <span className="gel green orb big">+</span>
          Novo projeto
        </button>
      </main>
    </div>
  )
}
