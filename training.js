// Les durées de travail sont dictées par le geste. Le nombre de répétitions
// est un plafond, jamais une raison d’accélérer si le geste se dégrade.
export const exercises = {
  squat: {
    title: 'Squat au poids du corps',
    area: 'Cuisses et fessiers',
    how: 'Pieds à largeur d’épaules, talons au sol. Recule le bassin et plie les genoux en 2 s. Remonte en 2 s en soufflant.',
    tip: 'Garde les genoux dans l’axe des pieds. Arrête la descente avant que le dos s’arrondisse.',
    why: 'Les jambes portent le bassin quand tu décolles de la selle en prenant appui sur les repose-pieds.',
    easier: 'Pose une main au mur et descends moins bas.',
    harder: 'Descends quelques centimètres plus bas, talons au sol.'
  },
  wallPull: {
    title: 'Pression des coudes',
    area: 'Dos et épaules',
    how: 'Debout, dos au mur, coudes à angle droit près des côtes. Presse les coudes contre le mur 2 s en soufflant à 3/10, puis relâche 2 s.',
    tip: 'Garde la tête libre, les épaules basses et les côtes immobiles.',
    why: 'Le haut du dos stabilise les épaules quand les bras travaillent au freinage.',
    easier: 'Appuie à peine, juste assez pour sentir les omoplates se rapprocher.',
    harder: 'Monte à 4/10 sans cambrer ou passe à l’écartement avec une bande légère.'
  },
  bandPull: {
    title: 'Écartement à l’élastique',
    area: 'Dos et épaules',
    how: 'Debout, tiens une bande longue et légère devant la poitrine, bras presque tendus. Écarte les mains en 2 s en soufflant. Reviens en 2 s sans lâcher.',
    tip: 'Vérifie la bande avant usage. Garde-la sous les épaules, loin du visage. Garde 3 répétitions en réserve.',
    why: 'La bande sollicite le haut du dos pour stabiliser les épaules au guidon.',
    easier:
      'Espace davantage les mains au départ ou presse les coudes contre un mur, 2 s de pression puis 2 s de repos.',
    harder: 'Rapproche les mains de 2 cm au départ avec la même bande. Garde les épaules basses.'
  },
  push: {
    title: 'Pompe au mur',
    area: 'Pectoraux et bras',
    how: 'Face au mur, bras tendus, pose les mains à hauteur de poitrine, un peu plus larges que les épaules. Plie les coudes en 2 s, repousse en 2 s en soufflant.',
    tip: 'Garde épaules, bassin et chevilles alignés. Oriente les coudes en diagonale vers le bas.',
    why: 'Pectoraux et triceps aident à contrôler l’appui des bras au freinage.',
    easier: 'Rapproche les pieds du mur et fléchis moins les coudes.',
    harder: 'Sur un sol non glissant, recule les pieds de 5 cm sans creuser le dos.'
  },
  rider: {
    title: 'Position de pilotage',
    area: 'Cuisses et tronc',
    how: 'Debout, pieds à largeur de bassin. Plie un peu les genoux, fesses en arrière, buste légèrement incliné, dos droit. Tiens en respirant.',
    tip: 'Relâche les mains, coudes souples. Redresse-toi si le dos s’arrondit.',
    why: 'Tenir le buste avec les jambes et le tronc limite le poids porté par les mains.',
    easier: 'Redresse un peu le buste et plie moins les genoux.',
    harder: 'Avance les mains de quelques centimètres, épaules basses et dos stable.'
  },
  bridge: {
    title: 'Pont fessier',
    area: 'Fessiers et arrière des cuisses',
    how: 'Sur le dos, genoux pliés, pieds à plat à largeur de bassin. Pousse dans les talons en soufflant. Monte le bassin en 2 s, redescends en 2 s.',
    tip: 'Arrête-toi à l’alignement épaules, hanches et genoux. Ne pousse pas sur la tête.',
    why: 'Les fessiers aident à soulever le bassin pour changer de côté sur la selle.',
    easier: 'Décolle le bassin de quelques centimètres seulement.',
    harder: 'Croise les bras sur la poitrine et garde le bassin horizontal.'
  },
  slide: {
    title: 'Gainage sur le dos',
    area: 'Abdominaux',
    how: 'Sur le dos, genoux pliés, pieds à plat. Rentre légèrement le ventre. Glisse un talon loin de toi en 2 s en soufflant. Ramène-le en 2 s. Alterne.',
    tip: 'Garde le bassin immobile et la courbure du bas du dos constante.',
    why: 'Le tronc apprend à rester stable pendant que les jambes changent d’appui.',
    easier: 'Avance le talon de quelques centimètres seulement.',
    harder: 'Allonge progressivement la jambe jusqu’à la tendre, talon au sol.'
  },
  squeeze: {
    title: 'Pression des genoux',
    area: 'Intérieur des cuisses',
    how: 'Sur le dos, genoux pliés et pieds à plat, cale un pull plié entre les genoux. Serre à 3/10 en soufflant pendant 2 s, puis relâche 2 s.',
    tip: 'Garde le bassin posé. Arrête en cas de douleur dans l’aine.',
    why: 'Les adducteurs dosent le contact des genoux avec le réservoir.',
    easier: 'Effleure le tissu sans chercher à le comprimer.',
    harder: 'Passe à 4/10 au maximum et relâche complètement à chaque fois.'
  },
  shift: {
    title: 'Transfert latéral',
    area: 'Hanches et cuisses',
    how: 'Pieds plus écartés que les épaules, talons au sol. En 2 s, décale les hanches vers un côté en pliant ce genou. Reviens au centre en 2 s en soufflant. Alterne.',
    tip: 'Aligne le genou avec le pied. Garde les deux pieds au sol et le dos long.',
    why: 'Déplacer le bassin d’un côté à l’autre prépare les changements d’appui en virage.',
    easier: 'Prends appui contre un mur et réduis le déplacement.',
    harder: 'Déplace le bassin un peu plus loin sans laisser le genou rentrer.'
  },
  hinge: {
    title: 'Bascule des hanches',
    area: 'Fessiers et dos',
    how: 'Pieds à largeur de bassin, genoux souples, mains sur les cuisses. Pousse les fesses en arrière en 2 s, buste incliné. Redresse-toi en 2 s en soufflant.',
    tip: 'Garde le dos droit et la tête dans son prolongement. Sens une légère tension derrière les cuisses.',
    why: 'Apprendre à incliner le buste depuis les hanches aide à conserver une position stable sur la moto.',
    easier: 'Recule les hanches de quelques centimètres, sans chercher à descendre.',
    harder: 'Croise les bras sur la poitrine pour retirer l’appui des mains.'
  },
  neck: {
    title: 'Recul du menton',
    area: 'Nuque',
    how: 'Debout, regard à l’horizontale, épaules basses. Recule doucement la tête comme pour faire un double menton en 2 s. Relâche en 2 s.',
    tip: 'Respire, sans incliner la tête ni pousser avec les mains. Arrête en cas de gêne, de vertige ou de douleur.',
    why: 'Ce petit mouvement aide à repérer une position neutre de la nuque pour garder le regard stable.',
    easier: 'Réduis le mouvement à quelques millimètres.',
    harder: 'Reprends le même geste, buste légèrement penché, sans casque ni charge.'
  },
  grip: {
    title: 'Prise et relâchement',
    area: 'Mains et avant-bras',
    how: 'Debout, coudes pliés, poignets droits. Ferme les deux mains sans forcer à 2/10 pendant 2 s. Ouvre et écarte les doigts pendant 2 s.',
    tip: 'Desserre complètement les mains. Arrête si douleur, engourdissement ou perte de force.',
    why: 'Alterner prise et ouverture entraîne le relâchement des mains entre deux freinages.',
    easier: 'Ferme les doigts sans aucune pression.',
    harder: 'Garde la prise légère et tends davantage les doigts à l’ouverture.'
  },
  side: {
    title: 'Gainage latéral',
    area: 'Abdominaux et hanches',
    how: 'Sur le côté, coude sous l’épaule, genoux pliés à angle droit. Pousse sur l’avant-bras et les genoux. Lève le bassin pour aligner épaules, hanches et genoux.',
    tip: 'Garde les hanches superposées et respire. Repose le bassin dès qu’il commence à retomber.',
    why: 'Les muscles du flanc limitent la bascule du buste quand tu te décales en virage.',
    easier: 'Aide-toi de la main libre posée au sol devant la poitrine.',
    harder: 'Pose la main libre sur la hanche sans tourner le buste.'
  }
}

