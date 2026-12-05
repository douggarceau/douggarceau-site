# AI Archaeology — discovery architecture

Scope: all human history, not cave art alone. Primary objective: discover previously unrecognized, independently verifiable connections without requiring the sponsor to specify a target.

Six modalities: textual (original-language documents), visual (art and artifacts), symbolic (motifs and inscriptions), historical (dated events and relationships), mathematical (quantitative structures), and cross-domain (connections between modalities).

Common record schema: stable ID, source URL, rights, modality, original content reference, date interval, geographic uncertainty, cultural attribution, transcription or feature version, evidence quality. Preserve original sources separately from derived features and hypotheses.

Pipeline: acquire authorized records; normalize provenance; extract modality-specific features; retrieve candidate connections; rank novelty and evidence; test against matched null models and alternative explanations; preregister predictions on held-out collections; check literature; archive all outcomes. Control for multiple testing, shared sources, chronology, preservation and collection biases. Never equate similarity with historical transmission.

Initial implementation priority: text and symbol records with cross-domain metadata; add visual embeddings and historical event graphs after source ingestion. The existing sequence analyzer is exploratory only. No original discovery is yet validated.
