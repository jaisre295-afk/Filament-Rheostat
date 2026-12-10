# Filament Rheostat

**Filament Rheostat** is a 2D sci-fi puzzle-platformer set inside a high-voltage vacuum-tube research laboratory. Playing as a futuristic laboratory scientist, you must traverse 10 escalating test chambers by calibrating dual **rheostat controllers** with your mouse to regulate **conveyor belt speeds**, timing crossings through **tri-phase laser barriers**, avoiding **overheating glass anodes**, and reaching each chamber's **Exit Airlock**.

---

## Game Overview

- **Title:** Filament Rheostat
- **Genre:** 2D Puzzle-Platformer
- **Platform:** Web Browser (HTML5 Canvas, CSS3, Vanilla JavaScript)
- **Visual Direction:** Vacuum-tube laboratory with glowing tungsten filaments, brushed gunmetal & oxidized brass hardware, multi-layer parallax machinery, and chamber-specific lighting themes.
- **Audio:** Procedural Web Audio API sci-fi electronic soundtrack (3 progressive level tiers) and rate-limited gameplay sound effects.

---

## Core Gameplay Mechanics

### 1. Rheostat & Conveyor System
- Each chamber features two independent electrical nodes: **Node A (Tungsten Amber)** and **Node B (Cathode Cyan)**.
- Lowering a rheostat's resistance (`Ω`) increases electrical current and speeds up its connected conveyor(s); raising resistance slows or stops them.
- **Speed Zones:** Many conveyors contain clearly marked speed zones (such as `0.65×`, `1.0×`, `1.45×`, or `1.55×` surge zones) with smooth boundary transitions.
- **Moving Conveyors & Counter-Currents:** Some chambers include vertically oscillating conveyor lifts, horizontally gliding conveyor shuttles, and reverse-direction (`← REV`) belts that require braking via higher resistance to cross safely.

### 2. Tri-Phase Laser Barriers
Ceiling-to-floor laser barriers cycle continuously through three phases, indicated by both the beam visuals and an eye-level phase timer module (plus a live HUD monitor for the nearest gate):
- **Cyan (`OPEN`):** Safe and permeable — the scientist can pass through freely.
- **Amber (`WARN`):** Pre-activation warning featuring dual converging beams, a downward scan pulse, and an audio alert; still passable briefly before locking.
- **Red (`LOCK`):** Active solid plasma laser — touching it triggers a `LASER BREACH` failure and respawns the scientist at the latest activated checkpoint (or level start).

### 3. Overheating Glass Anode Hazards
Vacuum-tube glass anodes mounted on platforms cycle through **Safe → Warning (`HEAT!`) → Overheated (`OVERHEAT`) → Cooling**:
- **Warning:** Rising thermal shimmer waves, a pulsing heat bar, an amber blinking base LED, and an audio warning alert you before danger begins.
- **Overheated:** The dome glows crimson-white with a rapid red strobe; touching it triggers a `THERMAL OVERLOAD` failure.

### 4. Checkpoints & Exit Airlock
- **Checkpoints (`CP` → `SAVED`):** Passing a checkpoint pylon saves your current chamber position with an audio chime and cyan pulse ring. Hazard or fall failures respawn you at the latest activated checkpoint while preserving your run timer and fault count.
- **Exit Gate (`EXIT` → `OPENING`):** Reaching the vacuum-tube airlock at the end of a chamber slides open its dual blast doors and triggers the level-completion sequence.

---

## Controls

| Action | Input |
| :--- | :--- |
| **Move Left / Right** | `A` / `D` or `◀` / `▶` |
| **Jump (Variable Height)** | `W` / `Space` / `▲` *(hold for higher jump, release early for short hop)* |
| **Select Rheostat** | `Left-Click` directly on Node A or Node B |
| **Adjust Resistance** | Click or hold `−` *(lower Ω / faster)* or `+` *(higher Ω / slower)* beside the selected rheostat |
| **Full Chamber Restart** | `R` *(resets chamber from start and clears active checkpoint)* |
| **Pause / Return to Menu** | `Esc` |

