# Add a topic

Each topic is one folder under topics/ with the same shape. Copy topics/simple-machines, rename it (for example grasp-a-graph), then change the content.

### Checklist
- Copy the folder and change topic.json: title, blurb, byline, list of handouts, games and adult pages.

- Add the topic to topics.json at the top of the repo so it gets a card on the home page.

- Handouts: copy handouts/source/sciencehandout.sty and one handout as a pattern. Change the title, the series name in \date, and the colour if you like. Compile with pdfLaTeX twice, put the PDFs in handouts/.

- Question bank: write bank/questions.json with the same fields: id, topic, handout, kind (identify or concept), points, machine (identify only, any label to mix by), question, options (3), answer (0 to 2), why.

- Games: copy games/detective.html and games/station.html. They read the bank, so they work for any topic. Change the titles and the paths.

- Physics: if the topic needs its own rules, copy physics/ as a new Rust crate, add it to the workspace in Cargo.toml, and add test vectors to tests/vectors.json.

- Adult pages: write a coach guide, parent page and station kit in the same style, put the PDFs in adult/.

- Run cargo test and node --test tests/engine_js.test.mjs, open the site locally, then push.

### Open the site on your computerPages use modules, so open them through a small web server, not by double-clicking: run python3 -m http.server 8000 in the repo folder and visit http://localhost:8000.

