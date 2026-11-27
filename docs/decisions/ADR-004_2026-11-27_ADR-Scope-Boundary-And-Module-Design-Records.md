# ADR-004: ADR Scope Boundary and Per-Module Living Design Records (`docs/foundry/games/`)

* **Status:** Implemented
* **Date:** 2026-11-27
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** Zero Telemetry Kids (ZTK) Repository Documentation & Epistemic Governance (`docs/decisions/`, `docs/foundry/games/`, `TOKENME.txt`)
* **Supersedes / Refines:** None (Foundational Governance)

---

## 1. Context & Problem Statement
* As `endean-eng/zero-telemetry-kids` scales from a handful of launch modules toward a full catalog of `15+` self-contained ES6 mini-games (`M-*` Montessori and `K-*` Action & Physics tracks), each new game and subsequent playtest pass generates valuable engineering rationale (kinematic tuning, hitbox tolerances, rejected physics models).
* Routing single-game builds and playtest patches into `docs/decisions/ADR-*.md` introduces two structural failure modes:
  1. **Signal-to-Noise Dilution:** Cross-cutting architectural invariants—such as passive transactional Service Worker caching, launcher `touch-action: pan-y` long-press ergonomics, and the `ADR-003` CVD-safe palette contract—get buried beneath dozens of numbered, single-module playtest logs.
  2. **Fragmented Module History:** Splitting a single mini-game's design across sequential numbered ADRs (e.g., an initial build ADR followed by a playtest patch ADR) forces developers and coding agents to reconstruct current behavior by mentally merging multiple immutable historical records.

## 2. Decision & Governing Mechanics
* We establish a strict **Two-Tier Technical Record Boundary** governing where design decisions and postmortems are stored:

| Criterion | Architecture Decision Record (`docs/decisions/ADR-*.md`) | Living Module Design Record (`docs/foundry/games/<ID>_<slug>.md`) |
| :--- | :--- | :--- |
| **Scope Gate** | Governs the core PWA shell (`index.html`, `src/app.js`, `sw.js`), security/CSP posture, shared helpers (`src/palette.js`, `src/registry.js`), repository governance, or `>= 2` game modules. | Governs a single self-contained mini-game (`src/games/<slug>.js`), including its internal physics, stage layouts, SVG geometry, and playtest tuning. |
| **Mutability Model** | Append-only sequential records (`ADR-NNN_YYYY-MM-DD_Slug.md`); superseded only by later cross-cutting ADRs. | **One living file per game**, updated in place on every playtest patch so Section 1 always reflects the current truth and Section 2 accumulates rejected approaches. |
| **Promotion Trigger** | Minted immediately when a decision constrains the shell or multiple modules. | Promoted to a formal `ADR` **only if** a game-local mechanic is extracted into a shared cross-module abstraction (e.g., promoting a local virtual joystick into `src/joystick.js` for `>= 2` games). |
| **Active-Brief Part C** | Full `ADR-NNN` draft extracted by `docs-maintainer`. | Explicitly marked `No new ADR required` (updates `docs/foundry/games/<ID>_<slug>.md` in Part A instead). |
| **`TOKENME.txt` Pointer** | Referenced in Sections 2, 4, and 5 via `@docs/decisions/ADR-*.md`. | Non-obvious fragile zones in Section 5 reference `@docs/foundry/games/<ID>_<slug>.md`; routine coordinate tweaks stay in inline code comments. |

* **Immediate Consolidation:** Existing game-specific bulldozer records (`K-05`) are consolidated into `docs/foundry/games/K-05_bulldozer-quarry-push.md`, keeping `docs/decisions/` clean and strictly architectural.

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)
* **Rejected Option 1 (Minting an ADR for Every New Mini-Game and Playtest Patch):** Ruled out because `15` games with `2-3` playtest iterations each would generate `30-45` files in `docs/decisions/`, degrading cold-start architectural discovery and burying true system-wide invariants.
* **Rejected Option 2 (Discarding Game-Specific Postmortems Entirely / Inline Comments Only):** Ruled out because coding agents modifying a game months later still need a concise, structured record of *rejected* physics approaches (e.g., why tank-drive steering or 3-circle blade colliders failed playtesting) to avoid re-introducing known bugs.
* **Rejected Option 3 (Subfolders Inside `docs/decisions/games/`):** Ruled out because keeping game-level specs inside `docs/decisions/` still conflates module-level design notes with repository-wide architectural governance, whereas `docs/foundry/` already owns all game-level specifications (`2_ENGINE_CONTRACT.md`, `3_VISUAL_PRIMITIVES.md`, `4_MONTESSORI_QUEUE.md`).

## 4. Consequences & Engineering Trade-Offs
* **High-Signal `docs/decisions/` Directory:** Every file in `docs/decisions/` is guaranteed to apply broadly across the repository, reducing cognitive load for human auditors and minimizing token overhead for coding agents.
* **Explicit Promotion Discipline Required:** Contributors and agents must recognize when a pattern first prototyped inside one game (such as a fixed virtual joystick or multi-stage HUD controller) is being reused by a second game, and promote that shared contract into a formal `ADR` at the moment of extraction.
