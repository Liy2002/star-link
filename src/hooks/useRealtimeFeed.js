import { useEffect, useState } from 'react'

export function useRealtimeFeed() {
  const [state, setState] = useState({ mode: 'connecting', frames: 0, latency: 24 })

  useEffect(() => {
    const url = import.meta.env.VITE_WS_URL
    let socket
    let timer

    const startSimulation = () => {
      setState((current) => ({ ...current, mode: 'simulation' }))
      timer = window.setInterval(() => {
        setState((current) => ({
          mode: 'simulation',
          frames: current.frames + 1,
          latency: 18 + Math.floor(Math.random() * 14),
        }))
      }, 250)
    }

    if (!url) {
      startSimulation()
      return () => window.clearInterval(timer)
    }

    try {
      socket = new WebSocket(url)
      socket.onopen = () => setState((current) => ({ ...current, mode: 'live' }))
      socket.onmessage = () =>
        setState((current) => ({ ...current, frames: current.frames + 1 }))
      socket.onerror = () => {
        socket?.close()
        startSimulation()
      }
    } catch {
      startSimulation()
    }

    return () => {
      socket?.close()
      window.clearInterval(timer)
    }
  }, [])

  return state
}
