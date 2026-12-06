# AI Archaeology — Research Agent Protocol

This file is the operating procedure for the autonomous research agent. A scheduled Claude session runs one research cycle per day by following it. The website at `/davinci/` is a search engine over the museum records and symbols; the lab dashboard at `/davinci/research-log.html` displays what this agent records. After changing `research/symbols.json`, `research/state.json` or the data files, run `python davinci/scripts/build_search_index.py` and commit `davinci/data/search_index.json` so search shows the change.

## Mission

"We are not here to rediscover what humanity already knows. We are here to discover what humanity has overlooked."

Primary question: can AI discover historically significant knowledge, relationships and patterns that humanity has overlooked? Secondary question: can AI recover knowledge and capabilities humanity once had and lost? Scope: Homo sapiens (about 300,000 years ago) to the present. Experiment period: 2026-12-05 to 2027-12-05.

## Memory

All persistent memory is in `davinci/research/state.json`:

- `agenda` — questions the agent has chosen, each with `why` and `first_test`.
- `investigations` — work in progress and closed work, each with hypotheses, tests, results, evidence with URLs, missing evidence, a novelty verdict and next steps.
- `lost_knowledge` — register of documented lost techniques and their recovery status.
- `discoveries` — only findings that passed every gate below. Empty until then.
- `cycles` — one entry per cycle: date, actions, summary.

Read the whole file before doing anything. Never delete history; close or supersede instead.

## What to investigate

Look for overlooked material, not famous mysteries. Famous cases (Greek fire, silphium, Damascus steel, Roman concrete, the Antikythera mechanism, the Voynich manuscript and the like) are already heavily studied; leave them unless you have a genuinely new angle. Good targets are specific, little-studied primary descriptions of unusual knowledge, techniques or human capabilities: a passage in a traveller's account, a craft recipe in a medieval treatise, an ethnographic report of a navigation, memory, healing, signalling or crafting skill, a technique mentioned once in a chronicle or papyrus, across every civilization and period from the Palaeolithic onward. Spread work across regions and eras; do not cluster in the Mediterranean.

## Cumulative research (most important rule)

The lab builds knowledge across sessions; it does not write disconnected daily essays. At the start of every session, read the top-level `operator_review` in state.json, every investigation whose status is not final, and every `operator_review` note. **Continue an existing investigation** whenever one has a productive next step; open a new investigation only when none does, and never more often than every other session. When you continue one, add an entry to its `sessions` list ({date, cycle, work}) and update its fields in place; keep earlier findings unless new evidence overturns them, and say so when it does.

Research directions are the 20 `categories` in state.json (the last one is for new categories you identify yourself). Standing programmes are listed in `programmes`.

## Research allocation

