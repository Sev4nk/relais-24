# Relais 24

Application web de préparation physique pour les 24 Heures Motos 2027, en français. Le calendrier du 28 décembre 2026 au 11 avril 2027 comprend 71 séances, des fiches de mouvement et un carnet de suivi par semaine.

[Ouvrir Relais 24](https://sev4nk.github.io/relais-24/)

## Utilisation

Ouvrir l’application dans Safari sur iPhone ou Chrome sur Android. Utiliser le bouton Installer pour afficher les instructions d’ajout à l’écran d’accueil. Ouvrir une première fois l’application installée en ligne pour enregistrer ses fichiers.

Le suivi est conservé dans le stockage local du navigateur sur cet appareil. Pour changer d’appareil ou de navigateur, sauvegarder puis restaurer le fichier JSON depuis le menu en haut à droite. Conserver ce fichier personnel en lieu sûr. Les résultats ne sont pas envoyés au dépôt.

Les minuteurs fonctionnent au premier plan. Un écran verrouillé ou un navigateur en arrière-plan peut suspendre les signaux. Le guidage est destiné au travail physique hors piste. Ne jamais utiliser un téléphone en pilotant. Vérifier la préparation avec le médecin du sport et l’encadrement.

## Développement

Le site statique utilise des modules JavaScript natifs et ne nécessite aucune compilation. Démarrer un serveur local avec `python3 -m http.server 3000` et ouvrir http://localhost:3000/. Pour publier, activer GitHub Pages sur la racine de la branche main. Le service worker doit être servi en HTTPS ou en local. À chaque évolution des fichiers, mettre à jour la version du cache dans `sw.js`.

La police Manrope est distribuée sous licence SIL Open Font License 1.1, reproduite dans `assets/OFL.txt`.