// Le deuxième tour se construit par paires de mouvements. Les maintiens
// augmentent à répétitions constantes entre les paliers 9 et 10.
const levels = [
  // Répétitions, secondes par maintien, exercices repris au deuxième tour
  [6, 10, 0],
  [8, 10, 0],
  [10, 10, 0],
  [8, 10, 2],
  [8, 10, 4],
  [8, 10, 6],
  [8, 10, 7],
  [9, 10, 7],
  [10, 10, 7],
  [10, 15, 7],
  [11, 15, 7],
  [12, 20, 7]
]

export function strengthTarget(level) {
  const [reps, hold, extra] = levels[level - 1]
  const rounds = extra === 7 ? '2 tours' : extra ? '1 tour + ' + extra + ' exercices' : '1 tour'
  return `${rounds} · ${reps} répétitions · ${hold} s de maintien`
}

const routines = {
  A: {
    title: 'Jambes & gainage',
    why: 'Porte le buste avec les jambes et le tronc pour garder les mains légères au freinage.',
    movements: ['squat', 'wallPull', 'push', 'rider', 'bridge', 'slide', 'squeeze']
  },
  B: {
    title: 'Dos & posture',
    why: 'Stabilise le haut du dos et le bassin pendant les changements d’appui. Apprends à relâcher les mains.',
    movements: ['shift', 'wallPull', 'push', 'hinge', 'neck', 'grip', 'side']
  }
}

