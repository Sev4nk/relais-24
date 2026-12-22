// Le minuteur couvre une phase de course ou une seule exécution de la dose indiquée.
function step(art, seconds, title, dose, how, tip, why) {
  return { title, dose, why, how, tip, art, seconds }
}

const zones = {
  E: {
    pace: '6′40 à 5′43/km',
    feel: 'Effort 2 à 3/10, phrases entières.',
    why: 'L’endurance facile aide à enchaîner les relais en préservant les jambes pour les appuis.'
  },
  T: {
    pace: '5′20 à 5′00/km',
    feel: '75 à 80 % de VMA, effort 5 à 6/10, phrases courtes.',
    why: 'Le tempo développe la capacité à soutenir un effort régulier quand la respiration s’accélère.'
  },
  I: {
    pace: '5′00 à 4′42/km',
    feel: '80 à 85 % de VMA, effort 6 à 7/10, quelques mots à la fois.',
    why: 'Répéter des efforts soutenus entraîne à récupérer entre deux périodes exigeantes.'
  }
}

function run(minutes, zone, title, how, tip, why = zones[zone].why) {
  const { pace, feel } = zones[zone]
  return step('run', minutes * 60, title, `${minutes} min · ${zone} · ${pace}`, `${how} ${feel}`, tip, why)
}

function startRun(minutes, tip, title = 'Échauffement facile') {
  return run(minutes, 'E', title,
    'Pars en trottinant, puis trouve progressivement ton rythme de conversation.',
    tip, 'Un début progressif prépare le souffle et laisse le temps de vérifier les appuis.')
}

function finishRun(minutes) {
  return run(minutes, 'E', 'Retour au calme',
    'Laisse redescendre le rythme. Garde les bras et les mains détendus.',
    'Termine avec de la marge. Note la durée réelle et l’effort global sur 10.',
    'Cette fin facile limite la fatigue avant les prochaines séances.')
}

function intervals(session) {
  // La séance du mercredi donne les durées et le nombre de fractions dans le calendrier.
  const match = session.detail.match(/(\d+) min E \+ (\d+) × (\d+) min ([TI]), (\d+) min E entre les blocs \+ (\d+) min E/)
  if (!match) throw new Error('Vérifier le découpage des intervalles du mercredi.')
  const [, warm, count, work, zone, recovery, cool] = match
  const tempo = zone === 'T'
  const steps = [startRun(Number(warm), 'Le souffle prime sur l’allure. En cas de fatigue ou de roulage, garde la sortie facile.')]
  for (let i = 1; i <= Number(count); i++) {
    steps.push(run(Number(work), zone, `${tempo ? 'Tempo' : 'Intervalle'} ${i} sur ${count}`,
      tempo ? 'Accélère progressivement. Stabilise ton allure sur terrain plat.' : 'Trouve une foulée vive et souple. Garde le même rythme du début à la fin.',
      'Si tu dépasses 7/10, termine la sortie en E. Ralentis par forte chaleur ou en côte.'))
    if (i < Number(count)) {
      steps.push(run(Number(recovery), 'E', 'Récupération en trottinant',
        'Ralentis pour retrouver une respiration régulière.',
        'Tu peux descendre sous 9 km/h. Si le souffle ne revient pas, reste en E.',
        'Retrouver son souffle permet de repartir sans accumuler une fatigue excessive.'))
    }
  }
  steps.push(finishRun(Number(cool)))
  return steps
}

function doubleRun(minutes) {
  return [
    startRun(5, 'Si tu es déjà fatigué, fais une seule sortie de 45 min en E. En cas de malaise ou de douleur, arrête.', 'Échauffement du premier footing'),
    run(25, 'E', 'Premier footing',
      'Reste facile pour compléter les 30 min, échauffement compris.',
      'Repère ton niveau de fatigue avant la pause.'),
    step('rest', 0, 'Pause entre les sorties', '2 à 3 h hors entraînement',
      'Change-toi, bois selon ta soif et prends une collation familière. Repose-toi.',
      'Vérifie ta digestion et tes sensations. Annule la deuxième sortie si tu ne te sens pas bien.',
      'Cette pause permet de tester une routine de récupération entre deux relais.'),
    startRun(5, 'Repars seulement si tu as récupéré. Observe si la collation passe bien.', 'Échauffement du second footing'),
    run(minutes - 35, 'E', 'Second footing',
      `Complète les ${minutes - 30} min du deuxième footing, échauffement compris. Reste en conversation.`,
      'Note la durée active des deux sorties, l’effort moyen et ta digestion. Déduis la pause du total.',
      'Ce redémarrage renseigne sur la récupération. La précision des commandes se vérifie en piste.')
  ]
}

