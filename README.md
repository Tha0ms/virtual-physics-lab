# Virtual Physics Lab

A free, browser-based 3D physics lab for GCSE and A-level students who don't have access to a real lab.
Students can explore real school apparatus and click through required practicals step by step:
aim, variables, safety, method, readings, results table, graph and evaluation.

- **No build step, no server code.** Plain HTML, CSS and JavaScript (ES modules) with [Three.js](https://threejs.org) bundled in `site/vendor/`, so it never depends on another CDN.
- **Works on Chromebooks, laptops, tablets and phones** in any modern browser with WebGL.
- **Free hosting** on GitHub Pages (see below).

## Project layout

```
site/                       ← everything that gets published
  index.html
  css/style.css
  js/
    main.js                 app controller, routing (#/explore, #/practicals, #/practical/<id>/<step>)
    lab.js                  renderer, camera, picking, highlighting, camera moves
    room.js                 the room, benches, whiteboard, posters
    explore.js              lays every piece of apparatus out on the benches
    runner.js               runs a practical step by step; results table + graph
    graph.js                scatter graph with line of best fit
    apparatus/
      kit.js                shape helpers (boxes, cylinders, LCD screens, scales, leads…)
      models.js             3D models of each piece of apparatus
      catalogue.js          name, description, how-to-use and resolution for each item
    practicals/
      index.js              list of practicals (+ "coming soon" list)
      force-extension.js    worked example: Hooke's law
  vendor/three/             Three.js r170 (MIT licence)
.github/workflows/pages.yml deploys site/ to GitHub Pages on every push to main
```

## Run it locally

Any static file server works (ES modules don't load from `file://`):

```bash
python3 -m http.server 8000 --directory site
```

Then open http://localhost:8000.

## Add a practical

1. Copy `site/js/practicals/force-extension.js` to a new file, e.g. `resistance-of-a-wire.js`.
2. Fill in the metadata: `id`, `title`, `levels`, `aim`, `apparatus`, `variables`, `safety`, `theory`.
3. In `setup(ctx)`, place apparatus with `ctx.add('<apparatusId>', options, [x, y, z], rotationY)`.
   Positions are in metres; `y` is measured from the bench top. Return an object holding anything
   your steps need (it is passed to every step as `s`).
4. Write `steps`. Each step can have:
   - `title`, `body` (HTML string, or `(s, ctx) => html`)
   - `view` — camera `{ position, target }` or `(s, lab) => view`
   - `highlight` — keys in your state object, or apparatus ids, to pulse
   - `actions` — buttons: `{ label, primary, enabled(s, ctx), run(s, ctx) }`
   - `status(s, ctx)` — a hint line under the buttons
   - `show: ['table']` and/or `['graph']`
5. Describe the results table (`results.columns`, with optional `calc` for derived columns) and the
   graph (`graph.x`, `graph.y`, `graph.describe`). Record readings with `ctx.record({...})`.
6. Import it in `site/js/practicals/index.js`, add it to `PRACTICALS`, and remove it from `PLANNED`.

Deep link to any step: `#/practical/<id>/<step>`.

## Add apparatus

1. Write a model function in `site/js/apparatus/models.js` (origin at the centre of its base, units in metres).
2. Add an entry in `site/js/apparatus/catalogue.js` with `id`, `name`, `category`, `levels`, `summary`, `howTo`, `resolution`, `tips` and `build`.
It appears automatically in "Explore the lab".

## Hosting (free, always on): GitHub Pages

1. Create a **public** repository on GitHub and push this folder to its `main` branch.
2. In the repository go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` publishes `site/` on every push.
   The site will be at `https://<username>.github.io/<repository>/`.

GitHub Pages is free for public repositories, has no sleep or cold starts, and serves over HTTPS.