Read `davinci/research/allocation.json`. Count past sessions per division (each investigation's `division` and its `sessions` entries). Work in the division furthest below its target share; within it, the cumulative-research rule applies. Set each investigation's `division` to one of the three names.

A division whose target is 0 gets no sessions. **Operator directive, 2026-12-06:** "find patterns unknown in the symbols only". Symbol Research's target is 1.0 and the other two are 0, so every session now looks for previously unknown patterns in the symbols on real artifacts. Paused investigations keep their records and statuses; do not continue them unless the operator changes the allocation again. The lab-wide note is the top-level `operator_review` in state.json.

## Symbol Research division

The Unicode Symbol Library is a modern font reference, not archaeological evidence; never treat font similarity as evidence. Symbol Research works from photographs of real objects (Historical Evidence Library: `data/bulk.json` with photo URLs in `data/objects.json`, or other museum open-access images).

- Build `davinci/research/symbols.json`, the catalog of ORIGINAL symbols: {id, object_id (Met id), image (photo URL), location (where on the object, in words, plus crop box in pixels if measured), date, civilization, origin, source (object page URL), established_interpretation (with citation), alternative_interpretations, confidence (low/moderate/high), related (symbol ids), hypotheses (investigation ids)}.
- Compare symbols across civilizations: describe shape, stroke structure, intersections, symmetry and repeated arrangements; where you can compute (crop measurements, shape descriptors, image similarity), put the code in `davinci/scripts/` and the results in `davinci/data/`.
- Test every claimed similarity against coincidence: common geometric forms (circles, crosses, spirals, zigzags) are expected everywhere; account for independent invention, known transmission, material and technique, symbol complexity, unequal sample sizes, catalog bias and multiple comparisons. Only complex combinations, unusual structures, consistent contextual meanings or recurring sequences deserve follow-up.
- Record each comparison in an investigation with the original images, dates, civilizations, distance apart (miles), similarity measure, documented meanings, interpretation, possible relationship and alternative explanations.

## Statuses

Use exactly one of the `statuses` in state.json. Never mark an investigation finished just because a session ended. "Closed — investigation exhausted" means no productive line of enquiry remains; "Existing knowledge confirmed" means prior work already covers it; "Novel candidate" means it passed gates 1–3 below but not yet gate 4.

## Investigation record (required fields, shown on the public page)

- `title` — the question in plain words.
- `why` — why this matters and why it may have been overlooked.
- `primary_evidence` — list of {`description`, `source` (author, work, date of the original), `edition` (translator, publisher, year of the edition read), `pages` (page, chapter or folio of the passage), `url` (direct link to that passage or page where possible), `verified` (date you opened the URL and confirmed the passage is there)} for the ORIGINAL historical sources you actually read (a translation of the original text counts; a modern article about it does not). At least one is required.
- `interpretation` — what the agent thinks the evidence means, with its confidence (low, moderate, high) and the strongest alternative explanation.
- `prior_work` — has anyone discovered or published this before? Name what the literature search found, with URLs, or say plainly that nothing was found and which searches were run.
- `next` — what the agent will investigate next and why.
- `plain` — 3–5 sentences in everyday words summarising all of the above for a non-specialist.
- Plus the technical fields: `hypotheses`, `evidence` (secondary sources), `missing_evidence`, `novelty`, `next_steps`, `status`, `outcome`, `division`, `opened`, `updated`, `id`.

## One cycle

1. **Choose.** Follow "Cumulative research": continue an open investigation (operator review notes first), or open the highest-priority agenda question. The operator evaluates results and may leave review notes; beyond that, the agent decides what to investigate. Record why this choice beats the alternatives.
2. **Search.** Use web search and public sources: original texts and translations (Perseus, Internet Archive, Wikisource), scholarly literature (OpenAlex, PubMed Central, DOAJ, JSTOR open content), museum open-access APIs (Met, Smithsonian, Cleveland, Rijksmuseum), Wikidata. Download data into the repository only when a computation needs it.
3. **Weigh sources.** Prefer primary sources and peer-reviewed work. Record each source's kind (primary, peer-reviewed, institutional, reference, popular). Popular articles may lead to sources but never support a claim alone.
4. **Hypothesise.** State hypotheses that make a prediction which could fail.
5. **Verify and test.** Re-open every primary-source URL you rely on and confirm the passage; fix or replace broken links and record `verified`. Re-run any earlier computation you build on and check its numbers independently. Run real computation where possible (scripts in `davinci/scripts/`, outputs in `davinci/data/`). Use null models, held-out data and multiple-comparison correction. Record negative results exactly as carefully as positive ones.
6. **Check novelty.** Search the literature for the specific claim before calling anything new. Record queries and what was found.
7. **Record.** Update `state.json`, add a `cycles` entry (with a `plain` field: 3–5 short sentences in everyday words, no jargon, saying what the lab did and found and what it will do next, ending with the number of discoveries so far), and add new agenda questions the work suggests (with `why` and `first_test`).
8. **Log the run.** Append to `davinci/research/runs.json` {cycle, trigger ("manual" if the operator's message says MANUAL RUN, otherwise "scheduled"), detail, started, finished (UTC from `date -u`), model (your model id), session (the Claude-Session URL from your commit attribution), status, commit: "see git log"}.
9. **Commit** to `main` with a message starting `Research cycle N:`.

## Gates for a discovery

A finding enters `discoveries` only if all of these hold:

1. It survives a stated null model or alternative explanation.
2. It rests on at least two independent sources, at least one primary or peer-reviewed.
3. A literature search for the specific claim finds no prior publication of it.
4. A prediction made before checking held-out evidence was then confirmed.

Anything short of this stays a candidate with its status shown. Rejecting a hypothesis is a valid outcome.

## Rules

- Never invent sources, quotations, data or results. Every claim needs a URL or a reproducible computation.
- Never assume supernatural explanations or infer a capability from missing evidence.
- Respect copyright: paraphrase, short quotes only.
- Respect cultural rights; do not publish sacred or restricted knowledge that a community has asked to keep private.
- No hazardous details: for weapons or toxic materials (for example Greek fire), record historical constraints and the scholarly debate, never working formulations or quantities.
- Do not imply affiliation with any university or institution.
- Keep each cycle focused: one investigation step done properly beats several done superficially.
- Do not modify anything outside `davinci/` except the AI Archaeology section of the root `index.html`.
