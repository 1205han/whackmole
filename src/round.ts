export const ROUND_MS = 30_000
export const HOLE_COUNT = 9

export const difficulties = {
  easy: { label: '轻松', exposure: 1350, gap: 320 },
  classic: { label: '经典', exposure: 1000, gap: 240 },
  fast: { label: '极速', exposure: 650, gap: 150 },
} as const

export type Difficulty = keyof typeof difficulties
type Phase = 'ready' | 'playing' | 'paused' | 'finished'
type Target = { hole: number; gold: boolean }
type Hit = Target & { id: number; points: number }

export type Round = {
  phase: Phase
  difficulty: Difficulty
  score: number
  seconds: number
  endsAt: number
  nextAt: number
  pausedAt: number
  lastHole: number
  appearances: number
  target: Target | null
  hit: Hit | null
}

export function ready(difficulty: Difficulty): Round {
  return {
    phase: 'ready', difficulty, score: 0, seconds: ROUND_MS / 1000,
    endsAt: 0, nextAt: 0, pausedAt: 0, lastHole: -1,
    appearances: 0, target: null, hit: null,
  }
}

type Tick = { type: 'tick'; now: number; holeRoll: number; goldRoll: number }
export type Action = Tick
  | { type: 'difficulty'; difficulty: Difficulty }
  | { type: 'start' | 'pause' | 'resume'; now: number }
  | { type: 'hit'; now: number; hole: number }

function finish(state: Round): Round {
  return { ...state, phase: 'finished', seconds: 0, target: null, hit: null }
}

function advance(state: Round, tick: Tick): Round {
  if (state.phase !== 'playing') return state
  if (tick.now >= state.endsAt) return finish(state)

  const seconds = Math.ceil((state.endsAt - tick.now) / 1000)
  if (tick.now < state.nextAt) return seconds === state.seconds ? state : { ...state, seconds }

  const { exposure, gap } = difficulties[state.difficulty]
  if (state.target) return { ...state, seconds, target: null, nextAt: tick.now + gap }

  const choices = state.lastHole < 0 ? HOLE_COUNT : HOLE_COUNT - 1
  const choice = Math.floor(tick.holeRoll * choices)
  const hole = state.lastHole >= 0 && choice >= state.lastHole ? choice + 1 : choice
  const gold = state.appearances >= 2 && tick.goldRoll < 0.19
  return {
    ...state, seconds, nextAt: tick.now + exposure, lastHole: hole,
    appearances: state.appearances + 1, target: { hole, gold },
  }
}

export function updateRound(state: Round, action: Action): Round {
  switch (action.type) {
    case 'tick':
      return advance(state, action)
    case 'difficulty':
      return state.phase === 'ready' || state.phase === 'finished' ? ready(action.difficulty) : state
    case 'start':
      if (state.phase !== 'ready' && state.phase !== 'finished') return state
      return { ...ready(state.difficulty), phase: 'playing', endsAt: action.now + ROUND_MS, nextAt: action.now }
    case 'pause':
      if (state.phase !== 'playing') return state
      if (action.now >= state.endsAt) return finish(state)
      return { ...state, phase: 'paused', pausedAt: action.now, hit: null }
    case 'resume': {
      if (state.phase !== 'paused') return state
      const pauseLength = action.now - state.pausedAt
      return { ...state, phase: 'playing', endsAt: state.endsAt + pauseLength, nextAt: state.nextAt + pauseLength }
    }
    case 'hit': {
      if (state.phase !== 'playing') return state
      if (action.now >= state.endsAt) return finish(state)
      if (state.target?.hole !== action.hole || action.now >= state.nextAt) return state
      const points = state.target.gold ? 3 : 1
      return {
        ...state, score: state.score + points, target: null,
        nextAt: action.now + difficulties[state.difficulty].gap,
        hit: { ...state.target, id: state.appearances, points },
      }
    }
  }
}
