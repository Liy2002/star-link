import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
})

export const monitoringApi = {
  satellites: () => api.get('/monitoring/satellites'),
  terminals: () => api.get('/monitoring/terminals'),
  spectrum: (start = 10.7, end = 12.7) =>
    api.get('/monitoring/spectrum', { params: { start, end } }),
}
