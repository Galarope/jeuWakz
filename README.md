# Donjon Clicker

Clicker dark fantasy en pixel art, fait avec React (Vite) : 40 héros, des boss et des expéditions.

```bash
npm install
npm run dev      # serveur de développement
npm run build    # génère le site dans dist/
npm run preview  # teste le build
```

Pour mettre le jeu en ligne, publier le contenu de `dist/`.

## Organisation

- `src/game/` : héros, boss, formules et sauvegarde (réglages de l'équilibrage dans `balance.js`)
- `src/components/` : interface
- `public/` : pixel arts (crédits dans `public/art/CREDITS.txt`) et son
