# Virtual Physics Lab

A free, browser-based 3D physics lab for GCSE and A-level students who don't have access to a real lab.

- **Sandbox** — an empty bench and a full stock room. Students drag apparatus into place, hang things from
  clamps, connect leads terminal-to-terminal and build any experiment. Everything works: a real circuit
  solver (including capacitors, diodes and lamps), standing waves, laser interference and diffraction,
  refraction, springs and pendulums, free fall with an electromagnet and trapdoor, heating, gas laws,
  magnetic forces, induction and gamma counting.
- **Practicals** — all 12 AQA A-level required practicals and all 10 AQA GCSE physics required practicals. Students set up the apparatus
  and take the readings themselves, with three levels of help:
  - **Demo** – the lab sets up and runs each step while the student watches.
  - **Guided** – the student does each step; it ticks off automatically when their set-up is right, with
    hints and a "Show me" button.
  - **Independent** – just the aim, the kit and a results table; "Check my set-up" gives feedback.
- Results tables with calculated columns, graphs with best-fit lines, analysis and evaluation.
- Benches and results are saved in the browser. Works on Chromebooks, laptops, tablets and phones (mouse or touch).
- Graphics automatically simplify on slower devices. Add `?quality=low`, `?quality=medium` or `?quality=high`
  to the address to force a setting, and `?fps` to show a frame-rate meter (handy when trying a new device).
- No build step and no server: plain HTML/CSS/JS modules with [Three.js](https://threejs.org) bundled in `site/vendor/`.

Live site: https://tha0ms.github.io/virtual-physics-lab/

## Project layout

```
site/
  index.html, css/style.css
  js/
    main.js               app shell, inventory, routing (#/sandbox, #/practicals, #/practical/<id>/<mode>)
    lab.js                renderer, camera, lighting, highlighting, camera moves
    room.js               the room and benches
    practical.js          the practical engine (Demo / Guided / Independent, results table, graph)
    graph.js              scatter graph + best-fit line
    apparatus/
      kit.js              shape helpers (boxes, LCDs, scales, leads, terminals…)
      models.js           3D models (measuring, mechanics, electricity…)
      models2.js          3D models (components, waves & optics, fields, gases, nuclear)
      models3.js          3D models (trolley, runway, light gates, data logger, density, refraction, infrared)
      catalogue.js        name, category, description, how-to-use and resolution for each item
    sim/
      world.js            items on the bench, attachments (sockets/plugs), leads, nets, save/load
      behaviours.js       how each item behaves: terminals, sockets, controls, circuit elements, physics
      behaviours2.js      more behaviours: dynamics and light gates, density, insulation, refraction, infrared
      circuit.js          nodal-analysis circuit solver (R, sources, diodes, lamps, capacitors)
      interact.js         drag & drop, snapping, wiring, selection
      inspector.js        the floating controls card for the selected item
    practicals/
      index.js            the list of practicals
      helpers.js          shared helpers for writing practicals
      alevel1.js          AQA A-level RP1–6
      alevel2.js          AQA A-level RP7–12
      gcse.js             AQA GCSE physics required practicals
```

## Run it locally

```bash
python3 -m http.server 8000 --directory site
```

Then open http://localhost:8000.

## Add apparatus

1. Write a model function in `site/js/apparatus/models2.js` (origin at the centre of its base, metres).
2. Add an entry in `site/js/apparatus/catalogue.js` (id, name, category, levels, summary, howTo, build).
3. Give it behaviour in `site/js/sim/behaviours.js`:
   - `terminals: [{ id, pos: [x, y, z], dir?, kind? }]` – where leads plug in (`kind: 'mech'` for strings, `'signal'` for GM tubes)
   - `sockets: (item) => [{ id, type, pos }]` and `plug: { types, offset }` – what it can hold, and what it can be fitted onto
   - `init`, `controls(item, world)`, `apply(item)` – state and the controls in its card
   - `circuit(item)` – circuit elements, e.g. `{ type: 'R', a: 'a', b: 'b', R: 10 }`
   - `update(item, world, dt)` (physics, sim time) and `frame(item, world, dtReal)` (visuals)

## Add a practical

Copy one from `site/js/practicals/alevel1.js` and add it to `PRACTICALS` in `index.js`. A practical has:

- `kit` – apparatus the student will need (shown at the top of their list)
- `steps` – each with `title`, `text`, optional `hint`, `check(c)` (return `true`, or a short message saying
  what's wrong) and `demo(c)` (performs the step: used by Demo mode and the "Show me" button).
  Steps with `phase: 'do'` are about taking readings rather than set-up.
- `task` – the brief shown in Independent mode
- `table` – columns; `calc(row, rows)` makes a calculated column
- `graph` – `x`, `y`, labels, and `describe(fit, c)` to explain the gradient
- `analysis`, `evaluation`

The check/demo context `c` has helpers such as `c.find(type)`, `c.role(name, type, {x, z, state})`,
`c.attach(child, parent, socket)`, `c.wire(a, terminal, b, terminal, colour)`, `c.set(item, key, value)`,
`c.joined(...)`, `c.series(a, b)`, `c.across(meter, component)`, `c.record(row)` and `c.lcd(item)`.

## Hosting

Hosted free on GitHub Pages. `.github/workflows/pages.yml` publishes `site/` on every push to `main`.

To publish changes from a new session or computer:

```bash
git clone https://github.com/Tha0ms/virtual-physics-lab.git
```

then edit, commit and `git push` — the site updates about a minute later.
