# Boss Hunter!

A **16-bit pixel-art**, *Tap Titans*-inspired boss-slaying clicker RPG with a sculpted **3D glossy candy/jelly UI** — where **there is no little character on screen**, and **your mouse cursor IS a pixel sword** that you click to slash!

## Features

- **16-Bit Pixel Art Arena & Sword Cursor**: True nearest-neighbor low-res pixel rendering (`imageSmoothingEnabled = false`) with dithered skies, animated `48×48` pixel Bosses, 8-bit hit flashes, split-in-two boss cleave animations, 5×7 bitmap damage numbers, and optional CRT scanlines.
- **Mouse Sword Cursor & Click-to-Slash**: Move your mouse to aim your `24×24` pixel sword and click to whip through forehand/backhand pixel crescent slashes. Sweep dropped pixel Gold Coins to vacuum them up!
- **Sculpted 3D Jelly UI**: Extruded multi-theme candy buttons (`.theme-green`, `.theme-cyan`, `.theme-gold`, `.theme-violet`, `.theme-berry`, `.theme-crimson`) with twin specular shine droplets, recessed dark/light wells, and full **Dark Slate** & **Light Cloud** theme switching.
- **Precision Weak Spots**: Aim your sword tip onto pulsing Weak Spot crosshairs on Boss bodies for guaranteed multiplied Critical Damage + bonus Gold.
- **Tap Titans Progression**:
  - **7 Biomes & 9 Pixel Boss Archetypes**: 30-second timed Boss fights (`LEAVE BOSS` / `FIGHT BOSS!`), rare 10× Gold *Treasure Mimics*, and Stage 5+ World Boss Relic drops.
  - **6 Active Blade Skills (`1`–`6`)**: *Heavenly Cleave*, *Phantom Flurry*, *Keen Edge*, *Golden Plunder*, *Crimson Overdrive*, and *Hunter's Mark*.
  - **16 Enchanted Spirit Blades**: Autonomous spectral blades that passively slash bosses (zero humanoid characters) and feed `% of Total DPS` into your Click Slash Damage.
  - **12 Unlockable Pixel Sword Cursors** in the Armory + **Hunt Ascension (Prestige)** & **12 Ancient Artifacts**.

## Controls

| Input | Action |
| :--- | :--- |
| **Move Mouse** | Aim your Pixel Sword & vacuum dropped Gold Coins |
| **Left / Right Click on Arena** | Swing sword to slash Bosses & Weak Spots |
| `Space` | Slash at current sword position |
| `1` – `6` | Trigger unlocked Active Blade Skills |
| `M` | Toggle Sound Mute |

## Local Setup

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