function running(week, session) {
  const { name, minutes, detail, day } = session
  if (name === 'Deux sorties E') return doubleRun(minutes)
  if (name === 'Cardio' && detail.includes('×')) return intervals(session)
  if (week.test && day === 1) {
    return [
      startRun(10, 'Pour le bilan, choisis un parcours plat et reprends-le lors des semaines 4, 8 et 12.'),
      run(20, 'E', 'Bilan de l’allure facile',
        week.week === 1 ? 'Choisis une allure à laquelle tu peux parler et garde-la pour les prochains bilans.' : 'Reprends l’allure de la première semaine, si possible dans la même météo.',
        'Note l’allure, l’effort sur 10 et la facilité à parler. Ralentis si la conversation devient difficile.',
        'Comparer ton souffle à allure identique aide à repérer une fatigue inhabituelle.'),
      finishRun(minutes - 30)
    ]
  }
  const optional = week.week === 15 || (week.week === 14 && day === 4)
  const long = name === 'Endurance'
  return [
    startRun(5, optional ? 'Sortie facultative. Privilégie le repos en cas de fatigue, de déplacement ou d’essais.' : 'Sur terrain plat, vise 60 à 70 % de ta VMA. Tu peux courir plus lentement pour rester à l’aise.'),
    run(minutes - 10, 'E', long ? 'Endurance continue' : 'Footing facile',
      long ? 'Tiens une allure régulière. Ralentis dans les côtes pour garder du souffle.' : 'Cours de façon souple sur terrain plat. Garde le même effort sans accélération finale.',
      'Si tu perds le fil d’une phrase, ralentis, même sous 9 km/h.'),
    finishRun(5)
  ]
}

function mobility() {
  return [
    step('warm', 240, 'Marche tranquille', '4 min',
      'Marche à ton rythme et laisse les bras se balancer librement.',
      'Séance facultative. Si tu roules ou si tu es fatigué, choisis le repos.',
      'Se remettre en mouvement après le trajet aide à retrouver de la souplesse avant les essais.'),
    step('lateral', 240, 'Hanches et épaules', '4 min',
      'Transfère doucement ton poids d’un pied à l’autre. Mobilise les épaules avec de petits cercles, puis relâche.',
      'Reste dans une amplitude confortable. Aucune recherche de fatigue.',
      'Libérer les hanches et les épaules facilite les changements de position sur la moto.'),
    step('breathe', 120, 'Respiration calme', '2 min',
      'Installe-toi confortablement. Relâche la mâchoire et les épaules, puis respire sans forcer.',
      'Garde le reste de la journée disponible pour les préparatifs et le sommeil.',
      'Cette fin calme prépare à reprendre les consignes de l’équipe avec attention.')
  ]
}

