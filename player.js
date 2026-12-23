// Le temps écoulé correspond au travail et aux pauses prescrites réellement
// chronométrés. Changer d’étape ne crédite pas le temps sauté.
export function createPlayer(steps, onChange, onFinish) {
  const durations = steps.map((step) => step.seconds * 1000)
  if (!durations.length || durations.some((ms) => !Number.isFinite(ms) || ms <= 0)) {
    throw new RangeError('Durées de séance invalides.')
  }
  const page = globalThis.document
  const signals = createSignals()
  const now = () => Math.round(performance.now())
  let index = 0,
    left = durations[0],
    elapsed = 0,
    last = 0
  let running = false,
    closed = false,
    timer

  function snapshot() {
    return { index, remaining: Math.ceil(left / 1000), running, elapsed: Math.floor(elapsed / 1000) }
  }

  // Le délai ne pilote que le rafraîchissement. On reporte tout retard de
  // l’horloge sur l’étape suivante, y compris si plusieurs se sont écoulées.
  function sync() {
    clearTimeout(timer)
    if (!running) return
    const time = now()
    const delta = time - last
    last = time
    elapsed += delta
    left -= delta
    if (left > 0) return
    while (left <= 0 && index + 1 < durations.length) left += durations[++index]
    signals.beep()
    if (left <= 0) {
      elapsed += left
      left = 0
      destroy()
      onChange(snapshot())
      onFinish(snapshot())
    }
  }

  function update() {
    if (closed) return
    if (running) {
      const delay = Math.min(left % 1000 || 1000, 1000 - (elapsed % 1000))
      timer = setTimeout(() => {
        sync()
        update()
      }, delay)
    }
    onChange(snapshot())
  }

  function play() {
    if (running || closed || page?.hidden) return
    running = true
    signals.start()
    last = now()
    update()
  }

  function pause() {
    if (!running) return
    sync()
    running = false
    signals.release()
    update()
  }

  function go(target) {
    if (closed || !Number.isInteger(target) || !durations[target]) return
    sync()
    if (closed) return
    index = target
    left = durations[target]
    update()
  }

  function whenHidden() {
    if (page.hidden) pause()
  }

  function destroy() {
    if (closed) return
    running = false
    closed = true
    clearTimeout(timer)
    page?.removeEventListener('visibilitychange', whenHidden)
    globalThis.removeEventListener?.('pagehide', pause)
    signals.close()
  }

  page?.addEventListener('visibilitychange', whenHidden)
  globalThis.addEventListener?.('pagehide', pause)
  return { play, pause, go, destroy, snapshot }
}

// Le son et le maintien de l’écran allumé sont facultatifs.
function createSignals() {
  let audio,
    lock,
    request = 0

  async function start() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext
    try {
      if (Context) audio ??= new Context()
      audio?.resume().catch(() => {})
    } catch {
      /* Audio indisponible sur cet appareil. */
    }
    const id = ++request
    try {
      const handle = await globalThis.navigator?.wakeLock?.request('screen')
      if (request === id) lock = handle
      else await handle?.release()
    } catch {
      /* Le navigateur peut refuser le verrouillage. */
    }
  }

  function release() {
    request++
    lock?.release().catch(() => {})
    lock = null
  }

  function beep() {
    if (audio?.state !== 'running') return
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    const t = audio.currentTime
    tone.frequency.value = 740
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.1, t + 0.01)
    gain.gain.linearRampToValueAtTime(0, t + 0.16)
    tone.connect(gain).connect(audio.destination)
    tone.start(t)
    tone.stop(t + 0.16)
  }

  function close() {
    release()
    if (audio) setTimeout(() => audio.close().catch(() => {}), 200)
  }
  return { start, release, beep, close }
}