function warmUp(kind, band) {
  const equipment = [
    'un sol non glissant',
    'un mur',
    kind === 'A' && 'un pull plié',
    band && 'une bande longue et légère en bon état'
  ].filter(Boolean)
  return [
    {
      type: 'warm',
      title: 'Marche active',
      dose: '3 min',
      seconds: 180,
      how: 'Marche sur place. Accélère peu à peu en balançant les bras, mains souples.',
      tip:
        'Prévois ' +
        equipment.slice(0, -1).join(', ') +
        ' et ' +
        equipment.at(-1) +
        '. En cas de douleur, arrête.',
      why: 'Monte doucement en température avant de solliciter les muscles.'
    },
    {
      type: 'warm',
      title: 'Pas de côté',
      dose: '2 min',
      seconds: 120,
      how: 'Fais un petit pas à droite, rapproche le pied gauche. Repars à gauche. Alterne en fléchissant un peu les genoux.',
      tip: 'Garde un rythme qui permet de parler sans effort.',
      why: 'Prépare les hanches et les genoux aux changements d’appui.'
    },
    {
      type: 'warm',
      title: 'Épaules et mains',
      dose: '1 min',
      seconds: 60,
      how: 'Marche lentement. Fais de petits cercles d’épaules vers l’arrière en ouvrant et fermant les mains.',
      tip: 'Garde la nuque longue et les mains détendues.',
      why: 'Mobilise les épaules, les poignets et les doigts avant les appuis.'
    }
  ]
}

function recovery(seconds, nextId, title = 'Récupération') {
  return {
    type: 'rest',
    title,
    seconds,
    dose: seconds === 90 ? '1 min 30 s' : seconds + ' s',
    how:
      'Relâche les muscles et respire normalement. Prépare la suite (' +
      exercises[nextId].title.toLowerCase() +
      ').',
    tip: 'Mets en pause si tu as besoin de plus de temps.',
    why: 'Récupère pour garder la même précision au geste suivant.'
  }
}

