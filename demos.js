import { icon as ic } from './icons.js'

// Lecteurs officiels. Les repères précisent les adaptations par rapport au film.
export const videos = {
  squat: ['d_xB-41ieqw', 'Commence par une petite flexion. Reste sur tes talons sans décoller les orteils.'],
  wallPull: ['QBDuvmPFFOU', 'Le film montre un côté. Dans le circuit, presse les deux coudes en même temps.'],
  bandPull: [
    'pASXdGKh-nc',
    'Prends une bande légère. Garde les mains à hauteur de poitrine et le retour lent.',
    'OPEX Fitness'
  ],
  push: ['w8in7tdjsaY', 'Le corps reste aligné pendant toute la flexion.'],
  rider: [
    'NpKJwz27-JU',
    'Repère la légère flexion du quart de squat. Pour le pilotage, tiens cette position, buste un peu incliné et mains relâchées.'
  ],
  bridge: ['fK_xUE3OKIE', 'Monte le bassin sans cambrer ni prendre appui sur la nuque.'],
  slide: [
    'vGCAzFvA8ik',
    'Observe le talon qui glisse. Pour cette version débutant, laisse les deux bras au sol et alterne les jambes.',
    null,
    10
  ],
  squeeze: ['gzg7d4uXM8Y', 'Un pull plié remplace le ballon entre tes genoux. Serre doucement.'],
  shift: [
    'zic8EezO6pM',
    'Observe le déplacement du bassin. Dans le circuit, reviens au centre et alterne les côtés sans tenir l’étirement.'
  ],
  hinge: [
    'e3bJ56AgCss',
    'Recule les hanches en gardant la nuque dans le prolongement du dos.',
    'Simon Wallgren'
  ],
  neck: ['VYcifC6BFgc', 'Recule le menton très doucement sans baisser le regard.'],
  grip: ['VwOnCTk8Y4g', 'Le film montre une main. Ouvre et ferme les deux ensemble sans serrer fort.'],
  side: ['UurF0EhHFLg', 'Garde les genoux pliés. Change de côté seulement après la pause.']
}
export function thumbnail(key) {
  const [id] = videos[key]
  return `<span class="thumb"><img loading="lazy" referrerpolicy="no-referrer" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" width="96" height="62"><span>${ic('play', 11)}</span></span>`
}
export function demo(key, title) {
  const [id, cue, source, start = 0] = videos[key]
  const auto = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1
  const url =
    'https://www.youtube-nocookie.com/embed/' +
    id +
    '?playsinline=1&hl=fr&cc_lang_pref=fr&rel=0&loop=1&playlist=' +
    id +
    '&mute=1&autoplay=' +
    auto +
    '&start=' +
    start
  return `<div class="demo">
    ${
      navigator.onLine
        ? `<iframe title="Démonstration · ${title}" src="${url}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
        : '<small>La vidéo nécessite une connexion. Les consignes restent disponibles ci-dessous.</small>'
    }
    <div><small>${source || 'Rehab My Patient'}</small><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=${id}&t=${start}s">Ouvrir sur YouTube</a></div>
    <p>${cue}</p>
  </div>`
}
