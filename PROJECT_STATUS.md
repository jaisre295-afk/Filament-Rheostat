# Filament Rheostat — Project Status

## 1. Project Overview

**Filament Rheostat** is a completed 2D sci-fi puzzle-platformer built using **HTML, CSS, and JavaScript with HTML5 Canvas** (no external frameworks or build tools required). Set inside a vacuum-tube research laboratory, the player guides a futuristic scientist through 10 escalating test chambers by calibrating dual rheostat controllers to regulate conveyor belts, timing crossings through tri-phase laser barriers, avoiding overheating glass anodes, activating checkpoints, and reaching each chamber's Exit Airlock.

- **Technology Stack:** HTML5 (`index.html`), CSS3 (`styles/main.css`), Vanilla JavaScript (`src/`), HTML5 Canvas 2D (`CanvasRenderer.js`), Web Audio API (`AudioManager.js`), and browser `localStorage`.
- **Architecture:** Modular client-side architecture organized into `src/core/`, `src/game/`, `src/levels/`, `src/render/`, `src/ui/`, and `src/main.js` (25 files total).

---

## 2. All 10 Playable Levels (Chambers)

All 10 chambers (`CH-01` through `CH-10`) are defined in `src/levels/levelManifest.js` and `src/levels/levelDesigns.js`. `CH-01` and `CH-02` are unlocked by default, and clearing each chamber unlocks the next.

| Chamber | Name | Wing | Voltage | Par Time | Calibration Reward |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **CH-01** | Cold Cathode | Intake Bench | `6.3V` | `28s` | Cathode Ignition Seal |
| **CH-02** | Anode Bridge | Intake Bench | `12.6V` | `34s` | Busbar Phase Key |
| **CH-03** | Grid Bias | Amplifier Wing | `24.0V` | `38s` | Grid Bias Compensator |
| **CH-04** | Thermionic Drift | Amplifier Wing | `48.0V` | `42s` | Convection Stabilizer |
| **CH-05** | Rectifier Array | Power Bank | `90.0V` | `46s` | Dual-Polarity Rectifier |
| **CH-06** | Filament Surge | Power Bank | `120.0V` | `50s` | Thermal Surge Limiter |
| **CH-07** | Pentode Vault | Oscillator Core | `180.0V` | `54s` | Pentode Shield Matrix |
| **CH-08** | Harmonic Arc | Oscillator Core | `240.0V` | `58s` | Harmonic Resonance Core |
| **CH-09** | High Vacuum | Containment | `320.0V` | `62s` | High-Vacuum Manometer |
| **CH-10** | Master Rheostat | Containment | `450.0V` | `70s` | Master Rheostat Crown |

---

## 3. Core Gameplay Mechanics

- **Dual Rheostats & Conveyor Belts (`Rheostat.js`, `ConveyorBelt.js`):** Each chamber provides independently controlled **Node A (Tungsten Amber)** and **Node B (Cathode Cyan)** rheostats. Decreasing resistance (`Ω`) speeds up the connected conveyor(s); increasing resistance slows or stops them. Chambers include speed zones (such as `0.65×`, `1.0×`, `1.45×`, and `1.55×`), reverse-direction belts, and moving conveyor platforms.
- **Tri-Phase Laser Barriers (`PhaseBarrier.js`):** Ceiling-to-floor barriers cycle through **Cyan (`OPEN`)**, **Amber (`WARN`)**, and **Red (`LOCK`)** phases with visual phase indicators and a live HUD monitor. Touching an active Red laser triggers a `LASER BREACH` failure.
- **Overheating Glass Anodes (`GlassAnodeHazard.js`):** Mounted vacuum-tube glass anodes cycle through **Safe → Warning (`HEAT!`) → Overheated (`OVERHEAT`) → Cooling**. Touching an overheated anode triggers a `THERMAL OVERLOAD` failure.
- **Checkpoints & Exit Airlock (`Checkpoint.js`, `ExitGate.js`):** Mid-chamber checkpoint pylons save the player's respawn position within the chamber while preserving run time and fault count. Reaching the Exit Airlock opens the blast doors and completes the chamber.
- **Contextual Tutorial (`TutorialSystem.js`):** Early chambers display concise guidance for movement, jumping, rheostats, conveyors, laser phases, and anode hazards.

---

## 4. Controls

