# Logo Vertika

Symbole : des repères de coupe autour d'un format vertical 9:16, coupé par un trait jaune.
Nom : Archivo, graisse 700, largeur 68 %, approche −0,01 em, converti en tracés
(il s'affiche à l'identique sans la police installée).

## Quel fichier pour quel usage

| Fond | Fichier |
| --- | --- |
| Clair (papier `#f5f7f4`, blanc) | `svg/vertika-logo-fond-clair.svg` |
| Sombre (`#0f1915`, noir) | `svg/vertika-logo-fond-sombre.svg` |
| Vert tapis (`#1f4a3f`) | `svg/vertika-logo-fond-vert.svg` (symbole sans carré) |
| Impression une couleur, gravure, fax | `svg/vertika-logo-mono-noir.svg` |
| Avatar de réseau social | `png/vertika-symbole-1024.png` (supporte le recadrage rond) |
| Logiciels sans SVG (Word, e-mails) | `png/…-1024w.png` |

## Règles

- **Le jaune `#ffd23f` va toujours sur du vert ou du sombre.** Sur fond clair, son contraste
  n'est que d'environ 1,4:1 : c'est pour cela que le symbole garde son carré vert sur fond clair.
- **En dessous de 24 px, utiliser `svg/vertika-symbole-16px.svg`**, dessiné au pixel près.
  Le symbole normal devient flou à ces tailles.
- **Zone de protection :** autour du logo, laisser vide au moins la moitié de la hauteur du symbole.
- **Taille minimale du logo complet :** 24 px de haut à l'écran, 8 mm à l'impression.
- Ne pas étirer, incliner, recolorer, ni changer l'écart entre le symbole et le nom.

## Couleurs

| Nom | Hex | Rôle |
| --- | --- | --- |
| Tapis | `#1f4a3f` | Carré du symbole, fonds de marque |
| Jaune | `#ffd23f` | Trait de coupe, uniquement sur vert ou sombre |
| Papier | `#f5f7f4` | Repères de coupe, nom sur fond vert |
| Encre | `#13201b` | Nom sur fond clair |

## Intégration web

Copier le contenu de `web/` dans `apps/web/public/`, puis dans le `<head>` (`app/root.tsx`) :

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#1f4a3f">
```

`favicon.svg` est la version au pixel près : les navigateurs l'affichent dans l'onglet à 16 px
(32 px sur écran haute densité), où elle reste nette. Les icônes d'app sont en plein cadre :
iOS et Android arrondissent eux-mêmes les angles. `icon-maskable-512.png` garde le symbole
dans la zone sûre de 80 % qu'Android exige pour les icônes adaptatives.

## Police

Archivo, © The Archivo Project Authors (Omnibus-Type), licence SIL Open Font License 1.1 (`LICENCE-Archivo-OFL.txt`) :
usage commercial et conversion en tracés autorisés.
