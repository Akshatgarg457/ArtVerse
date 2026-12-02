/**
 * Storage service — multipart file uploads.
 *
 * POST /storage/upload/avatar    → { url, type }
 * POST /storage/upload/product   → { url, type }
 * POST /storage/upload/design    → { url, type }
 */
import api from './api.js'

async function upload(endpoint, file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post(endpoint, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data.url
}

export const storageService = {
  uploadAvatar:  (file) => upload('/storage/upload/avatar',  file),
  uploadProduct: (file) => upload('/storage/upload/product', file),
  uploadDesign:  (file) => upload('/storage/upload/design',  file),
}
