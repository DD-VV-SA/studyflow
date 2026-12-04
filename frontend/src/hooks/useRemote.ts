// Загрузка данных с сервера для экрана: data, loading, error и reload.
// loading вычисляется, а не хранится: результат считается актуальным, только если он получен
// для текущих params и текущей версии. Так нет setState прямо в эффекте и нет гонки ответов.
import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'

interface Result<P, T> {
  params: P
  version: number
  data?: T
  error: string | null
}

export interface Remote<T> {
  data: T | undefined
  loading: boolean
  error: string | null
  reload: () => void
}

/** fetcher должен быть стабильным (объявлен вне компонента), params — меняться через setState. */
export function useRemote<P, T>(fetcher: (params: P) => Promise<T>, params: P): Remote<T> {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<Result<P, T> | null>(null)

  useEffect(() => {
    let active = true // ответ на устаревший запрос игнорируем
    fetcher(params).then(
      (data) => active && setResult({ params, version, data, error: null }),
      (error: unknown) => active && setResult({ params, version, error: errorMessage(error) }),
    )
    return () => {
      active = false
    }
  }, [fetcher, params, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const loading = result === null || result.params !== params || result.version !== version
  return { data: result?.data, loading, error: loading ? null : (result?.error ?? null), reload }
}
