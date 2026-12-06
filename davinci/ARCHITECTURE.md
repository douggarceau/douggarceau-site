# AI Archaeology — discovery architecture

Scope: all human history, not cave art alone. Primary objective: discover previously unrecognized, independently verifiable connections without requiring the sponsor to specify a target.

Six modalities: textual (original-language documents), visual (art and artifacts), symbolic (motifs and inscriptions), historical (dated events and relationships), mathematical (quantitative structures), and cross-domain (connections between modalities).

Common record schema: stable ID, source URL, rights, modality, original content reference, date interval, geographic uncertainty, cultural attribution, transcription or feature version, evidence quality. Preserve original sources separately from derived features and hypotheses.

Pipeline: acquire authorized records; normalize provenance; extract modality-specific features; retrieve candidate connections; rank novelty and evidence; test against matched null models and alternative explanations; preregister predictions on held-out collections; check literature; archive all outcomes. Control for multiple testing, shared sources, chronology, preservation and collection biases. Never equate similarity with historical transmission.

Initial implementation priority: text and symbol records with cross-domain metadata; add visual embeddings and historical event graphs after source ingestion. The existing sequence analyzer is exploratory only. No original discovery is yet validated.

## Current system (2026-12-05)

- Research agent: scheduled Claude session, one cycle per day, following agent/PROTOCOL.md. Chooses questions, searches public sources and literature, runs tests, checks novelty, writes research/state.json, commits.
- Data pipeline (GitHub Actions, daily): scripts/bulk_ingest.py → discover.py → test_leads.py (permutation null model) → build_health.py.
- Interface: index.html is the public search engine (search by symbol, culture, place, time period and object type; All Symbols; Ask a Question answered from the records). It loads data/search_index.json, built by scripts/build_search_index.py from bulk.json, objects.json, seal_motif_patterns.json, research/symbols.json and research/state.json. research-log.html is the lab dashboard that computes its statistics from data/*.json and research/state.json at load time; old /davinci/#section links redirect to it. symbols.html redirects to the All Symbols view.
