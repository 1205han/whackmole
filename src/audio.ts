let context: AudioContext | undefined

export function enableAudio() {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    // The game also works in browsers without Web Audio.
  }
}

export function playHit(gold: boolean) {
  if (!context || context.state !== 'running') return
  const oscillator = context.createOscillator()
  const volume = context.createGain()
  const now = context.currentTime
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(gold ? 580 : 330, now)
  oscillator.frequency.exponentialRampToValueAtTime(gold ? 980 : 530, now + 0.09)
  volume.gain.setValueAtTime(0.16, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
  oscillator.connect(volume).connect(context.destination)
  oscillator.onended = () => { oscillator.disconnect(); volume.disconnect() }
  oscillator.start(now)
  oscillator.stop(now + 0.17)
}
