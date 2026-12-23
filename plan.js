import { strength } from './training.js'

// La VMA est en km/h, le pourcentage en points (70 pour 70 %).
export function pace(vma, percent) {
  const seconds = Math.round(360000 / (vma * percent))
  return Math.floor(seconds / 60) + '′' + String(seconds % 60).padStart(2, '0') + '″'
}

function target(vma, low, high) {
  return `${low}–${high} % VMA · ${pace(vma, low)} à ${pace(vma, high)}/km`
}

function step(type, minutes, title, dose, how, tip, why) {
  return { type, seconds: minutes * 60, title, dose, how, tip, why }
}

function warm(minutes) {
  return step(
    'warm',
    minutes,
    'Échauffement',
    'Effort 1–2/10',
    'Marche une minute, puis trottine en accélérant très progressivement.',
    'Tu dois pouvoir parler sans effort. Si tes jambes restent lourdes, garde la sortie facile.',
    'Le cœur et les muscles s’adaptent progressivement à l’effort.'
  )
}

function cool(minutes) {
  return step(
    'cool',
    minutes,
    'Retour au calme',
    'Effort 1–2/10',
    'Ralentis en trottinant, puis marche les deux dernières minutes.',
    'Note le temps réellement couru ou marché et ton effort global sur 10.',
    'La respiration et la fréquence cardiaque redescendent progressivement.'
  )
}

function easyRun(vma, kind, minutes, taper) {
  const optional = taper && kind === 'long'
  const [title, summary, why] = optional
    ? ['Décrassage', 'Facultatif', 'Bouger un peu avant la course tout en gardant de la fraîcheur.']
    : {
        easy: [
          'Footing',
          'Endurance facile',
          'Développer ton endurance tout en laissant les muscles récupérer du renforcement.'
        ],
        quality: [
          'Footing léger',
          'Souffle facile',
          'Conserver le rythme des trois sorties en limitant la fatigue musculaire.'
        ],
        long: [
          'Sortie longue',
          'Allure régulière',
          'Tenir un effort régulier et garder les épaules et les mains détendues, même en fin de relais.'
        ]
      }[kind]
  const start = minutes >= 30 ? 10 : 5
  const body = step(
    'work',
    minutes - start - 5,
    'Endurance facile',
    target(vma, 60, 70),
    'Cours à 2–3/10. Tu dois pouvoir dire plusieurs phrases entières sans reprendre ton souffle.',
    'La respiration prime sur l’allure. Ralentis en côte ou par forte chaleur, quitte à marcher.',
    'Accumuler des minutes à faible effort construit ta base aérobie.'
  )
  const advice = optional
    ? 'Repose-toi en cas de déplacement, de roulage ou de fatigue. Ne rattrape pas cette sortie.'
    : 'Effort 2–3/10. Garde des appuis légers. Après un gros roulage ou une mauvaise nuit, raccourcis ou repose-toi.'
  return { title, summary, seconds: minutes * 60, why, advice, steps: [warm(start), body, cool(5)] }
}

// Chaque paire donne un nombre de fractions et leur durée en minutes.
// On conserve toujours au moins 10 min d’échauffement et 5 min de retour au calme.
function timedBlock([count, work]) {
  const pause = work === 1 ? 1 : 2
  return { count, work, pause, length: count * work + (count - 1) * pause }
}

