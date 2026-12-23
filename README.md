# Relais 24

[Ouvrir le calendrier](https://sev4nk.github.io/relais-24/)

Préparation physique à l’endurance moto pour un adulte en bonne santé qui court déjà trois fois par semaine et débute en renforcement. Application installable, en français et sans compte.

## Première utilisation

1. Dans **Personnaliser le plan**, indique ta VMA et le temps total de course d’une semaine habituelle. Les valeurs de départ sont des exemples modifiables. Choisis l’objectif, le premier lundi et, si tu la connais, la date de course.
2. Compare les trois propositions. **Équilibré** combine trois sorties et deux renforcements. **Allégé** conserve les sorties et alterne les deux circuits. **Fondations** privilégie deux sorties faciles et deux renforcements.
3. Dans **Mon plan**, ouvre une semaine pour comparer sa charge à la précédente. Le calendrier tient compte de tes déplacements de séances, des séances passées et des ajouts personnels. Le graphique conserve la programmation d’origine.
4. Ouvre une séance puis touche un exercice pour voir le geste. Le minuteur enchaîne travail et repos. Il se met en pause quand la page est masquée ou lorsque tu sélectionnes **Voir le geste**. Les signaux sonores et le maintien de l’écran allumé dépendent de l’appareil.
5. Dans **Valider la séance**, note la durée réelle, l’effort ressenti sur 10 et les variantes utilisées. Retrouve tes bilans dans **Suivi**.

Le calendrier accepte de 4 à 24 semaines entières, 60 à 240 min de course habituelle par semaine et une VMA de 8 à 26 km/h. Avec une échéance, le programme se termine le dimanche avant la semaine de course. Les roulages et le ressenti ne modifient pas automatiquement le programme. Allège manuellement la charge si nécessaire. Un glisser-déposer change le jour d’une séance. La commande **Déplacer** fait la même chose au clavier ou au téléphone.

## Bibliothèque et démonstrations

Dans **Exercices**, sélectionne une des huit zones sur les vues de face et de dos ou avec les boutons. Les 13 mouvements disposent d’une vidéo. Les démonstrations sont présentées dans le [lecteur officiel de YouTube](https://developers.google.com/youtube/player_parameters) en boucle, avec commandes et lien vers la source. Les vignettes et les vidéos nécessitent une connexion. La lecture automatique sans son dépend du navigateur et des réglages de réduction des animations. Le minuteur et les consignes restent utilisables hors connexion.

Les repères sous le lecteur indiquent comment adapter le geste. Par exemple, la position de pilotage se tient en légère flexion après la descente du quart de squat. Pour le transfert latéral, alterne les côtés sans maintenir l’étirement. Les liens et les particularités des [13 démonstrations](VIDEOS.md) sont documentés.

## Partager avec un partenaire

1. Dans **Équipe**, choisis un pseudo, vérifie les données concernées et active ton espace si tu souhaites partager.
2. Touche **Inviter** et transmets le lien à une personne de confiance. Il fonctionne une fois pendant 48 h. Créer un nouveau lien annule le précédent. Si l’application est installée, le destinataire peut aussi coller son lien dans **Équipe**.
3. Une fois l’invitation acceptée, vous voyez vos deux calendriers respectifs. Ouvre une séance pour commenter ou proposer une date. Seul le propriétaire peut valider le déplacement. Les autres partenaires ne voient pas cet échange.
4. **Reprendre le plan** crée une copie indépendante avec tes allures. Vérifie le volume du programme, la date de départ et les éventuelles séances ajoutées avant de remplacer ton propre plan. Tes anciens bilans sont conservés.
5. **Équipe → Gérer** permet de retirer un partenaire ou de supprimer l’espace partagé. Les copies déjà effectuées restent indépendantes.

Le calendrier se synchronise après enregistrement et au retour de la connexion. L’onglet Équipe s’actualise périodiquement. Utilise le bouton d’actualisation pour relire un échange. L’accès dépend de ce navigateur, sans récupération par courriel. Supprime l’espace avant de vider les données du navigateur.

## Comprendre l’effort

Les deux premières semaines restent faciles. Le plan Équilibré introduit le tempo à partir de la troisième semaine. Seule la priorité cardio propose ensuite des fractions plus rapides. Chaque quatrième semaine et la dernière sont allégées. Les allures restent indicatives, la respiration et le ressenti priment.

Le renforcement commence au poids du corps. Un mur et un vêtement plié suffisent. Une bande longue légère peut remplacer les pressions des coudes. Préserve trois répétitions de marge. Aux premiers paliers, le nombre de répétitions augmente. Puis un deuxième tour est introduit par groupes de mouvements. Les maintiens s’allongent en dernier. Si la technique se dégrade, adapte le palier dans la séance ou arrête la série.

Les contraintes des pilotes sont documentées dans cette [revue sur la moto de vitesse](https://pubmed.ncbi.nlm.nih.gov/29536263/). Le choix des exercices et de leur progression s’appuie sur les [repères de l’ACSM](https://acsm.org/resistance-training-guidelines-update-2026/), les [exercices débutants du NHS](https://www.nhs.uk/live-well/exercise/strength-exercises/) et le [test de la parole du CDC](https://www.cdc.gov/physical-activity-basics/measuring/index.html). Les paliers et durées sont des choix de programmation indicatifs, sans validation spécifique pour une épreuve de 24 h.

Fais valider ta préparation par ton médecin du sport et ton encadrement. Consulte les [précautions de l’Assurance Maladie](https://www.ameli.fr/assure/sante/themes/activite-physique-sante/l-activite-physique-selon-ses-aptitudes-et-en-securite). N’utilise jamais l’application en pilotant.

## Données et installation

Par défaut, le profil et les bilans restent dans le navigateur. Après activation volontaire d’Équipe, le service Cloudflare dédié enregistre le pseudo, l’objectif, le volume, les dates, les séances et durées prévues et réalisées, les paliers, les liens entre partenaires et les commentaires. La base D1 est configurée en juridiction européenne. Les messages ne sont pas chiffrés de bout en bout. Garde tes informations sensibles hors des titres, du pseudo et des messages. VMA, matériel, effort perçu et notes personnelles ne sont pas envoyés au service. Consulte les [détails du partage et ses limites](server/README.md).

Les anciens bilans sont repris à la première ouverture dans le même navigateur. **Mon profil** permet d’exporter et de restaurer un fichier JSON personnel. Une sauvegarde v2 remplace les données après confirmation. L’import v1 ajoute les bilans au carnet existant. Le fichier ne contient ni le jeton d’accès à l’équipe ni les conversations. Conserve-le dans un espace privé.

Sur iPhone, utilise Safari puis **Partager → Sur l’écran d’accueil**. Sur Android, utilise le menu d’installation du navigateur. Ouvre l’application installée en ligne avant la première utilisation hors connexion.

## Interface

Le point de départ fonctionnel est le [calendrier public de TrainerPlan](https://trainerplan.co/fr/features/calendario/). Les références de conception consultées sur 21st sont [Event Calendar de Clevision](https://21st.dev/@clevision/components/shadcn-studio-event-calendar-01) pour la grille et les couleurs par activité, [Event Manager de Vaibhav Kumar Singh](https://21st.dev/@vaib215/components/event-manager) pour la navigation et les filtres et [Event Calendar de murad-sinatra](https://21st.dev/@murad-sinatra/components/event-calendar) pour l’accès au détail. L’interface est écrite en JavaScript natif, sans composants React ni illustrations générées.

La sélection par zones s’inspire de [MuscleWiki](https://musclewiki.com/fr-fr). Les tracés de [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) de Hicham Elabbassi sont adaptés sous licence MIT, reproduite dans `bodymap.js`. Aucun film n’est copié sur le serveur.

## Développement

Le site statique utilise des modules ES, sans compilation. Depuis la racine, lancer `python -m http.server 3000` puis ouvrir [localhost](http://localhost:3000/). Exécuter `npm test` avec Node 24 pour tester aussi le serveur. La publication utilise GitHub Pages à la racine de la branche `main`. Modifier la version du cache dans `sw.js` à chaque changement, et sa liste de fichiers si nécessaire. L’API Équipe n’accepte que l’origine de production. Elle est déployée séparément sur Cloudflare Workers à partir de `server/worker.js` avec [le schéma D1](server/schema.sql).

La police Manrope est distribuée sous [licence SIL OFL 1.1](assets/OFL.txt).
