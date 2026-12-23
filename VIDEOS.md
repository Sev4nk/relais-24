# Démonstrations de renforcement

Les boucles montrent la version de chaque exercice utilisée dans les circuits. Les aplats rouges représentent les principales zones ciblées de façon schématique. Ils ne mesurent ni l’activation individuelle des muscles ni l’intensité à viser. Pour les exercices statiques, suis les temps de la séance.

| Mouvement | Repère à observer | Durée de la boucle |
| --- | --- | --- |
| [Squat](assets/movements/squat.mp4) | De profil, le bassin recule. De trois quarts, les genoux suivent les pieds. | 4 s |
| [Pression des coudes](assets/movements/wallPull.mp4) | Les coudes pressent le mur sans élan. Le rouge s’intensifie pendant la pression. | 4 s |
| [Écartement à l’élastique](assets/movements/bandPull.mp4) | La bande reste sous la ligne des épaules. Les mains reviennent lentement. | 4 s |
| [Pompe au mur](assets/movements/push.mp4) | Les mains restent en place, le corps s’incline en bloc. | 4 s |
| [Position de pilotage](assets/movements/rider.mp4) | Place le bassin en arrière et garde les mains détendues pendant le maintien. | 8 s |
| [Pont fessier](assets/movements/bridge.mp4) | Le haut du dos reste au sol, la montée s’arrête à l’alignement du buste et des cuisses. | 4 s |
| [Gainage sur le dos](assets/movements/slide.mp4) | Chaque talon glisse à son tour, bassin stable. | 8 s |
| [Pression des genoux](assets/movements/squeeze.mp4) | Le vêtement plié se comprime puis reprend sa forme. | 4 s |
| [Transfert latéral](assets/movements/shift.mp4) | Les deux pieds restent au sol. Repasse par le centre entre les côtés. | 8 s |
| [Bascule des hanches](assets/movements/hinge.mp4) | Les hanches reculent, la tête suit le buste. | 4 s |
| [Recul du menton](assets/movements/neck.mp4) | Le déplacement est petit et horizontal. Le rouge situe approximativement les muscles profonds. | 4 s |
| [Prise et relâchement](assets/movements/grip.mp4) | Les doigts se replient puis s’écartent, les poignets restent droits. | 4 s |
| [Gainage latéral](assets/movements/side.mp4) | Prends appui sur le coude et les genoux. Le minuteur inverse la vue pour montrer le côté demandé. | 8 s |

Les repères s’appuient notamment sur les travaux consacrés au [squat](https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/), à [l’écartement avec une bande](https://pubmed.ncbi.nlm.nih.gov/35391860/), aux [adducteurs](https://pubmed.ncbi.nlm.nih.gov/23945760/), à la [rétraction du menton](https://pubmed.ncbi.nlm.nih.gov/10025018/) et au [gainage latéral](https://pubmed.ncbi.nlm.nih.gov/33378740/). Les illustrations et les durées sont propres au programme.

## Sources et rendu

Les mouvements, angles de vue, accessoires et zones colorées sont créés pour Relais 24. Le maillage articulé provient de [MakeHuman, conversion HumanityOS](https://github.com/Shaostoul/Humanity/tree/5530e6ea72/assets/models/characters/makehuman), sous [CC0 1.0](https://raw.githubusercontent.com/Shaostoul/Humanity/5530e6ea72/assets/models/characters/makehuman/SOURCE.md).

Les fichiers publiés sont des MP4 H.264 sans piste audio, en 768 × 512 à 24 images par seconde. Une image WebP par exercice sert de vignette et de pose initiale en mode de réduction des animations. Le navigateur lit uniquement les fichiers du site.

## Régénérer les fichiers

Le générateur local utilise Node 24, Python avec Playwright, Chrome et FFmpeg avec libx264 et libwebp. Il est indépendant du site. Depuis `tools/movements`, lancer les commandes suivantes.

```sh
npm ci
node prepare.mjs
python render.py
```

Le script de préparation charge les deux fichiers MakeHuman de la révision indiquée et vérifie leur empreinte. Pour modifier un seul exercice, utiliser par exemple `python render.py squat`. Les poses et caméras sont dans `moves.js`, les zones dans `model.frag`. Lors d’un ajout, conserver le même ordre de mouvements dans les deux fichiers et actualiser la légende de `demos.js` ainsi que le cache de `sw.js`.
