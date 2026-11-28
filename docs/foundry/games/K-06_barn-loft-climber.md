# K-06 Module Design Record: Barn Loft Climber (`src/games/barn-loft-climber.js`)

* **Track:** Action & Physics (`K-06`)
* **Target Age:** 3-6 yrs (2-Stage Progression: Auto-Bounce Climb & Bilateral Jump + Critters)
* **Module File:** `src/games/barn-loft-climber.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)
* **World Frame:** Unified `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide bleed barn timber walls (`x = -500..1500`), playable vertical shaft `x in [110, 890]`, and upward camera tracking (`worldY` decreasing upward).
* **Reachability Guarantee:** Gravity `g = 1180 u/s^2`, jump impulse `v_jump = -620 u/s` (`H_max ~ 162.9` units). Procedural platform generator strictly bounds vertical spacing to `dy in [78, 108]` (`<= 0.66 H_max`) and horizontal span to `|dx| <= 255` (Stage 1) / `<= 235` (Stage 2), inserting a full-width **Barn Cupola Milestone** every `15` platforms across 3 cycling Open Biome backdrops.
* **Non-Punitive Trailing Safety Net:** A wide **Hay Wagon Safety Net** follows at `screenY = 514` (`cameraY + 514`). Missing a platform lands softly in the hay (`audioApi.playGentleThud()` + straw burst) and auto-bounces back up in Stage 1 or stands ready for manual jump in Stage 2—zero Game Over screen, zero loss of `Best`.
* **Bilateral Multi-Touch Controls (Stage 2):** Independent `movePointerId` (bottom-left `[ < | > ]` rocker pad supporting thumb-slide across centerline) and `jumpPointerId` (bottom-right `ZTK_PALETTE.TRACTOR_GREEN` `JUMP` button with `150 ms` jump buffer + `120 ms` coyote time). Moving pulley beams carry the grounded cat via `cat.x += plat.vx * dt`; patrolling barn critters apply gentle downward knockback + `750 ms` shimmer invulnerability.

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **Traditional Doodle-Jump Bottom Abyss ("Fall to Game Over"):** Rejected because dropping into an unrecoverable pit and resetting the entire climb triggers frustration in 3-to-5-year-olds and violates ZTK zero-fail-state ergonomics. The trailing Hay Wagon Safety Net preserves physical landing feedback without punishing misses.
* **Accelerometer / Device-Tilt Steering:** Rejected because `DeviceOrientationEvent` requires explicit iOS Safari permission prompts, behaves inconsistently across desktop/tablet landscape orientations, and breaks air-gapped predictability. Direct `getScreenCTM()` touch-slide (Stage 1) and an explicit left/right thumb rocker pad (Stages 1 & 2) work deterministically across every device.
* **Single-Pointer Shared Event Listener for Stage 2 Controls:** Rejected because locking a single `activePointerId` across the whole stage prevents a preschooler from holding Left/Right with their left thumb while tapping Jump with their right thumb. Separate `movePointerId` and `jumpPointerId` latches guarantee simultaneous bilateral input with zero touch cancellation.
