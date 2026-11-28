import { useEffect, useState } from 'react'
import { seed, type Data } from '../../shared/types'
import Overview from './Overview'
import DrawerPage from './DrawerPage'
import { Background } from './Background'

export type Update = (change: (draft: Data) => void) => void

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  const persist = (next: Data) =>
    window.api.save(next).then(
      () => setError(''),
      (e: Error) => setError(`Não foi possível salvar: ${e.message}`),
    )

  useEffect(() => {
    window.api.load().then((loaded) => {
      const d = loaded ?? seed()
      setData(d)
      if (!loaded) persist(d)
    })
  }, [])

  const update: Update = (change) => {
    const next = structuredClone(data!)
    change(next)
    setData(next)
    persist(next)
  }

  return (
    <>
      <Background />
      {error && <div className="error-bar">{error}</div>}
      {data &&
        (openId ? (
          <DrawerPage data={data} gavetaId={openId} update={update} back={() => setOpenId(null)} />
        ) : (
          <Overview data={data} update={update} query={query} setQuery={setQuery} open={setOpenId} />
        ))}
    </>
  )
}
