# 🏮 Harbor Lantern Pocket World (v1.3 — `Q16.16` Survival Horror & Composable Math Toys)

**Zero-dependency, zero-float ES2023 2.5D survival horror pocket world and modular mathematical sandbox for ARM64 Termux and desktop browsers.**

Built on a strict **Dual-Ledger `Q16.16` fixed-point architecture** ($1.0 \equiv 65536$), *Harbor Lantern Pocket World* unifies normal-mapped brick relief lighting, finite Leviathan lantern oil, orbital photophobic Kryll shadow swarms, 18-bit causal cellular automata mist, cellular sheaf coboundary diffusion, Whalebone occult runes, and a zero-light **Abyssal Underworld** descent.

Every subsystem is designed as a **standalone, reusable Math Toy** compatible with [`Borealiscodes/ndh-game-dev-kit`](https://github.com) and upstream [`Borealiscodes/RI-Haunted-Township`](https://github.com) (v2.0).

---

## 🧮 Embedded Mathematical Baseline & Composable Math Toys

Rather than entangling gameplay inside monolithic engine state, *Harbor Lantern Pocket World* composes **seven decoupled integer math toys** across a strict **Ledger 1 (Deterministic Simulation)** / **Ledger 2 (Read-Only `480×272` `CLUT8` & `≤760 Hz` WebAudio)** boundary:

| Math Toy Module | Underlying Mathematics | Pocket World Role | Cross-Project Reuse |
| :--- | :--- | :--- | :--- |
| **Toy A: `Q16.16` Core & World Clock**<br>(`src/pocket_world_core.mjs`) | Signed 32-bit fixed-point ring ($\mathbb{Z}_{32} / 2^{16}$) with `BigInt` overflow-safe multiplication (`(BigInt(a)*BigInt(b)) >> 16n`), Mulberry32 PRNG, and cyclic modular phase clock (`DUSK` $\rightarrow$ `FOG_RISE` $\rightarrow$ `MIDNIGHT`). | Drives sub-pixel Coyote-jump kinematics, air inertia, and deterministic input replay logs (`ReplayTape`). | Bit-exact replays, lockstep netcode, embedded controllers. |
| **Toy B: Normal-Map Brick Relief & Shrinking Sanctuary**<br>(`src/pocket_world_graphics.mjs`) | Discrete height-field gradient $\nabla H(x,y) = (H_{x-1,y}-H_{x+1,y},\, H_{x,y-1}-H_{x,y+1})$ dotted with lantern vector $\vec{L}$ under squared-distance attenuation $R_{\text{oil}}^2$, quantized into 4-bank `CLUT8` (`64 × 4`). | Renders dynamic masonry relief illuminated by Evelyn’s shrinking oil lantern radius $R_{\text{oil}} \in [14, 165]\text{ px}$. | 2.5D dungeon lighting, dynamic fog-of-war, tactile surface shaders. |
| **Toy C: 18-Bit Outer-Totalistic CA & 8-Bit FIR Filter**<br>(`src/render/ca_core_engine.mjs`) | Alternating rule pair $(R_0, R_1) \in \mathbb{Z}_{2^{18}}^2$ with bit-reversal background deviation $\mathcal{D}_t$, `Uint16Array` Moore-8 neighbor tables, boundary sentinel cells, and 8-frame shift-register Hamming weight $\text{pop}(h_i(t)) \in \{0,\dots,8\}$. | Generates 1-px low-lying harbor mist filaments (`effect_fog_beam.mjs`) and flickering lantern sparks (`effect_embers.mjs`). | Procedural fire/smoke, magic sigil mandalas, environmental diffusion. |
| **Toy D: Spatial Sheaf & Trajectory Entropy Gain**<br>(`src/core/effect_sheaf_dread.mjs`) | 1-dimensional cellular sheaf over faction stalks with $k=2$ hop coboundary propagation scaled by empirical 8-bit CA trajectory vocabulary size $U_b(t) \in [0,255] \mapsto \Omega_b(t) \in [1.0_{Q16}, 1.5_{Q16}]$. | Amplifies faction tension across harbor wards when flaring Kryll in high-entropy fog buckets. | Faction politics, rumor propagation, dynamic difficulty scaling. |
| **Toy E: Finite Light-Oil & Sanity Decay ODE**<br>(`index.html` Ledger 1) | Coupled discrete-time linear decay $\text{oil}_{t+1} = \max(0, \text{oil}_t - \delta_{\text{wick}})$ driving sanctuary radius $R_{\text{oil}}(\text{oil}_t)$ and darkness-exposure sanity drain $\text{sanity}_{t+1} = \max(0, \text{sanity}_t - \delta_{\text{dark}} \cdot \mathbb{I}[R_{\text{oil}} < 52])$. | Creates *Amnesia*/*Zork* survival tension between `HIGH` wick visibility and `LOW` wick fuel conservation, triggering Ledger 2 crimson wall-bleed below 50% sanity. | Survival horror resource loops, torch/oxygen timers, sanity distortion systems. |
| **Toy F: Orbital Photophobic Boid Steering**<br>(`index.html` Kryll Swarm) | Tangential-radial velocity update $\vec{v}_{t+1} = \text{clamp}(\vec{v}_t + \alpha(\vec{p}_E - \vec{p}_k) + \beta\,\hat{z}\times(\vec{p}_k - \vec{p}_L) - \gamma\,\mathbb{I}[r_k < R_{\text{oil}}](\vec{p}_k - \vec{p}_L))$. | Causes dark Kryll tendrils to circle and boil around Evelyn’s lantern perimeter without crossing inside $R_{\text{oil}}$. | Flocking AI, shield-repelled projectiles, magnetic/orbital particle fields. |
| **Toy G: Damped Verlet Cloth & 2-Bone IK**<br>(`src/pocket_world_graphics.mjs`) | 12-node position-based Verlet chain with 3-iteration distance constraint relaxation and analytical two-bone planar inverse kinematics. | Animates Evelyn’s crimson wool scarf in harbor wind and articulated stride legs. | Capes, ropes, chains, swinging belfry bells, tentacle physics. |

---

## 🗺 Current State & Staged Roadmap (`v1.2` $\rightarrow$ `v2.0`)

### ✅ Completed Baseline (`v1.0` – `v1.2`)
- [x] **Sub-Pixel `Q16.16` Platforming & Edge Invariants:** Coyote-time jump buffer, mobile touch air-inertia (`0.96×`), stage-wall velocity clamping, and full vertical traversal to the top-right belfry ledge (`CLUE_MANOR_DEED`).
- [x] **Clue Quarantine Gate (`ClueQuarantineGate`):** Bitmask-gated lore decryption preventing unestablished lore interpolation until physical clues (`CLUE_MANOR_DEED`) or *Xel'lotath Whisper-Sight* are triggered.
- [x] **4-Bank `CLUT8` Normal-Mapped Brick Wall & 1-px Mist:** `480×272` indexed framebuffer with `Uint16Array` CA neighbor tables (`6/6` deterministic `node --test` assertions passing).
- [x] **Finite Lantern Oil, Photophobic Kryll & Whalebone Runes:** `🔦 Wick: HIGH / LOW` toggle, mid-ledge Oil Flask refill, Ledger 2 crimson wall-bleed, and 3-button Whalebone Quick-Sigil bar (*Ulyaoth Shadow-Blink*, *Chattur'gha Flame Ward*, *Xel'lotath Whisper-Sight*).

### 🎯 Next Milestones (`v1.3` — Embodied Combat & Abyssal Underworld)
- [ ] **1. Embodied Character & Weighted Scarf (`v1.3a`):**
  - Track `facingDir ∈ {-1, +1}`, render an articulated 2-segment lantern arm + hanging brass lantern bail, and increase Verlet scarf gravity so the crimson wool drapes naturally at rest and ripples in waves during sprints.
- [ ] **2. *Castlevania*-Style 3-Hit Chain-Lantern Combo (`v1.3b`):**
  - Replace single-button parry flash with a 3-stage timed melee combo (`Horizontal Chain Lash` $\rightarrow$ `Rising Crescent Uppercut` $\rightarrow$ `Overhead Flail Slam + Ember Nova`) using the brass lantern on its chain to shatter Kryll swarms and deflect astral bolts.
- [ ] **3. Orbital Kryll Boid Swirl (`v1.3c`):**
  - Upgrade Kryll particles from linear horizontal drift to tangential orbital steering around `R_oil` so swarms visibly circle and boil along the light dome boundary.
- [ ] **4. Zero-Light / Zero-Sanity Abyssal Underworld (`v1.3d`):**
  - Instead of a static "Game Over" modal at `0% Oil && 0% Sanity`, pull Evelyn into a cursed Astral Underworld (`CLUT8` Bank 2/3 crimson-violet palette) featuring encroaching shadow tendrils, `GA2`-evolved `32×32` cursed mandalas (`AstralBossSigil`), and **three sunken Harmonic Belfry Chimes** (`440 Hz → 554.37 Hz → 659.25 Hz`) that Evelyn must strike with her Chain-Lantern Combo to rekindle her wick and return to the waking harbor.
- [ ] **5. Upstream Convergence (`RI-Haunted-Township` v2.0):**
  - Port the validated v1.3 modules into `RI-Haunted-Township` (`8-bank 32×8 CLUT8`), binding the 3-hit Chain-Lantern Combo and Abyssal Underworld shift to the Manor Gatekeeper full-stage boss fight.

---

## 🚀 Quick Start (Zero-Dependency Termux & Desktop)

```bash
# 1. Shallow clone (keeps ARM64 edge storage footprint < 25 KB)
git clone --depth 1 https://github.com
cd Harbor-Lantern-Pocket-World

# 2. Run deterministic Q16.16 & CA verification suite (Node.js >= 20)
node --test test/pocket_world.test.mjs

# 3. Serve locally over loopback and open http://127.0.0.1:8093
python3 -m http.server 8093 --bind 127.0.0.1
```

### Controls
* **Move / Jump:** `◀ Left` / `Right ▶` (or `A`/`D` + `Space`/`W`) with 10-frame Coyote-Time forgiveness and mobile air-inertia.
* **Lantern & Combat:** `🔦 Wick: HIGH / LOW` toggles sanctuary radius (`165 px` vs. `68 px`) vs. fuel burn rate; `⚔ Flare Parry` ignites a magnesium ward burst (`R = 205 px`) that scatters Kryll and scales `TownshipSpatialSheaf` dread.
* **Whalebone Runes:**
  * `🐋 Ulyaoth: Shadow-Blink` — `48 px` astral phase-step (`-6.25%` sanity).
  * `🔥 Chattur'gha: Flame Ward` — `90-frame` expanded sanctuary shield (`-6.25%` oil).
  * `👁 Xel'lotath: Whisper-Sight` — Remotely decrypts quarantined `ClueQuarantineGate` lore (`-4.7%` sanity).
