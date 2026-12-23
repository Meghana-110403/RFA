# Saffron

Saffron is a recipe finder for 15 world cuisines. You can search by dish, diet and cooking time, then cook from the recipe step by step.

It is plain HTML, CSS and JavaScript with no build step. Recipes come from the [Spoonacular API](https://spoonacular.com/food-api).

## Run it

1. Get a free API key from [Spoonacular](https://spoonacular.com/food-api).
2. Copy `config.example.js` to `config.js` and paste your key into it.
3. Open `index.html` in a browser.

`config.js` is ignored by Git, so your key stays on your computer.

## Features

- Search by dish, cuisine, diet and cooking time
- Ingredient amounts that adjust to the number of servings
- Cooking mode: one step at a time, with timers taken from the recipe text
- Saved recipes, kept in the browser as an ID, title and image, as Spoonacular's terms require
- Links to any search or recipe
- Four colour palettes and a 3D crocus that respects the reduced motion setting

Recipes that arrive without a method or measurements are left out of search results.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css` | Page structure, styles and colour palettes |
| `script.js` | Search, recipes, saved recipes and links |
| `cook.js` | Cooking mode and timers |
| `bloom.js` | The 3D crocus |
| `api/` | Server functions that keep the API key private online |
| `lids.js` | Cuisine illustrations |
| `vendor/three.min.js` | [Three.js](https://threejs.org) r160 (MIT licence) |

## Deploy to Vercel

Import the repository in Vercel with the default settings and add an environment variable named `SPOONACULAR_API_KEY`. The functions in `api/` add the key to each request, so visitors never see it.
