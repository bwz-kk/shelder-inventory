import { useEffect, useState } from 'react'
import { seed, type Inventory } from '../../shared/types'
import Overview from './Overview'
import DrawerPage from './DrawerPage'
import { Background } from './Background'

export type Update = (change: (draft: Inventory) => void) => void

export default function App() {
  const [inventory, setInventory] = useState<Inventory | null>(null)
  const [openDrawerId, setOpenDrawerId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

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
    })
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
        ) : (
          <Overview inventory={inventory} update={update} query={query} setQuery={setQuery} openDrawer={setOpenDrawerId} />
        ))}
    </>
  )
}