function prepare(week, type) {
  const first = { A: 'squat vers une chaise', B: 'fente statique assistée', C: 'transfert latéral' }[type]
  const steps = [
    step('warm', 120, 'Mise en route', '2 min',
      'Marche d’un bon pas ou trottine sur place. Laisse les épaules et les mains souples.',
      'Garde assez de souffle pour parler. Prépare une chaise calée, un plan fixe, un sac léger, un coussin et une serviette.',
      'Le corps se réchauffe progressivement avant de solliciter les appuis et les bras.'),
    step('lateral', 120, 'Appuis et rotations', '2 min · 5 puis 6 par côté',
      'Fais 5 transferts de poids par côté. Enchaîne 6 rotations douces du haut du dos dans chaque sens, bassin stable.',
      'Garde les pieds au sol et une amplitude confortable.',
      'Dissocier les mouvements du bassin et du haut du dos aide à se replacer en virage.')
  ]
  const bridges = 'Sur le dos, lève le bassin 6 fois. À quatre pattes, tends un bras et la jambe opposée 4 fois par côté.'
  const tryMoves = `Fais 3 répétitions faciles de chaque geste, ${first} puis pompe inclinée.`
  // Trois écrans d’échauffement pour garder le circuit à trois tours sous la limite de 25.
  if (type === 'C') {
    steps.push(step('bridge', 180, 'Tronc et gestes du circuit', '2 min + 1 min',
      `${bridges} Finis par 3 transferts latéraux et 3 pompes inclinées.`,
      `Réserve la dernière minute aux transferts et pompes. Après la nuque, ${week.circuit} tours de 6 ateliers.`,
      'Les fessiers et le tronc préparent les transferts de poids et les bras se préparent à freiner.'))
  } else {
    steps.push(step('bridge', 120, 'Ponts et extensions', '2 min · 6 puis 4 par côté',
      bridges, 'Garde le bassin horizontal et évite de tourner le tronc.',
      'Les fessiers et le tronc participent au maintien du buste quand les appuis se déplacent.'))
    steps.push(step(type === 'A' ? 'squat' : 'split', 60, 'Répétition des gestes', '1 min · 3 de chaque',
      `${tryMoves} Choisis un support stable à bonne hauteur.`,
      `Pour la suite, garde ${week.week <= 4 ? '3 à 4' : '2 à 3'} répétitions en réserve. Termine les séries d’un geste avant de changer.`,
      'Essayer les mouvements à vide permet de vérifier que les appuis et les épaules restent stables.'))
  }
  steps.push(step('neck', week.neck, 'Nuque immobile', `${week.nneck} × ${week.neck} s par direction`,
    'Assis droit, menton rentré, pousse contre ta main sans bouger à 2 ou 3/10. Pose la main sur le front, derrière la tête puis sur chaque tempe. Respire.',
    'Le chrono couvre une pression. Relâche 15 à 20 s après chacune. Arrête si douleur, vertige ou engourdissement.',
    'La nuque aide à maintenir le regard stable avec le poids du casque.'))
  return steps
}

