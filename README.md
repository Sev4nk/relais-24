# Relais 24

[Ouvrir le calendrier](https://sev4nk.github.io/relais-24/)

Préparation physique à l’endurance moto pour un adulte en bonne santé qui court déjà trois fois par semaine et débute en renforcement. Application installable, en français et sans compte.

## Première utilisation

1. Dans **Personnaliser le plan**, indique ta VMA et le temps total de course d’une semaine habituelle. Les valeurs de départ sont des exemples modifiables. Choisis l’objectif, le premier lundi et, si tu la connais, la date de course.
2. Compare les trois propositions. **Équilibré** combine trois sorties et deux renforcements. **Allégé** conserve les sorties et alterne les deux circuits. **Fondations** privilégie deux sorties faciles et deux renforcements.
3. Dans **Mon plan**, ouvre une semaine pour comparer sa charge à la précédente. Le calendrier tient compte de tes déplacements de séances, des séances passées et des ajouts personnels. Le graphique conserve la programmation d’origine.
4. Ouvre une séance et déplie une étape pour apprendre le geste. Le minuteur enchaîne travail et repos. Il se met en pause quand la page est masquée. Les signaux sonores et le maintien de l’écran allumé dépendent de l’appareil.
5. Dans **Valider la séance**, note la durée réelle, l’effort ressenti sur 10 et les variantes utilisées. Retrouve tes bilans dans **Suivi**.

Le calendrier accepte de 4 à 24 semaines entières, 60 à 240 min de course habituelle par semaine et une VMA de 8 à 26 km/h. Avec une échéance, le programme se termine le dimanche avant la semaine de course. Les roulages et le ressenti ne modifient pas automatiquement le programme. Allège manuellement la charge si nécessaire. Un glisser-déposer change le jour d’une séance. La commande **Déplacer** fait la même chose au clavier ou au téléphone.

## Comprendre l’effort

Les deux premières semaines restent faciles. Le plan Équilibré introduit le tempo à partir de la troisième semaine. Seule la priorité cardio propose ensuite des fractions plus rapides. Chaque quatrième semaine et la dernière sont allégées. Les allures restent indicatives, la respiration et le ressenti priment.

Le renforcement commence au poids du corps. Un mur et un vêtement plié suffisent. Une bande longue légère peut remplacer les pressions des coudes. Préserve trois répétitions de marge. Aux premiers paliers, le nombre de répétitions augmente. Puis un deuxième tour est introduit par groupes de mouvements. Les maintiens s’allongent en dernier. Si la technique se dégrade, adapte le palier dans la séance ou arrête la série.

Les contraintes des pilotes sont documentées dans cette [revue sur la moto de vitesse](https://pubmed.ncbi.nlm.nih.gov/29536263/). Le choix des exercices et de leur progression s’appuie sur les [repères de l’ACSM](https://acsm.org/resistance-training-guidelines-update-2026/), les [exercices débutants du NHS](https://www.nhs.uk/live-well/exercise/strength-exercises/) et le [test de la parole du CDC](https://www.cdc.gov/physical-activity-basics/measuring/index.html). Les paliers et durées sont des choix de programmation indicatifs, sans validation spécifique pour une épreuve de 24 h.

Fais valider ta préparation par ton médecin du sport et ton encadrement. Consulte les [précautions de l’Assurance Maladie](https://www.ameli.fr/assure/sante/themes/activite-physique-sante/l-activite-physique-selon-ses-aptitudes-et-en-securite). N’utilise jamais l’application en pilotant.

## Données et installation

Le profil et les bilans restent dans le stockage local du navigateur. Les anciennes séances validées sont reprises à la première ouverture dans le même navigateur si les données sont disponibles. **Mon profil** permet d’exporter et de restaurer un fichier JSON. Une sauvegarde v2 remplace les données après confirmation. L’import v1 ajoute les bilans au carnet existant. Conserve les sauvegardes dans un espace privé.

Sur iPhone, utilise Safari puis **Partager → Sur l’écran d’accueil**. Sur Android, utilise le menu d’installation du navigateur. Ouvre l’application installée en ligne avant la première utilisation hors connexion.

## Interface

Le point de départ fonctionnel est le [calendrier public de TrainerPlan](https://trainerplan.co/fr/features/calendario/). Les références de conception consultées sur 21st sont [Event Calendar de Clevision](https://21st.dev/@clevision/components/shadcn-studio-event-calendar-01) pour la grille et les couleurs par activité, [Event Manager de Vaibhav Kumar Singh](https://21st.dev/@vaib215/components/event-manager) pour la navigation et les filtres et [Event Calendar de murad-sinatra](https://21st.dev/@murad-sinatra/components/event-calendar) pour l’accès au détail. L’interface est écrite en JavaScript natif, sans composants React ni illustrations générées.

## Développement

Le site statique utilise des modules ES, sans compilation. Depuis la racine, lancer `python -m http.server 3000` puis ouvrir [localhost](http://localhost:3000/). Exécuter `npm test` avec Node 22 ou plus récent. La publication utilise GitHub Pages à la racine de la branche `main`. Modifier la version du cache dans `sw.js` à chaque changement, et sa liste de fichiers si nécessaire.

La police Manrope est distribuée sous [licence SIL OFL 1.1](assets/OFL.txt).