| Action | Input |
| :--- | :--- |
| **Move Left / Right** | `A` / `D` or `◀` / `▶` |
| **Jump (Variable Height)** | `W` / `Space` / `▲` (hold for higher jump, release early for short hop) |
| **Select Rheostat** | `Left-Click` directly on Node A or Node B |
| **Adjust Resistance** | Click or hold `−` (lower `Ω` / faster) or `+` (higher `Ω` / slower) beside the selected rheostat |
| **Full Chamber Restart** | `R` (resets chamber from start and clears active checkpoint) |
| **Pause / Return to Menu** | `Esc` |

---

## 5. Character Skins & Rewards

### Star Rating & Victory Sequence (`LevelManager.js`, `UIManager.js`)
- **1 Star:** Complete the chamber by reaching the Exit Airlock.
- **2 Stars:** Finish under the chamber's **Par Time** *or* with **0 Faults**.
- **3 Stars:** Finish under **Par Time** *and* with **0 Faults**.
- Completing **CH-10** triggers the **Final Victory Sequence**, summarizing total cleared chambers, total stars (`★ / 30`), unlocked suits, and calibration rewards.

### Unlockable Scientist Skins (`SkinManager.js`)
14 purely cosmetic scientist skins across four rarity tiers (Common, Rare, Epic, Legendary) can be previewed and equipped in the **Suit Bay**:

| Skin | Rarity | Unlock Requirement |
| :--- | :--- | :--- |
| **Classic Lab Scientist** | Common | Unlocked from start |
| **Cyber Engineer** | Common | Clear 1 Chamber |
| **Neon Tech Suit** | Common | Clear 2 Chambers |
| **Thermionic Hazmat** | Rare | Clear 3 Chambers |
| **Arctic Research Suit** | Rare | Clear 4 Chambers |
| **Plasma Energy Suit** | Rare | Clear 5 Chambers |
| **Oscilloscope Rig** | Rare | Clear 6 Chambers |
| **Heavy Industrial Suit** | Rare | Clear 7 Chambers |
| **Advanced Space Scientist** | Rare | Earn 12 Total Stars |
| **Shadow Lab Suit** | Epic | Clear 8 Chambers |
| **Quantum Research Suit** | Epic | Clear 9 Chambers |
| **Golden Reactor Suit** | Epic | Earn 18 Total Stars |
| **Elite Reactor Suit** | Legendary | Earn 24 Total Stars |
| **Legendary Master Scientist** | Legendary | Clear All 10 Chambers |

### Persistence (`localStorage`)
- Chamber unlocks, completions, best stars, best clear times, rewards, and checkpoints: `filament_rheostat_progress_v1`
- Equipped skin: `filament_rheostat_skin_v1`
- Audio and display settings: `filament_rheostat_settings_v1`

---

## 6. Audio System

Implemented via the Web Audio API in `src/core/AudioManager.js` with persistent controls in `src/core/SettingsManager.js`:
- **Background Soundtrack:** Procedural sci-fi electronic soundtrack with 3 progressive level tiers.
- **Sound Effects:** Rate-limited procedural SFX including `playRelayClick`, `playFootstep`, `playJump`, `playLand`, `playRheostatAdjust`, `playConveyorHum`, `playLaserWarning`, `playOverheatWarning`, `playFailure`, `playCheckpointChime`, `playSkinSelect`, `playLevelComplete`, and `playVictoryFanfare`.
- **Settings Controls:** `masterVolume`, `ambienceVolume`, `sfxVolume`, `muted`, `glowQuality`, `screenShake`, `showFps`, and `scanlines`.

---

## 7. Final Testing Status

### Completed Static Verification
- **Project Structure & Asset Integrity:** Verified all 25 workspace files (`index.html`, `README.md`, `styles/main.css`, and 22 JS modules under `src/`), with `0` missing `<script>`/`<link>` references and `0` unreferenced `.js`/`.css` files.
- **DOM Binding Integrity:** Verified all `105` `getElementById` calls across `src/**/*.js` match existing element IDs in `index.html` (`0` missing IDs).
- **Level & System Completeness:** Confirmed all 10 chambers (`CH-01`–`CH-10`) in `levelManifest.js` and `levelDesigns.js`, all 14 skins in `SkinManager.js`, all `localStorage` persistence keys, and `README.md` accuracy.

### Pending Manual Verification
- **Live Browser Runtime Testing:** Automated browser testing was unavailable in the final verification environment because `chrome_devtools` MCP tools were not exposed. Before final submission, open `index.html` in a modern desktop browser (Chrome, Edge, Firefox, or Safari) to manually confirm live Canvas rendering, Web Audio playback, and interactive gameplay across chambers.