function trainingAB(week, type) {
  const { week: n, nset, reps, sec, test } = week
  const count = `${nset} × ${reps} répétitions`
  const each = `${nset} × ${reps} par côté`
  const timed = `${Math.min(nset, 2)} × ${sec} s`
  const rest = 'Repos de 75 à 90 s entre séries, jusqu’à 2 min si besoin.'
  const restSides = 'Fais les deux côtés avant 75 à 90 s de repos.'
  const timedRest = 'Repos de 45 à 60 s.'
  const testTime = sec > 15 ? ' À 15 s, note l’effort puis finis les 20 s si possible.' : ' À 15 s, note l’effort sur 10.'
  const firstTests = {
    push: 'Bilan sur les 8 pompes. Choisis une hauteur laissant 3 répétitions en réserve. Note la hauteur en cm, l’effort sur 10 et la posture.',
    squeeze: 'Bilan de départ. Repère l’épaisseur du coussin sous pression et l’écart des pieds. À 15 s, note l’effort sur 10 et toute gêne.',
    hold: 'Bilan de départ. Repère la hauteur du bassin sur un mur ou en vidéo. À 15 s, note l’effort sur 10 et compare les deux côtés.'
  }
  function coaching(move, usual, followUp) {
    if (!test) return usual
    return n === 1 ? firstTests[move] : followUp
  }
  const row = 'Une main en appui, hanches en arrière, dos long. Tire le sac, coude près des côtes, poignet droit.'
  const push = 'Mains sur un plan fixe, corps aligné, descends en 2 s, coudes à 30–45° du buste.'
  const pushWhy = 'Les pectoraux et les triceps aident à résister à la poussée au freinage.'
  const rowWhy = 'Les muscles du dos stabilisent les omoplates pour garder les épaules basses au guidon.'
  if (type === 'A') return [
    step('squat', 0, 'Squat vers une chaise', count,
      'Pieds un peu plus larges que les hanches, recule le bassin en 2 s. Effleure la chaise, talons au sol. Pousse dans les pieds et remonte en 1 à 2 s en soufflant.',
      `Genoux dans l’axe des pieds. ${rest}`,
      'Les quadriceps et les fessiers permettent de se relever et de reprendre appui.'),
    step('push', 0, 'Pompe inclinée', count,
      `${push} Approche la poitrine du bord, puis repousse en soufflant, épaules basses.`,
      coaching('push', `Choisis un mur si besoin. ${rest}`,
        'Bilan sur les 8 premières au même support qu’en S1. Note hauteur en cm, effort et posture. Repos de 75 à 90 s entre séries.'),
      pushWhy),
    step('row', 0, 'Tirage du sac à un bras', each,
      `${row} Redescends en 2 s sans tourner le buste.`,
      `Commence léger. ${restSides}`, rowWhy),
    step('side', sec, 'Gainage latéral', `${timed} par côté`,
      'Sur le côté, coude sous l’épaule, genoux pliés. Décolle le bassin et aligne épaules, hanches et genoux. Respire sans rouler vers l’avant.',
      `Écourte de 5 s si le bassin descend. Change de côté. ${timedRest}`,
      'Les obliques et la hanche limitent la bascule du bassin quand tu te décales en virage.'),
    step('squeeze', sec, 'Pression sur coussin', timed,
      `Assis, pieds à plat, serre le coussin entre les genoux à ${n <= 4 ? '3' : '4'}/10 maximum. Respire sans bouger le bassin, puis relâche complètement.`,
      coaching('squeeze', `Arrête en cas de douleur dans l’aine. ${timedRest}`,
        `Bilan en série 1. Même coussin, même épaisseur, pieds comme en S1.${testTime} ${timedRest}`),
      'Les adducteurs dosent le contact avec le réservoir pour éviter de reporter le poids du corps sur les bras.')
  ]
  return [
    step('split', 0, 'Fente statique assistée', each,
      'Un pied devant, pieds à largeur de bassin, doigts en appui. Fléchis les deux jambes en 2 s. Pousse dans le pied avant et remonte en soufflant.',
      `Genou avant dans l’axe du pied. ${restSides}`,
      'Contrôler un appui asymétrique facilite les changements de côté sur la moto.'),
    step('push', 0, 'Pompe inclinée avec pause', count,
      `${push} Marque 1 s près du bord sans t’y poser. Repousse en soufflant, épaules basses.`,
      `Si le dos se creuse, surélève les mains. ${rest}`, pushWhy),
    step('row', 0, 'Tirage contrôlé', each,
      `${row} Tiens 1 s en haut, puis redescends en 2 s sans tourner le buste.`,
      `Allège le sac si la main se crispe. ${restSides}`, rowWhy),
    step('add', sec, 'Adduction au sol', `${timed} par côté`,
      'Sur le côté, pose le pied du dessus devant le genou au sol. Lève la jambe basse tendue de 5 à 10 cm en 2 s. Repose-la en 3 s et répète sans élan.',
      `${sec / 5} répétitions par côté. Arrête si douleur à l’aine. ${restSides}`,
      'L’intérieur des cuisses travaille en mouvement pour rapprocher la jambe de la moto.'),
    step('hold', sec, 'Demi-squat incliné', timed,
      'Fléchis les genoux et recule les hanches. Incline le buste, dos long, mains libres, coudes fléchis et regard horizontal. Redresse-toi avant de trembler.',
      coaching('hold', `Garde le poids sur les pieds. ${timedRest}`,
        `Bilan en série 1 à hauteur de S1. Compare les côtés.${testTime} ${timedRest}`),
      'Les cuisses et le tronc portent le buste pour alléger les mains sur le guidon.')
  ]
}

function hands(week, type) {
  if (week.week >= 14) return []
  const sets = week.week <= 4 ? 1 : 2
  const cycles = week.week <= 4 || week.test ? 4 : 6
  const dose = `${sets} × 12 par main`
  const first = type === 'A'
    ? step('wrist', 0, 'Extension du poignet', dose,
      'Pose l’avant-bras sur la table, main hors du bord, paume vers le sol. Lève doucement le dos de la main. Redescends en 2 s.',
      'Commence à vide. Si facile, utilise une bouteille de 25 cl. Deuxième série seulement si prévue et bien tolérée. Repos de 45 s.',
      'Les extenseurs participent à la stabilité du poignet pendant le dosage des commandes.')
    : step('fingers', 0, 'Ouverture des doigts', dose,
      'Ouvre et écarte les doigts, poignet droit. Marque 1 s puis referme sans serrer le poing.',
      'Aucun élastique nécessaire. Repos de 45 s.',
      'Cette ouverture entraîne le relâchement des doigts après une action sur le levier.')
  const grip = step('grip', 15, 'Prise et relâchement', `${cycles} cycles de 15 s par main`,
    'Serre une serviette roulée à 3/10 pendant 5 s. Ouvre complètement la main pendant les 10 s restantes. Relance le chrono pour chaque cycle.',
    'Garde la main souple. Arrête si tension douloureuse de l’avant-bras, perte de force ou engourdissement.',
    'Alterner prise et relâchement prépare à répéter les gestes du freinage sans se crisper.')
  return [first, grip]
}

