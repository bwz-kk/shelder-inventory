import { useEffect, useState } from 'react'
import { seed, type Inventory } from '../../shared/types'
import Overview from './Overview'
import DrawerPage from './DrawerPage'
import Projects from './Projects'
import ProjectPage from './ProjectPage'
import { Tabs, type Tab } from './ui'
import { Background } from './Background'

export type Update = (change: (draft: Inventory) => void) => void

export default function App() {
  const [inventory, setInventory] = useState<Inventory | null>(null)
  const [openDrawerId, setOpenDrawerId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('units')
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)
  const tabs = <Tabs tab={tab} setTab={setTab} />

  const persist = (next: Inventory) =>
    window.api.save(next).then(
      () => setError(''),
      (e: Error) => setError(`Não foi possível salvar: ${e.message}`),
    )

  useEffect(() => {
    window.api.load().then((loaded) => {
      const inv = loaded ?? seed()
      setInventory(inv)
      if (!loaded) persist(inv)
    }, (e: Error) => setError(`Não foi possível abrir os dados: ${e.message}`))
  }, [])

  const update: Update = (change) => {
    const next = structuredClone(inventory!)
    change(next)
    setInventory(next)
    persist(next)
  }

  return (
    <>
      <Background />
      {error && <div className="error-bar">{error}</div>}
      {inventory &&
        (openDrawerId ? (
          <DrawerPage inventory={inventory} drawerId={openDrawerId} update={update} back={() => setOpenDrawerId(null)} />
        ) : openProjectId ? (
          <ProjectPage inventory={inventory} projectId={openProjectId} update={update} back={() => setOpenProjectId(null)} />
        ) : tab === 'projects' ? (
          <Projects inventory={inventory} update={update} tabs={tabs} openProject={setOpenProjectId} />
        ) : (
          <Overview inventory={inventory} update={update} query={query} setQuery={setQuery} openDrawer={setOpenDrawerId} tabs={tabs} />
        ))}
    </>
  )
}