const tempo = [
  [3, 1],
  [3, 2],
  [3, 3],
  [4, 3],
  [3, 4],
  [3, 5],
  [4, 4],
  [3, 6],
  [4, 5]
].map(timedBlock)
const faster = [
  [3, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [4, 3],
  [5, 3],
  [4, 4],
  [6, 3]
].map(timedBlock)

function intervals({ vma, focus }, number, minutes) {
  const fast = focus === 'cardio' && number >= 9
  const table = fast ? faster : tempo
  const active = number - Math.floor(number / 4) // Les semaines de récupération ne font pas avancer les paliers.
  const ceiling = focus === 'strength' ? 4 : table.length - 1
  const index = Math.min(ceiling, fast ? active - 5 : active - 2)
  const { count, work, length, pause } = table
    .slice(0, index + 1)
    .findLast((item) => item.length <= minutes - 15 && item.count * item.work <= minutes / 2)

  const title = fast ? 'Fractionné' : 'Tempo'
  const dose = fast ? target(vma, 80, 85) : target(vma, 75, 80)
  const effort = fast ? '6–7/10, quelques mots à la fois' : '5–6/10, phrases courtes'
  const summary = `${count} × ${work} min`
  const why = fast
    ? 'Répéter des efforts soutenus et retrouver ton souffle entre deux accélérations.'
    : 'Stabiliser ta respiration à un rythme soutenu pour mieux enchaîner les efforts en relais.'
  const advice = `Effort ${effort}. Si tu es fatigué ou si tu roules sur piste cette semaine, remplace les blocs par du footing facile.`
  const start = Math.min(15, minutes - length - 5)
  const finish = Math.min(10, minutes - length - start)
  const steps = [warm(start)]
  const extra = minutes - start - length - finish
  if (extra) {
    steps.push(
      step(
        'work',
        extra,
        'Mise en rythme',
        target(vma, 60, 70),
        'Cours facilement à 2–3/10, en gardant une respiration régulière.',
        'Tu dois pouvoir parler normalement avant la première accélération.',
        'Ce temps facile complète le volume sans ajouter de fractions intenses.'
      )
    )
  }
  for (let i = 1; i <= count; i++) {
    steps.push(
      step(
        'work',
        work,
        `${title} ${i}/${count}`,
        dose,
        `Accélère en douceur sur terrain plat. Vise ${effort}.`,
        'Garde la même allure sur chaque bloc. Si tu dépasses l’effort cible, finis en footing facile.',
        why
      )
    )
    if (i < count) {
      steps.push(
        step(
          'rest',
          pause,
          'Récupération',
          'Effort 1–2/10',
          'Trottine très lentement ou marche. Relâche les épaules et desserre les poings.',
          'Si tu ne peux pas parler normalement à la fin de la pause, termine la séance à allure facile.',
          'Reprendre ton souffle permet de repartir sans dégrader ta foulée.'
        )
      )
    }
  }
  steps.push(cool(finish))
  return { title, summary, seconds: minutes * 60, why, advice, steps }
}

function guidance({ focus, mode }, number, reduced, taper, slot, sessions) {
  if (taper)
    return [
      'Affûtage',
      'Les séances raccourcissent avant la course. Privilégie le sommeil et le repos dès les premiers essais.'
    ]
  if (reduced)
    return [
      'Récupération',
      'Le volume baisse pour assimiler les efforts. Compare ton ressenti à allure égale sur le même parcours.'
    ]
  if (number === 1)
    return [
      'Apprentissage',
      'Garde les sorties faciles pour apprendre les gestes. Note ton effort sur un parcours que tu pourras refaire.'
    ]
  if (number === 2)
    return [
      'Apprentissage',
      'Garde le même rythme de course pour te concentrer sur le contrôle de chaque mouvement.'
    ]
  if (mode === 'base')
    return [
      'Endurance',
      [
        'Reprends le dernier palier de renforcement si tes muscles ont récupéré. Les deux sorties restent faciles.',
        'Conserve une foulée souple pour pouvoir travailler la précision des appuis pendant le renforcement.',
        'En fin de sortie longue, vérifie que tu peux encore parler normalement. Si besoin, ralentis.'
      ][slot]
    ]
  if (number === 3)
    return [
      'Endurance',
      'De courts blocs à allure soutenue t’apprennent à accélérer puis à retrouver un souffle facile.'
    ]
  if (focus === 'strength')
    return [
      'Renforcement',
      [
        'Le volume de course reste modéré pour travailler les appuis et le gainage avec précision.',
        'Garde la même résistance pour consolider tes gestes. Répète le palier précédent si la posture se dégrade.',
        'Évalue ta marge à la fin de chaque série. Tu dois pouvoir faire encore trois répétitions propres.'
      ][slot]
    ]
  const blocks = sessions.find((s) => s.kind === 'quality').summary
  if (focus === 'cardio' && number >= 9)
    return [
      'Fractionné',
      [
        'Les fractions plus vives entraînent la récupération entre les efforts. Reste sous contrôle jusqu’à la dernière.',
        `Sur les ${blocks}, retrouve un souffle calme à chaque pause pour repartir avec la même foulée.`,
        'La régularité des fractions prime sur la vitesse. Termine sans accélération finale.'
      ][slot]
    ]
  if (number <= 7)
    return [
      'Construction',
      `Les blocs de ${blocks} développent ton endurance. Garde les autres sorties faciles pour récupérer.`
    ]
  return [
    'Relais',
    [
      `Gère les ${blocks} comme des relais. Pars avec de la marge pour finir au même rythme.`,
      'En fin de sortie longue, vérifie que tes mains et tes épaules restent relâchées malgré la fatigue.',
      'Après chaque bloc, observe ton souffle. Note si le temps de récupération suffit pour reparler normalement.'
    ][slot]
  ]
}

function buildWeek(profile, number) {
  const { mode, weekly, vma, band, focus } = profile
  const block = Math.floor((number - 1) / 4)
  const slot = (number - 1) % 4
  const last = number === profile.weeks
  const taper = last && Boolean(profile.race)
  const reduced = slot === 3 || last
  const light = mode === 'light'

  // Après un allègement, on reprend au dernier palier acquis. Un seul renfo
  // hebdomadaire fait progresser deux fois plus lentement.
  const stage = Math.min(12, block * 2 + slot + 1)
  const eased = reduced ? Math.max(1, Math.min(11, block * 2 + slot - 1)) : stage
  const level = taper ? 1 : light ? Math.ceil(eased / 2) : eased

  // Le volume se rapporte aux trois sorties habituelles. La formule à deux
  // sorties retire le jeudi sans reporter ses minutes ailleurs.
  const scale = [0.9, 0.975, 1.025, 1.075, 1.125, 1.15][block]
  const reduction = taper ? 0.5 : last && slot === 0 ? 0.65 : reduced ? 0.78 : 1
  const load = weekly * scale * (focus === 'strength' ? 0.9 : 1) * reduction
  // Sur les sorties courtes un arrondi à 5 min produirait des bonds trop grands.
  const unit = weekly < 120 ? 1 : 5
  const minutes = (share, cap, min = 15) =>
    Math.min(cap, Math.max(taper ? 12 : reduced ? 15 : min, unit * Math.round((load * share) / unit)))
  const sessions = []
  function add(day, kind, session) {
    sessions.push({ day, kind, id: `${number}-${kind}`, ...session })
  }

  const first = light && number % 2 === 0 ? 'B' : 'A'
  add(0, first, strength(first, level, band))
  const cardio = focus === 'cardio'
  const easyShare = cardio ? (mode === 'base' ? 0.32 : 0.3) : 0.28
  add(1, 'easy', easyRun(vma, 'easy', minutes(easyShare, 70), taper))
  if (mode !== 'base') {
    const time = minutes(cardio ? 0.33 : 0.32, 75, 20)
    add(
      3,
      'quality',
      number <= 2 || reduced ? easyRun(vma, 'quality', time, taper) : intervals(profile, number, time)
    )
  }
  if (!light) add(4, 'B', strength('B', level, band))
  const long = minutes(cardio && mode !== 'base' ? 0.37 : 0.4, taper ? 20 : 90, 20)
  add(taper ? 5 : 6, 'long', easyRun(vma, 'long', long, taper))
  const [phase, goal] = guidance(profile, number, reduced, taper, slot, sessions)
  return { number, phase, goal, level, sessions }
}

export function buildPlan(profile) {
  return Array.from({ length: profile.weeks }, (_, i) => buildWeek(profile, i + 1))
}
