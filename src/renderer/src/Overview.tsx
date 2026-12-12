import type { ReactNode } from 'react'
import { sumByName } from '../../shared/aggregate'
import { addDrawer, addUnit, countItems, removeLastDrawer, removeUnit as removeUnitFrom } from '../../shared/model'
import { findUnit, removeConfirmText, type Inventory } from '../../shared/types'
import { useRef } from 'react'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { inventory: Inventory; update: Update; query: string; setQuery: (q: string) => void; openDrawer: (drawerId: string) => void; tabs: ReactNode }

export default function Overview({ inventory, update, query, setQuery, openDrawer, tabs }: Props) {
  const summaries = sumByName(inventory, query)
  const searching = query.trim() !== ''
  const unitsRef = useRef<HTMLElement>(null)
  const hits = new Set(searching ? summaries.flatMap((s) => s.locations.map((l) => l.drawerId)) : [])

  const removeUnit = (id: string) => {
    const unit = findUnit(inventory, id)
    const msg = removeConfirmText(unit.name, countItems(unit))
    if (confirm(msg)) update((inv) => removeUnitFrom(inv, id))
  }

  return (
    <div className="page">
      <header className="glass topbar">
        <h1 className="title">Inventário de Gavetas Infinitas 2000</h1>
        {tabs}
        <label className="search">
          <Icon name="search" />
          <input
            type="search"
            className="field"
            placeholder="Pesquisar itens…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </header>

      <main className="overview">
        <section className="units" ref={unitsRef}>
          {inventory.units.map((unit) => (
            <article key={unit.id} className="glass unit">
              <header className="unit-head">
                <InlineEdit
                  value={unit.name}
                  onSave={(name) => update((inv) => void (findUnit(inv, unit.id).name = name))}
                >
                  <h2>{unit.name}</h2>
                </InlineEdit>
                <IconButton icon="trash" title="Remover gaveteiro" tone="red" onClick={() => removeUnit(unit.id)} />
              </header>

              <div className="stack">
                <div className="stack-top" />
                {unit.drawers.map((drawer) => (
                  <button key={drawer.id} className={`drawer ${hits.has(drawer.id) ? 'hit' : ''}`} onClick={() => openDrawer(drawer.id)}>
                    <span className="drawer-name">{drawer.name}</span>
                    <span className="handle" />
                    <span className="badge">
                      {drawer.items.length} {drawer.items.length === 1 ? 'item' : 'itens'}
                    </span>
                  </button>
                ))}
                {unit.drawers.length === 0 && <p className="empty light">Sem gavetas</p>}
              </div>
              <div className="wheels">
                <span />
                <span />
              </div>

              <div className="row">
                <button
                  className="gel green"
                  onClick={() => update((inv) => addDrawer(inv, unit.id))}
                >
                  + Gaveta
                </button>
                <button
                  className="gel red"
                  disabled={unit.drawers.length === 0}
                  onClick={() => {
                    const last = unit.drawers[unit.drawers.length - 1]
                    if (confirm(removeConfirmText(last.name, last.items.length)))
                      update((inv) => removeLastDrawer(inv, unit.id))
                  }}
                >
                  − Gaveta
                </button>
              </div>
            </article>
          ))}
        </section>

        <aside className="glass list">
          <h2>{searching ? 'Resultados' : 'Todos os itens'}</h2>
          {summaries.length === 0 && (
            <p className="empty">{searching ? 'Nada encontrado.' : 'Nenhum item ainda. Abra uma gaveta para adicionar.'}</p>
          )}
          <ul>
            {summaries.map((s) => (
              <li key={s.name} className={s.total === 0 ? 'zero' : ''}>
                <div className="sum-line">
                  <span className="qty">{s.total}x</span> {s.name}
                </div>
                <div className="chips">
                  {s.locations.map((l, i) => (
                    <button key={i} className="chip" onClick={() => openDrawer(l.drawerId)}>
                      {l.label} · {l.qty}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </main>

      <button
        className="glass add-unit"
        onClick={() => {
          update(addUnit)
          // The new unit is appended at the end of the grid, maybe off-screen: scroll to it.
          requestAnimationFrame(() => unitsRef.current?.scrollTo({ top: unitsRef.current.scrollHeight, behavior: 'smooth' }))
        }}
      >
        <span className="gel green orb" aria-hidden="true">+</span>
        Novo gaveteiro
      </button>
    </div>
  )
}
