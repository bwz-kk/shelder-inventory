import { sumByName } from '../../shared/aggregate'
import { addDrawer, addUnit, countItems, removeLastDrawer, removeUnit as removeUnitFrom } from '../../shared/model'
import { findGaveteiro, removeConfirmText, type Data } from '../../shared/types'
import type { Update } from './App'
import { Icon, IconButton, InlineEdit } from './ui'

type Props = { data: Data; update: Update; query: string; setQuery: (q: string) => void; open: (gavetaId: string) => void }

export default function Overview({ data, update, query, setQuery, open }: Props) {
  const summaries = sumByName(data, query)
  const searching = query.trim() !== ''
  const hits = new Set(searching ? summaries.flatMap((s) => s.locations.map((l) => l.gavetaId)) : [])

  const removeUnit = (id: string) => {
    const unit = findGaveteiro(data, id)
    const msg = removeConfirmText(unit.name, countItems(unit))
    if (confirm(msg)) update((d) => removeUnitFrom(d, id))
  }

  return (
    <div className="page">
      <header className="glass topbar">
        <h1 className="title">Inventário de Gavetas Infinitas 2000</h1>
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
        <section className="units">
          {data.gaveteiros.map((unit) => (
            <article key={unit.id} className="glass unit">
              <header className="unit-head">
                <InlineEdit
                  value={unit.name}
                  onSave={(name) => update((d) => void (findGaveteiro(d, unit.id).name = name))}
                >
                  <h2>{unit.name}</h2>
                </InlineEdit>
                <IconButton icon="trash" title="Remover gaveteiro" tone="red" onClick={() => removeUnit(unit.id)} />
              </header>

              <div className="stack">
                <div className="stack-top" />
                {unit.gavetas.map((g) => (
                  <button key={g.id} className={`drawer ${hits.has(g.id) ? 'hit' : ''}`} onClick={() => open(g.id)}>
                    <span className="drawer-name">{g.name}</span>
                    <span className="handle" />
                    <span className="badge">
                      {g.items.length} {g.items.length === 1 ? 'item' : 'itens'}
                    </span>
                  </button>
                ))}
                {unit.gavetas.length === 0 && <p className="empty light">Sem gavetas</p>}
              </div>
              <div className="wheels">
                <span />
                <span />
              </div>

              <div className="row">
                <button
                  className="gel green"
                  onClick={() => update((d) => addDrawer(d, unit.id))}
                >
                  + Gaveta
                </button>
                <button
                  className="gel red"
                  disabled={unit.gavetas.length === 0}
                  onClick={() => {
                    const last = unit.gavetas[unit.gavetas.length - 1]
                    if (confirm(removeConfirmText(last.name, last.items.length)))
                      update((d) => removeLastDrawer(d, unit.id))
                  }}
                >
                  − Gaveta
                </button>
              </div>
            </article>
          ))}

          <button
            className="glass add-unit"
            onClick={() => update(addUnit)}
          >
            <span className="gel green orb big">+</span>
            Novo gaveteiro
          </button>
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
                    <button key={i} className="chip" onClick={() => open(l.gavetaId)}>
                      {l.label} · {l.qty}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </div>
  )
}
