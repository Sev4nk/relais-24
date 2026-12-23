import { icon as ic } from './icons.js'

const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const asset = (key) => `./assets/movements/${key}`
const playLabel = 'Lire la démonstration'
const pauseLabel = 'Mettre la démonstration en pause'
const targets = {
  squat: 'Quadriceps et fessiers',
  wallPull: 'Dorsaux et arrière des épaules',
  bandPull: 'Trapèzes et arrière des épaules',
  push: 'Pectoraux et triceps',
  rider: 'Quadriceps, fessiers et abdominaux',
  bridge: 'Fessiers et ischio-jambiers',
  slide: 'Abdominaux et obliques',
  squeeze: 'Adducteurs',
  shift: 'Quadriceps, fessiers et adducteurs',
  hinge: 'Fessiers, ischio-jambiers et lombaires',
  neck: 'Muscles profonds du cou',
  grip: 'Fléchisseurs et extenseurs des doigts',
  side: 'Obliques et moyen fessier'
}

export function thumbnail(key) {
  return `<span class="thumb"><img src="${asset(key)}.webp" alt="" width="96" height="64"></span>`
}

export function demo(key, title, reduced = motion?.matches, side) {
  const path = asset(key)
  const mirror = key === 'side' && side === 'left'
  return `<figure class="demo${mirror ? ' mirrored' : ''}">
    <video src="${path}.mp4" poster="${path}.webp" aria-label="Démonstration · ${title}"
      muted loop playsinline disablepictureinpicture disableremoteplayback ${reduced ? 'preload="none"' : 'autoplay'}></video>
    <figcaption>
      <span>${targets[key]}</span>
      <button type="button" class="demo-toggle" aria-label="${playLabel}" title="${playLabel}">${ic('play', 14)}</button>
    </figcaption>
  </figure>`
}

// Les événements du média reflètent aussi une pause automatique du navigateur.
export function bindDemos(dialog) {
  function sync(e) {
    const video = e.target
    if (!video.matches('.demo video')) return
    const button = video.closest('.demo').querySelector('.demo-toggle')
    if (video.error) {
      const pose = new Image()
      pose.alt = video.getAttribute('aria-label')
      pose.src = video.poster
      video.replaceWith(pose)
      button.remove()
      return
    }
    const label = video.paused ? playLabel : pauseLabel
    button.title = label
    button.setAttribute('aria-label', label)
    button.innerHTML = ic(video.paused ? 'play' : 'pause', 14)
  }
  for (const event of ['play', 'pause', 'error']) dialog.addEventListener(event, sync, true)
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('.demo-toggle')
    if (!button) return
    const video = button.closest('.demo').querySelector('video')
    if (video.paused) video.play().catch(() => video.pause())
    else video.pause()
  })
  motion?.addEventListener('change', (e) => {
    if (e.matches) dialog.querySelector('.demo video')?.pause()
  })
}