function movement(id, round, reps, hold) {
  const step = { ...exercises[id], type: 'work', exercise: id, round }
  if (id === 'side') {
    const side = { ...step, dose: hold + ' s', seconds: hold }
    return [
      { ...side, side: 'left', title: step.title + ' · gauche', how: 'En appui sur le coude gauche. ' + step.how },
      {
        type: 'rest',
        title: 'Changement de côté',
        dose: '20 s',
        seconds: 20,
        how: 'Repose les hanches. Tourne-toi sans précipitation sur le côté droit.',
        tip: 'Aligne le coude sous l’épaule avant de repartir.',
        why: 'Travaille les deux côtés avec la même qualité.'
      },
      { ...side, side: 'right', title: step.title + ' · droit', how: 'En appui sur le coude droit. ' + step.how }
    ]
  }
  if (id === 'rider') return [{ ...step, dose: hold + ' s', seconds: hold }]
  if (id === 'shift' || id === 'slide') {
    // Une répétition = un aller-retour d’un seul côté.
    const perSide = Math.floor(reps / 2)
    return [{ ...step, seconds: perSide * 8, dose: perSide + ' par côté · en alternance' }]
  }
  const count = id === 'neck' ? 5 : reps
  return [{ ...step, seconds: count * 4, dose: count + ' répétitions · 4 s chacune' }]
}

function guidance(level) {
  if (level <= 3)
    return 'Un tour pour apprendre les gestes. Arrête chaque série en te sentant capable de faire encore 3 répétitions propres. Respire sans bloquer.'
  if (level <= 6)
    return 'Les séries raccourcissent pour introduire un deuxième tour partiel. Garde 3 répétitions en réserve. En cas de fatigue, fais un seul tour.'
  if (level <= 9)
    return 'Répète le circuit pour développer l’endurance musculaire. Garde 3 répétitions en réserve. Saute le deuxième tour si la posture se dégrade.'
  return 'Les maintiens s’allongent pour travailler la stabilité. Garde 3 répétitions en réserve, sans alourdir. Si tu trembles, repose-toi avant la fin du chrono.'
}

export function strength(kind, level, band = false) {
  if (!Object.hasOwn(routines, kind) || !Number.isInteger(level) || !levels[level - 1]) {
    throw new RangeError('Séance A ou B et palier de 1 à 12 attendus.')
  }
  const { title, why, movements } = routines[kind]
  const [reps, hold, extra] = levels[level - 1]
  const sequence = movements.map((id) => (band && id === 'wallPull' ? 'bandPull' : id))
  const steps = warmUp(kind, band)
  const rounds = [sequence, sequence.slice(0, extra)]
  rounds.forEach((ids, index) => {
    ids.forEach((id, position) => {
      if (position) steps.push(recovery(45, id))
      else if (index) steps.push(recovery(90, id, 'Repos entre les tours'))
      steps.push(...movement(id, index + 1, reps, hold))
    })
  })

  // Marche finale de 2 à 3 min pour faire coïncider agenda et minuteur.
  const elapsed = steps.reduce((sum, step) => sum + step.seconds, 0)
  const seconds = Math.ceil(elapsed / 60) * 60 + 120
  const rest = seconds - elapsed - 120
  steps.push({
    type: 'cool',
    title: 'Retour au calme',
    seconds: 120 + rest,
    dose: rest ? '2 min ' + rest + ' s' : '2 min',
    how: 'Relève-toi lentement. Marche de plus en plus doucement en laissant les bras se balancer.',
    tip: 'Note ton effort sur 10 et les gestes difficiles. Répète le dernier palier confortable si la récupération est incomplète.',
    why: 'Retrouve une respiration calme et repère les tensions après la séance.'
  })
  const volume = extra === 7 ? '2 tours' : extra ? 'répète les ' + extra + ' premiers' : '1 tour'
  return { title, summary: '7 exercices · ' + volume, seconds, why, advice: guidance(level), steps }
}
