# Ohmwork Lab

*Do your Ohmwork.* Formerly Virtual Physics Lab.

A free, browser-based 3D physics lab for GCSE and A-level students who don't have access to a real lab.

- **Practicals** — 54 of them, covering the AQA, Edexcel and OCR specifications at GCSE and A-level, plus extra
  practice. There are three ways to do each one:
  - **Watch** – the practical is acted out a step at a time: apparatus flies into place, leads draw themselves, labels are
    pinned to what matters, readings fill a table, then the graph is plotted and the answer worked out on a whiteboard.
  - **Guided** – one step at a time, checked as they go, with hints and a "Show me" button.
  - **Independent** – just the aim, the kit and a results table; "Check my set-up" gives feedback.
- **Risk assessments** — every practical has its own hazards, with G-clamps and safety specs to use.
- **Write-ups and marks** — students write up the practical and it is marked the way AQA, Edexcel or OCR would look at it,
  with the A-level practical criteria (CPAC). Watch shows a model answer for each course. The marker looks for key ideas, so
  it is practice feedback, not an official mark.
- **Progress and classes without accounts** — work stays in the browser. Students can send a teacher a code or file, and the
  teacher's class view keeps it on the teacher's own device. Nothing is sent to a server.
- **First person** — students walk round the lab (WASD, arrow keys or a touch stick), open labelled cupboards, pick up
  apparatus and carry it to the bench in their hand.
- **Real measuring** — instruments are worked and read by the student. The micrometer has a ratchet, a thimble and its own
  zero error; other scales have parallax. The app says whether a reading is right and what went wrong, not the answer.
- **Sandbox** — an empty bench and cupboards full of apparatus. Circuits, waves, optics, mechanics, heating, gases, fields and
  radiation all behave as they should.
- **Magnets** — bar magnets and plotting compasses. Magnets attract, repel and turn each other from about 2 cm away. Every magnet's field adds to the others and to the Earth's; compasses swing and
  settle, can mark the paper and walk along a field line, and Invisible draws the whole field (`sim/magnets.js`). Iron filings are sprinkled on a clear
  sheet that magnets slide under; each tap lets them turn along the field and link into chains.
- Results tables with calculated columns, graphs with best-fit lines, analysis and evaluation.
- Work is saved in the browser, and online for anyone who signs in. Works with a mouse or touch on Chromebooks, laptops, tablets and phones.
- The 3D engine only loads when someone opens the lab, only draws when something changes, and simplifies itself on slow
  devices. Add `?quality=low`, `medium` or `high` before the `#` in the address to force a setting, or `?fps` for a meter.
