import { useState, useEffect, useRef } from 'react'

export default function usePolling(url, intervalMs = 2000) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const urlRef                = useRef(url)
  urlRef.current              = url

  useEffect(() => {
    let cancelled = false

    async function poll() {
      try {
        const res  = await fetch(urlRef.current)
        const json = await res.json()
        if (!cancelled) { setData(json); setLoading(false); setError(null) }
      } catch (e) {
        if (!cancelled) { setError(e.message); setLoading(false) }
      }
    }

    poll()
    const id = setInterval(poll, intervalMs)
    return () => { cancelled = true; clearInterval(id) }
  }, [intervalMs])

  return { data, loading, error }
}
