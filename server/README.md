# Calendriers partagés

Le module `worker.js` utilise une base Cloudflare D1 nommée `DB` côté Worker. Le schéma initial se trouve dans `schema.sql`. Le site autorisé est `https://sev4nk.github.io`. Les demandes doivent fournir cette origine, même pour les essais HTTP. Le contrôle d’accès repose sur un jeton par navigateur et sur un accord entre deux membres.

## Cycle de partage

Le site recueille l’accord de la personne avant de créer son espace. Le premier membre crée un lien à usage unique et l’envoie à la personne de son choix. Le code se trouve dans le fragment du lien côté navigateur. Seul le pseudo est accessible avec le code avant l’acceptation. Le destinataire confirme pour ouvrir l’accès réciproque aux deux calendriers. Toute personne en possession du lien pourrait l’accepter à sa place. Annuler un lien transmis par erreur.

Les messages sont limités aux deux membres de la discussion. Ils sont stockés sur le serveur et ne sont pas chiffrés de bout en bout. Retirer un partenaire ferme les deux accès, supprime les messages de cette paire et annule l’invitation en attente du membre qui retire l’accès. Les copies déjà effectuées restent indépendantes. Retirer une séance du plan partagé supprime les échanges associés.

Les jetons et les invitations utilisent 32 octets aléatoires encodés en 64 caractères hexadécimaux minuscules. D1 ne conserve que leurs empreintes SHA-256. Un jeton donne accès à l’espace de son titulaire jusqu’à la suppression du profil. Aucune récupération par courriel n’est prévue. Supprimer l’espace partagé avant d’effacer les données du navigateur. Les sauvegardes techniques éventuelles de D1 suivent les [règles de rétention de la plateforme](https://developers.cloudflare.com/d1/platform/limits/).

## Contrat HTTP

Les requêtes POST et PUT utilisent `Content-Type: application/json`. Les requêtes GET et DELETE n’ont pas de corps. Ajouter `Authorization: Bearer <jeton>` sauf pour les deux routes publiques et le prévol OPTIONS. Les dates suivent le format `AAAA-MM-JJ` et les horodatages sont des millisecondes depuis l’époque Unix. Chaque erreur renvoie `{error}` en français. Une mutation réussie sans autre résultat renvoie `{ok:true}`.

| Route | Corps ou condition | Résultat |
| --- | --- | --- |
| `POST /join` | Public, `{name}`, pseudo de 2 à 32 caractères | `{id,token}` |
| `POST /preview` | Public, `{code}` | `{name}` sans consommer le code |
| `POST /invite` | `{}` | `{code,expires}`, valable 48 h, remplace le précédent |
| `DELETE /invite` | Auteur | Annulation du lien actif |
| `POST /accept` | `{code}` | `{id,name}` de la personne qui invite |
| `GET /team` | Membre | `{me,peers,comments}` |
| `PUT /plan` | `{plan}` | Remplacement du calendrier partagé de l’auteur |
| `GET /plan/:id` | Soi ou partenaire | `{id,name,plan}`, plan nul avant le premier partage |
| `POST /comments` | `{peer,owner,session,text}` | Message de 1 à 400 caractères sur une séance existante |
| `DELETE /comments/:id` | Auteur | Suppression du message |
| `DELETE /peers/:id` | L’un des partenaires | Révocation de la relation |
| `DELETE /me` | Titulaire du jeton | Suppression du profil, plan, invitation, liens et messages associés |

Chaque fiche de membre contient `{id,name,updated}`. Le champ `updated` vaut zéro en l’absence de plan. Chaque commentaire contient `{id,author,peer,owner,session,text,created}`. Le champ `peer` désigne le destinataire et `owner` le titulaire du calendrier concerné, obligatoirement l’un des deux membres.

Le plan contient exclusivement `{serial,start,weeks,race,focus,mode,weekly,sessions}`. Chaque séance contient `{id,day,title,sport,seconds,done,level}`. Les durées prévues sont en secondes et les durées réalisées en minutes, avec zéro avant validation. Les données supplémentaires, notamment VMA, effort, équipement et notes du carnet, sont refusées. Éviter les renseignements personnels dans les titres, le pseudo et les messages.

## Limites et contrôles

- 128 Kio par corps JSON, 500 séances par plan, 30 partenaires par membre et 100 messages conservés par paire. Au plafond, chaque auteur peut supprimer ses propres messages.
- D1 applique des fenêtres fixes par adresse de sortie. Le plafond commun est de 120 demandes par minute. La création d’espace est limitée à 10 par heure. L’aperçu, la création d’invitation, son acceptation et l’ajout de messages ont chacun un plafond de 30 par minute. Les compteurs utilisent une empreinte distincte à chaque fenêtre et sont purgés au prochain passage après expiration. Un réseau partagé peut atteindre ces seuils à plusieurs.
- Le binding facultatif `LIMITER` peut filtrer les deux routes publiques avant D1. Utiliser une limite simple, par exemple 40 demandes par période de 60 secondes. Le compteur utilise une empreinte journalière de l’adresse de sortie. Cette [limite Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) s’applique par point de présence.
- L’acceptation, la mise à jour du calendrier et la révocation utilisent des [transactions D1](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) et les suppressions liées reposent sur les [clés étrangères](https://developers.cloudflare.com/d1/sql-api/foreign-keys/).

## Tests locaux

Depuis la racine du dépôt, avec Node 24, exécuter `node --test server/worker.test.mjs`. Les tests font appel au Worker avec des requêtes en mémoire et une base SQLite temporaire. Ils vérifient les autorisations croisées, les invitations simultanées, le retour arrière transactionnel, les limites, la validation et les suppressions. Ces essais ne contactent ni le serveur public ni la base de production. L’adaptateur reproduit les appels D1 utilisés et ne couvre pas les différences du réseau ou de l’environnement Workers.
