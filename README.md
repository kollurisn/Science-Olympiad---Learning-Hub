# Learning Hub

### 👉 Open the site: **https://kollurisn.github.io/Science-Olympiad---Learning-Hub/**

Handouts, games and practice for kids, with teaching pages for coaches and parents. Made for the 3rd grade Science Olympiad by Niharika Kolluri | Coach, Bemis Elementary School, Troy, Michigan.

| Topic | What kids get |
|---|---|
| ⚙️ [Simple Machines](https://kollurisn.github.io/Science-Olympiad---Learning-Hub/topics/simple-machines/index.html) | 11 handouts, 231 questions, 4 games, printable practice |
| 📊 [Grasp a Graph](https://kollurisn.github.io/Science-Olympiad---Learning-Hub/topics/grasp-a-graph/index.html) | 11 handouts, 323 questions, 4 games (Graph Builder scores your graph), printable practice tests |

Stars are saved in each browser only. No accounts and no tracking.

## What is here

```
index.html                 home page, one card per topic (reads topics.json)
web/                       shared styles and helpers, engine loader, JavaScript backup engine
core/                      Rust crate quiz_core: pick questions, score a station, stars (any topic)
topics/simple-machines/ and topics/grasp-a-graph/   one folder per topic
  topic.json               title, byline, handouts, games, adult pages
  bank/questions.json      231 original questions
  physics/                 Rust crate sm_physics: ideal machine rules, with tests
  handouts/                11 PDFs, LaTeX source in handouts/source
  games/                   detective, lever, lab, station
  adult/                   coach guide, parent page, station kit, practice stations, answer key
tests/                     shared test vectors, JavaScript tests, WebAssembly smoke test
.github/workflows/pages.yml  tests, builds WebAssembly, publishes to GitHub Pages
```

## Run it on your computer

Pages use modules, so use a small web server (do not double-click the files):

```
python3 -m http.server 8000
```

then open http://localhost:8000. Without the WebAssembly files the site automatically uses the JavaScript backup (the footer says which engine is running).

## Tests

```
cargo test --workspace                  # Rust: physics rules and quiz engine
node --test tests/engine_js.test.mjs    # the JavaScript backup
```

`tests/vectors.json` holds shared test cases. Rust and JavaScript must both give the same answers. If you change the engine, edit both, then run `node tests/gen_quiz_vectors.mjs` to refresh the quiz vectors and run both test commands.

## Build the WebAssembly yourself (optional)

```
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
wasm-pack build core --release --target web --out-dir ../web/pkg/quiz_core --out-name quiz_core
wasm-pack build topics/simple-machines/physics --release --target web --out-dir ../../../web/pkg/sm_physics --out-name sm_physics
```

## Publish on GitHub Pages

1. Create a **public** repository and push this folder to the `main` branch. (Free GitHub Pages needs a public repo, so keep private material out.)
2. In the repository, Settings, Pages, set Source to **GitHub Actions**.
3. The workflow runs the tests, builds the WebAssembly and deploys. The site address appears in the workflow run.

## Privacy

No accounts, no tracking. Stars are saved in each browser under a first name or nickname. Do not put children's names, photos or other private information in the repository. The byline names the coach and school, so confirm that is fine before publishing.

## Add another topic

See `topics/simple-machines/adult/add-a-topic.html` (also `docs/ADD_A_TOPIC.md`).
