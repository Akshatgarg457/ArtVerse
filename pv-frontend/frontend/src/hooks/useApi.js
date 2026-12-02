/**
 * useApi(fetchFn, deps)
 *
 * Runs `fetchFn()` once on mount and again when `deps` change.
 * Returns { data, loading, error, reload }.
 *
 * fetchFn may return null/undefined to skip the fetch (useful when a required
 * parameter is not yet available).
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export function useApi(fetchFn, deps) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const mountedRef = useRef(true)
  const runRef     = useRef(0)

  const execute = useCallback(async () => {
    const run = ++runRef.current
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFn()
      if (!mountedRef.current || run !== runRef.current) return
      setData(result ?? null)
    } catch (e) {
      if (!mountedRef.current || run !== runRef.current) return
      setError(e.userMessage ?? e.message ?? 'An error occurred.')
    } finally {
      if (mountedRef.current && run === runRef.current) setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    mountedRef.current = true
    execute()
    return () => { mountedRef.current = false }
  }, [execute])

  return { data, loading, error, reload: execute }
}