---

## All 10 Playable Chambers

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

## Star Rating, Rewards & Character Skins

### Star Rating System
Every chamber awards **1 to 3 Stars** (`★`) based on clear time and fault count:
- **1 Star:** Reach the Exit Airlock and complete the chamber.
- **2 Stars:** Finish under the chamber's **Par Time** *or* finish with **0 Faults**.
- **3 Stars:** Finish under **Par Time** *and* with **0 Faults**.

Completing **CH-10** triggers the **Final Victory Sequence**, summarizing total cleared chambers, total stars (`★ / 30`), unlocked suits, and all earned calibration rewards.

### Unlockable Scientist Skins (`Suit Bay`)
14 purely cosmetic scientist outfits can be previewed and equipped in the **Suit Bay**, organized across four rarity tiers:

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

All progress—unlocked chambers, best stars, best clear times, earned rewards, active checkpoints, equipped skin, and audio/display settings—is saved automatically in browser `localStorage`.

---

## Project Structure

```text
Filament Rheostat/
├── index.html                  # Application shell, overlays, HUD, and ordered script tags
├── styles/
│   └── main.css                # Vacuum-tube laboratory styling & responsive breakpoints
├── src/
│   ├── main.js                 # Bootstrap entry point
│   ├── core/
│   │   ├── AssetLoader.js      # Startup warm-up loader
│   │   ├── AudioManager.js     # Web Audio sci-fi soundtrack & SFX synthesizer
│   │   ├── Game.js             # Fixed-timestep loop (60Hz) & state coordinator
│   │   ├── InputManager.js     # Keyboard & canvas-scoped pointer tracking
│   │   ├── SettingsManager.js  # Persistent audio & display settings
│   │   └── SkinManager.js      # 14 cosmetic skins & milestone unlocks
│   ├── game/
│   │   ├── Checkpoint.js       # Mid-chamber checkpoint pylons
│   │   ├── ConveyorBelt.js     # Zoned & moving conveyor platforms
│   │   ├── ExitGate.js         # Animated vacuum-tube exit airlock
│   │   ├── GlassAnodeHazard.js # Overheating glass anode hazards
│   │   ├── PhaseBarrier.js     # Red / Amber / Cyan ceiling-to-floor laser barriers
│   │   ├── Platform.js         # Industrial steel platforms
│   │   ├── Player.js           # Scientist physics, animations, and skin rendering
│   │   ├── PrototypeScene.js   # Chamber builder, camera, and simulation loop
│   │   ├── Rheostat.js         # Mouse-controlled rheostats with + / − buttons
│   │   └── TutorialSystem.js   # Contextual guidance for early chambers
│   ├── levels/
│   │   ├── LevelManager.js     # Progression, star rating, and localStorage persistence
│   │   ├── levelDesigns.js     # Bespoke layouts for CH-01 through CH-10
│   │   └── levelManifest.js    # Chamber metadata, themes, par times, and missions
│   ├── render/
│   │   └── CanvasRenderer.js   # High-DPI 16:9 Canvas stage & parallax lab backgrounds
│   └── ui/
│       └── UIManager.js        # Menu, Chambers, Suit Bay, Settings, HUD, & Victory modals
└── README.md
```

---

## System Requirements & Running Locally

### System Requirements
- Any modern desktop or laptop web browser with HTML5 Canvas and Web Audio API support (Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari).
- No Node.js, Python, package manager, or build step is required.

### How to Run
1. **Direct File Launch:** Double-click `index.html` (or open it in your browser via `File → Open File...`).
2. **Optional Local Server:** If you prefer serving over HTTP, run any static file server in the project root (for example `npx serve .` or `python -m http.server 8080`) and open `http://localhost:8080`.
