import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { MediaItem } from './media'

/** Thumbnail URLs for the given media ids (fetched together, however large the library is). */
export function useThumbs(ids: Array<string | null | undefined>) {
  const wanted = [...new Set(ids.filter((x): x is string => !!x))].sort()
  const { data } = useQuery({
    queryKey: ['media-thumbs', wanted.join(',')],
    queryFn: () => api<{ items: MediaItem[] }>(`/media?limit=100&ids=${wanted.join(',')}`),
    enabled: wanted.length > 0,
  })
  return new Map((data?.items ?? []).map((m) => [m.id, m.thumbUrl]))
}