function circuit(rounds) {
  const steps = []
  for (let round = 1; round <= rounds; round++) {
    const station = (art, title, how, tip, why) => {
      steps.push(step(art, 60, title, `Tour ${round}/${rounds} · 30 s + 30 s`,
        how, `Après 30 s, prends 30 s pour changer. ${tip}`, why))
    }
    station('lateral', 'Transferts latéraux',
      'Pieds un peu écartés, déplace le bassin de droite à gauche. Garde le genou dans l’axe du pied.',
      'Effort maximal de 6 à 7/10. Si le premier tour est dur, passe à 20 s de travail et 40 s de transition.',
      'Le transfert entraîne les jambes à changer d’appui sans tirer sur le guidon.')
    station('push', 'Pompes inclinées',
      'Pose les mains sur le même support que lundi ou plus haut. Descends lentement en gardant le corps aligné. Souffle en repoussant.',
      'Fais une pause si les épaules montent.',
      'Les triceps et les pectoraux répètent l’effort de poussée du freinage.')
    for (const side of ['gauche', 'droit']) {
      station('row', `Tirage côté ${side}`,
        'Appuie la main opposée sur un plan fixe. Tire un sac plus léger que lundi, coude près des côtes. Redescends sans tourner le buste.',
        'Même sac et même rythme des deux côtés. Garde l’épaule basse et les doigts souples.',
        'Les muscles du dos stabilisent l’épaule pendant les changements de direction.')
    }
    station('split', 'Fentes statiques',
      `Commence pied ${round % 2 ? 'gauche' : 'droit'} devant, doigts sur un support stable. Fléchis les jambes, puis pousse dans le pied avant. Change à 15 s, ou à 10 s en version courte.`,
      'Arrête avant de perdre l’alignement du genou.',
      'Chaque jambe apprend à reprendre l’appui avec la même précision malgré la fatigue.')
    steps.push(step('squeeze', 60, 'Contact des genoux', `Tour ${round}/${rounds} · 30 s + 30 s`,
      'Assis, serre doucement un coussin entre les genoux 5 s, puis relâche 5 s. Fais 3 cycles, ou 2 en version courte. Respire, épaules basses.',
      `Relâche pendant les 30 dernières secondes, ou 40 en version courte. ${round < rounds ? 'Le repos entre les tours vient ensuite.' : 'Passe ensuite à la marche calme.'}`,
      'Les adducteurs alternent contact et relâchement comme lors des changements d’appui.'))
    if (round < rounds) {
      steps.push(step('rest', 120, 'Repos entre les tours', `2 min avant le tour ${round + 1}`,
        'Marche un peu, laisse les épaules se détendre et retrouve une respiration régulière.',
        round === 2 ? 'Si l’effort dépasse 7/10 ou si le geste se dégrade, saute le dernier tour et termine en marchant.' : 'Si nécessaire, passe à 20 s de travail et 40 s de transition par atelier. Aucun tour à rattraper.',
        'Récupérer aide à reproduire la même amplitude et à conserver des mains souples.'))
    }
  }
  return steps
}

export function stepsFor(week, session) {
  if (session.name === 'Mobilité douce') return mobility()
  const type = { 'Renfo A': 'A', 'Renfo B': 'B', 'Circuit C': 'C' }[session.name]
  if (!type) return running(week, session)
  const steps = prepare(week, type)
  if (type === 'C') steps.push(...circuit(week.circuit))
  else steps.push(...trainingAB(week, type), ...hands(week, type))
  steps.push(step('rest', 120, 'Marche et respiration', '2 min',
    'Marche doucement et retrouve une respiration calme. Relâche les épaules et ouvre les mains.',
    'Note le temps réel, l’effort global et toute gêne. Si une douleur ou une faiblesse persiste, demande un avis médical.',
    'Repérer les zones encore tendues aide à ajuster le prochain entraînement ou roulage.'))
  return steps
}
