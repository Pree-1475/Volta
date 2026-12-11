import { api } from '../api/client'

/** An image in the library, exactly as the API sends it. */
export interface MediaItem {
  id: string
  filename: string
  width: number
  height: number
  bytes: number
  altDefault: string
  thumbUrl: string
  url: string
}

export interface MediaPage { items: MediaItem[]; total: number }

export const mediaPath = (search: string, limit: number) => `/media?limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ''}`

export const fetchMedia = (search: string, limit: number) => api<MediaPage>(mediaPath(search, limit))

export function uploadMedia(file: File) {
  const body = new FormData()
  body.append('file', file)
  return api<MediaItem>('/media', { method: 'POST', body })
}

export const fileSize = (bytes: number) => (bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)
