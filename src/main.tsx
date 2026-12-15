import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import { ArrowUpRight, CircleHelp, Gauge, Github, Keyboard, Mouse, Pause, Play, RotateCcw, Sparkles, Target, Timer, Trophy, Volume2, VolumeX } from 'lucide-react'
import { useId, type CSSProperties } from 'react'
import { enableAudio } from './audio'
import { difficulties, HOLE_COUNT, ROUND_MS, type Difficulty, type Round } from './round'
import { useRound } from './useRound'
import molePicture from './art/mole.png'
import goldPicture from './art/gold.png'
import './style.css'

const source = 'https://github.com/1205han/whackmole'
const holeNumbers = Array.from({ length: HOLE_COUNT }, (_, index) => index + 1)
const labels = { ready: '准备就绪', playing: '进行中', paused: '已暂停', finished: '本局结束' }
const format = (number: number) => String(number).padStart(2, '0')

function Board({ round, onHit }: { round: Round; onHit: (hole: number) => void }) {
  const { phase, target, hit, score } = round
  return (
    <section className="board" aria-label="游戏棋盘">
      <div className="meadow">
        <div className="board-status" role="status"><span className={`status-dot ${phase}`} />{labels[phase]}</div>
        <div className="holes" aria-label="九宫格地鼠洞">
          {holeNumbers.map((number, index) => {
            const preview = phase === 'ready' && index === 4
            const active = phase === 'playing' && target?.hole === index
            const gold = active && target.gold
            const scored = hit?.hole === index
            return (
              <button
                className={`hole${active ? ' occupied' : ''}`}
                key={number}
                type="button"
                aria-label={`${number} 号洞${active ? (gold ? '，金色地鼠' : '，地鼠') : ''}`}
                aria-keyshortcuts={String(number)}
                disabled={phase !== 'playing'}
                onClick={() => onHit(index)}
              >
                <span className="hole-back" aria-hidden="true" />
                <span className="sprite-window" aria-hidden="true">
                  {(active || preview) && (
                    <img key={preview ? 'preview' : round.appearances} className={preview ? 'mole preview' : 'mole pop'} src={gold ? goldPicture : molePicture} alt="" draggable="false" />
                  )}
                </span>
                <span className="hole-front" aria-hidden="true" />
                <span className="hole-number" aria-hidden="true">{number}</span>
                {scored && <span key={hit.id} className="hit" aria-hidden="true">+{hit.points}</span>}
              </button>
            )
          })}
        </div>
        {(phase === 'paused' || phase === 'finished') && (
          <div className="round-overlay">
            <div className="round-result">
              {phase === 'finished' ? <Trophy aria-hidden="true" /> : <Pause aria-hidden="true" />}
              <h2>{phase === 'finished' ? '时间到！' : '游戏已暂停'}</h2>
              <p>{phase === 'finished' ? `本局得分 ${score} 分` : '点击「继续游戏」回到比赛。'}</p>
            </div>
          </div>
        )}
      </div>
      <div className="board-legend">
        <span><span className="legend-dot normal" />普通地鼠 <b>+1</b></span>
        <span><span className="legend-dot gold" />金色地鼠 <b>+3</b></span>
      </div>
    </section>
  )
}

function Scoreboard({ round, best }: { round: Round; best: number }) {
  const timeId = useId()
  const { score, seconds, phase } = round
  const late = seconds <= 5
  return (
    <section className="panel scoreboard" aria-labelledby="score-heading">
      <h2 id="score-heading"><Gauge size={19} aria-hidden="true" /> 本局战绩</h2>
      <div className="scores">
        <div className="score-tile current">
          <span><Target size={15} aria-hidden="true" /> 当前得分</span>
          <strong>{format(score)}</strong>
        </div>
        <div className="score-tile record">
          <span><Trophy size={15} aria-hidden="true" /> 最高分</span>
          <strong>{format(best)}</strong>
        </div>
      </div>
      <div className={`timer ${phase}${late ? ' late' : ''}`}>
        <div className="timer-label"><span id={timeId}><Timer size={17} aria-hidden="true" /> 剩余时间</span><strong>00:{format(seconds)}</strong></div>
        <div className="time-track" role="progressbar" aria-labelledby={timeId} aria-valuemin={0} aria-valuemax={ROUND_MS / 1000} aria-valuenow={seconds}>
          <div className="time-fill" style={{ '--remaining': seconds / (ROUND_MS / 1000) } as CSSProperties} />
        </div>
      </div>
    </section>
  )
}

function App() {
  const { round, dispatch, sound, setSound, best } = useRound()
  const { phase, difficulty } = round
  const locked = phase === 'playing' || phase === 'paused'
  const gameButton = { ready: '开始游戏', playing: '暂停游戏', paused: '继续游戏', finished: '再玩一次' }[phase]
  const GameIcon = { ready: Play, playing: Pause, paused: Play, finished: RotateCcw }[phase]

  function changePhase() {
    if (sound) enableAudio()
    const type = { ready: 'start', playing: 'pause', paused: 'resume', finished: 'start' } as const
    dispatch({ type: type[phase], now: performance.now() })
  }

  function toggleSound() {
    if (!sound) enableAudio()
    setSound(!sound)
  }

  return (
    <>
      <header className="header">
        <div className="shell masthead">
          <div className="brand"><span className="brand-mark"><img src={molePicture} alt="" /></span><span>Mole Patrol</span></div>
          <div className="utilities">
            <button className="utility sound" type="button" onClick={toggleSound} aria-label="游戏音效" aria-pressed={sound}>
              {sound ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}<span>音效{sound ? '开' : '关'}</span>
            </button>
            <a className="utility source" href={source} target="_blank" rel="noreferrer" aria-label="在 GitHub 查看项目源码"><Github size={18} aria-hidden="true" /><span>GitHub</span><ArrowUpRight size={14} aria-hidden="true" /></a>
          </div>
        </div>
      </header>
      <main className="shell">
        <div className="intro">
          <h1>打地鼠<span>！</span></h1>
          <p>30 秒内敲中尽可能多的地鼠，挑战你的最高分。</p>
        </div>
        <div className="game-layout">
          <Scoreboard round={round} best={best} />
          <Board round={round} onHit={hole => dispatch({ type: 'hit', hole, now: performance.now() })} />
          <section className="panel settings" aria-labelledby="settings-heading">
            <h2 id="settings-heading"><Sparkles size={18} aria-hidden="true" /> 游戏难度</h2>
            <fieldset className="levels" aria-label="游戏难度" disabled={locked}>
              {(Object.keys(difficulties) as Difficulty[]).map(mode => (
                <label key={mode}>
                  <input type="radio" name="difficulty" value={mode} checked={difficulty === mode} onChange={() => dispatch({ type: 'difficulty', difficulty: mode })} />
                  <span>{difficulties[mode].label}</span>
                </label>
              ))}
            </fieldset>
            <button className="play-button" type="button" onClick={changePhase}><GameIcon size={19} aria-hidden="true" />{gameButton}</button>
          </section>
          <section className="guide" aria-labelledby="guide-heading">
            <h2 id="guide-heading"><CircleHelp size={18} aria-hidden="true" /> 操作指南</h2>
            <p><Mouse size={17} aria-hidden="true" /><span>点击或轻触探出头的地鼠</span></p>
            <p><Keyboard size={17} aria-hidden="true" /><span>按 <kbd>1</kbd>–<kbd>9</kbd> 敲击，<kbd>Esc</kbd> 暂停</span></p>
          </section>
        </div>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
