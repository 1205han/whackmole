import { useEffect, useEffectEvent, useReducer, useState } from 'react'
import { ready, updateRound, type Difficulty } from './round'
import { playHit } from './audio'

const storageKey = 'mole-patrol:'
type Records = Record<Difficulty, number>

function readLocal(key: string) {
  try { return window.localStorage.getItem(storageKey + key) } catch { return null }
}

function writeLocal(key: string, value: string) {
  try { window.localStorage.setItem(storageKey + key, value) } catch { /* Storage can be disabled. */ }
}

function readRecords(): Records {
  const record = (mode: Difficulty) => {
    const value = Number(readLocal(`best:${mode}`))
    return Number.isSafeInteger(value) && value > 0 ? value : 0
  }
  return { easy: record('easy'), classic: record('classic'), fast: record('fast') }
}

export function useRound() {
  const [round, dispatch] = useReducer(updateRound, 'classic', ready)
  const [records, setRecords] = useState(readRecords)
  const [sound, setSound] = useState(() => readLocal('sound') !== 'off')
  const { phase, hit } = round

  useEffect(() => {
    if (phase !== 'playing') return
    const tick = () => dispatch({ type: 'tick', now: performance.now(), holeRoll: Math.random(), goldRoll: Math.random() })
    const onVisibility = () => {
      if (document.hidden) dispatch({ type: 'pause', now: performance.now() })
    }
    document.addEventListener('visibilitychange', onVisibility)
    onVisibility()
    tick()
    const timer = window.setInterval(tick, 33)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing') return
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
      if (!event.defaultPrevented && event.key === 'Escape') {
        dispatch({ type: 'pause', now: performance.now() })
      } else if (!event.defaultPrevented && /^[1-9]$/.test(event.key)) {
        event.preventDefault()
        dispatch({ type: 'hit', now: performance.now(), hole: Number(event.key) - 1 })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [phase])

  const { difficulty, score } = round
  const savedBest = records[difficulty]
  useEffect(() => {
    if (phase !== 'finished' || score <= savedBest) return
    writeLocal(`best:${difficulty}`, String(score))
    setRecords(previous => ({ ...previous, [difficulty]: score }))
  }, [phase, difficulty, score, savedBest])

  const playHitSound = useEffectEvent((gold: boolean) => { if (sound) playHit(gold) })
  useEffect(() => {
    if (hit) playHitSound(hit.gold)
  }, [hit])

  useEffect(() => {
    writeLocal('sound', sound ? 'on' : 'off')
  }, [sound])

  return { round, dispatch, sound, setSound, best: savedBest }
}