- No build step: plain HTML, CSS and JavaScript modules. [Three.js](https://threejs.org) (MIT) and the
  Atkinson Hyperlegible Next font (OFL) are bundled in `site/vendor/`.

The board codes were compiled from published summaries of the specifications. Check them against the official documents.

Live site: https://ohmworklab.pages.dev/

## Screens and links

| Address | Screen |
|---|---|
| `#/` | Home |
| `#/practicals?board=OCR&level=GCSE&topic=Waves` | Library, with any filters |
| `#/practical/<id>` | Start page: aim, kit, variables, safety, choice of help |
| `#/practical/<id>/guided` (or `demo` for Watch, `independent`) | The lab, running that practical |
| `#/sandbox` | Free build |
| `#/progress` | A student's own progress |
| `#/class` | For teachers: set work and collect progress |
| `#/set?class=10B&p=g-iv,g-waves&due=2027-01-15` | A list of practicals set by a teacher |
| `#/privacy`, `#/safety`, `#/terms` | The small print |

## Project layout

```
site/
  index.html, css/style.css
  img/                    pictures rendered from the lab: p = practicals, a = apparatus
  js/
    main.js               router
    pages.js              home, library and start page
    labscreen.js          the lab screen: kit list, finding apparatus, tools, wiring bar
    walk.js               first-person walking, looking and leaning over the bench
    hand.js               the gloved hand and its poses
    cupboards.js          the apparatus cupboards and what is on the shelves
    purgatory.js          what is behind the door
    instruments.js        close-up instruments the student operates and reads
    practical.js          the guide and results table, Watch mode and live checks
    report.js             the Safety and Write-up tabs
    marking.js            marks a write-up for each board, and writes model answers
    progress.js           progress codes, classes and set work (no server)
    people.js             progress, teacher, privacy, safety and terms pages
    stage.js              acting out a demo: things flying in, leads being drawn, pinned labels
    board.js              the whiteboard where Watch plots the graph
    ui.js                 shared helpers
    feedback.js           the feedback box: sends a private note, or text to copy
    online.js             the live count, signing in, and saving work to an account
    account.js            the account page
    moved.js              sends visitors on from the old address
    wave.js               the pendulum wave on the home page
    lab.js, room.js       renderer, camera and the room
    graph.js              scatter graph with best-fit line
    calipers.js           the vernier calipers close-up: outside, inside and depth, and what to say about each kind of mistake
    shine.js              what metal and glass reflect: a copy of the room with bright windows and lights
    apparatus/            3D models (models*.js) and the catalogue of names and descriptions
    sim/
      world.js            items on the bench, attachments, leads, save/load
      behaviours*.js      how each item behaves: terminals, sockets, controls, circuit elements, physics
      circuit.js          nodal-analysis circuit solver
      interact.js         dragging, snapping, wiring, selection
      inspector.js        the settings card for the selected item
    practicals/
      specs.js            exam-board codes and topics
      index.js            the list of practicals
      watch.js            what Watch says and labels at each step
      safety.js           hazards, harm and controls for each practical
      trends.js           the conclusion each practical should reach
      alevel1.js, alevel2.js, gcse.js, boards.js, more.js
```

## Run it locally

```bash
python3 -m http.server 8000 --directory site
```

Then open http://localhost:8000.

## Add apparatus

1. Write a model function in `site/js/apparatus/models2.js` (origin at the centre of its base, metres).
2. Add an entry in `site/js/apparatus/catalogue.js` (id, name, category, levels, summary, howTo, build), and a 240 × 180
   picture at `site/img/a/<id>.webp`.
3. Give it behaviour in `site/js/sim/behaviours.js`:
   - `terminals: [{ id, pos: [x, y, z], dir?, kind? }]` – where leads plug in (`kind: 'mech'` for strings, `'signal'` for GM tubes)
   - `sockets: (item) => [{ id, type, pos }]` and `plug: { types, offset }` – what it can hold, and what it can be fitted onto
   - `init`, `controls(item, world)`, `apply(item)` – state and the controls in its card
   - `circuit(item)` – circuit elements, e.g. `{ type: 'R', a: 'a', b: 'b', R: 10 }`
   - `update(item, world, dt)` (physics, sim time) and `frame(item, world, dtReal)` (visuals)

## Add a practical

Copy one from `site/js/practicals/more.js`, add it to `PRACTICALS` in `index.js`, and give it a topic and any board codes
in `specs.js`. Save a 640 × 400 picture as `site/img/p/<id>.webp`. A practical has:

- `kit` – apparatus the student will need (shown at the top of their list)
- `steps` – each with `title`, `text`, optional `hint`, `check(c)` (return `true`, or a short message saying
  what's wrong) and `demo(c)` (performs the step: used by Watch and the "Show me" button).
  Steps with `phase: 'do'` are about taking readings rather than set-up.
- `task` – the brief shown in Independent mode
- `table` – columns; `calc(row, rows)` makes a calculated column
- `graph` – `x`, `y`, labels, and `describe(fit, c)` to explain the gradient
- `analysis`, `evaluation`

Then add its script to `watch.js`: one line per step with a short title, a sentence or two, and the labels to pin on. Watch
adds the graph and answer steps itself.

Add its hazards to `safety.js` and its conclusion to `trends.js` too. They feed the risk assessment and the model write-up.

The check/demo context `c` has helpers such as `c.find(type)`, `c.role(name, type, {x, z, state})`,
`c.attach(child, parent, socket)`, `c.wire(a, terminal, b, terminal, colour)`, `c.set(item, key, value)`,
`c.joined(...)`, `c.series(a, b)`, `c.across(meter, component)`, `c.record(row)` and `c.lcd(item)`.

## Security

A Content-Security-Policy in `index.html` lets only this site's own files load or run. If you change the import map, update
its `sha256` in the policy. The server code is in `functions/` and `lib/`: the feedback inbox, the live count and accounts. There is no analytics and no third-party script, and progress codes are checked and
escaped before they are shown.

## Leaderboard and stats

`js/stats.js` keeps the tallies and `js/points.js` turns them into points, both on the page and on the server. `js/compete.js` is the
leaderboard page and the scale race. `functions/board.js` sends the top 50 to people who are signed in, and `functions/account.js`
works out each score from saved marks. A determined student could still fake a saved mark, so treat it as fun.

## Feedback inbox

`functions/feedback.js` takes notes from the feedback box into a private database. They can't be read from the web. To read them:

```bash
npx wrangler@4 d1 execute ohmwork-notes --remote --command "SELECT * FROM notes ORDER BY at DESC"
```

## Accounts and the live count

`functions/live.js` counts open pages. `functions/account.js` handles accounts: Google (asking for an anonymous id only) or
an email address and password, a username, and saved work. Google sign-in switches on when `GOOGLE_CLIENT_ID` is set in `wrangler.toml`.
Email sign-in switches on when the project has a secret called `PEPPER`. Never change that secret: everyone who joined with an
email address would be locked out. Addresses and passwords are scrambled in the browser (`site/js/online.js`) and again on the
server, and no emails are sent. The tables are in `db/schema.sql`:

```bash
npx wrangler@4 d1 execute ohmwork-notes --remote --file db/schema.sql
```

## Owner's page and visit counts

`#/admin` shows visits, where they came from, what gets used, accounts and feedback. It opens only for the Google account in the
`ADMIN_EMAIL` secret (`functions/admin.js`). `functions/count.js` adds to daily totals, with no ids and nothing stored on the device.
Add `?from=some-name` to a link to see how many visits it brings.

## Saved labs and the community page

`js/labs.js` saves sandbox benches (up to 20) and runs `#/labs` and `#/community`. `functions/community.js` stores shared labs. Nothing
appears until the owner approves it on `#/admin`, there are no comments, messages or uploaded pictures, and three reports take a lab
down until it is checked. `js/bench.js` rebuilds every shared lab from known apparatus and plain settings; a new apparatus must be added
to its list.

The community page always shows the labs in `js/ready.js`, which we built (pictures in `img/labs/`). "Copy link" puts a whole lab into the
address after the `#`, so it never reaches the server; `cleanBench` checks it when it is opened.

Sharing with everyone on that page needs `COMMUNITY = "on"` in `wrangler.toml` (on since 20 December 2026); set it to "off" to hide shared
labs at once. Letting people share with each other brings in the UK's Online Safety Act, so keep Ofcom's risk and children's access
assessments up to date.

## Challenges, exams and seeing the invisible

- `js/sim/unseen.js`: the Invisible button. It only reads the experiment, never changes it.
- `js/faults.js`: Find the fault. Each has `done()`, which is true only when the experiment really works. Points are in `js/points.js`.
- `js/mystery.js` and `functions/mystery.js`: the weekly mystery. The value comes from `PEPPER`, so nobody can work out next week's from this code.
- `js/exam.js`: timed papers made from a student's own readings, or from `js/samples.js`, which `tools/build-pages.mjs` writes.

## Pages for search engines

Everything after `#` in an address is invisible to Google, so each practical and course also has a plain page in `site/practicals/` and
`site/*.html`, plus `sitemap.xml`. They are made from the same files the lab uses. After changing a practical or `js/questions.js`, run:

```bash
node tools/build-pages.mjs
```

`tools/results.json` holds one set of readings from the lab for each practical.

## Hosting

Hosted free on Cloudflare Pages as the project `ohmworklab`. To publish, sign in once with `npx wrangler@4 login`, then:

```bash
npx wrangler@4 pages deploy --branch main
```

The old address, https://tha0ms.github.io/virtual-physics-lab/, still gets a copy from `.github/workflows/pages.yml` on every
push. It sends visitors to the new address, unless they have work saved in that browser.

To publish changes from a new session or computer:

```bash
git clone https://github.com/Tha0ms/virtual-physics-lab.git
```

then edit, commit, `git push` and deploy as above.
