# Impossible Invaders v2.15.1 — B-21 Unlock Cinematic
Released December 17, 2026.

## New in v2.15.1
The original 10.03-second MedalValor Earth Defender MP4 (1280×720, H.264/AAC)
now plays at the Level 5 → Level 6 transition, after the original B-21 unlock
and before any Level 6 gameplay. It plays once on this transition in each
mission, even if the aircraft was unlocked in a previous mission. The Konami
code does not trigger the video at the start. The video ends automatically
or can be skipped with Escape or the Continue button. The game remains
frozen during playback, including AI, movement, animations and active-time
analytics; score, lives, and Sentinel inventory are preserved. Game audio
preference is honored; browsers that block audible autoplay fall back to
muted playback with a sound button. If autoplay is completely blocked,
select Play Video or Skip; media errors or a 30-second safety timeout
automatically continue into Level 6.

The original MP4 is included in the separate-file ZIP and embedded losslessly
in the standalone HTML, so no internet access is needed. The separate-file
version requires the MP4 to remain beside index.html. This is a browser-only
presentation update: v2.15's frozen simulation scripts and runner are unchanged.

## Play
Extract the full release and open `index.html` in your browser. The standalone
HTML edition is also available separately; it includes all JavaScript and CSS
in one file. No server, installation, external assets or internet is required.
Use Start / Restart to begin. Press I or click AI to enable autopilot and select
Maximum to reproduce the validated AI difficulty. The browser still defaults
to Advanced difficulty and manual control. Graphics remain unchanged.

| Key | Control |
|---|---|
| Left / Right or A / D | Move |
| Space | Fire |
| Enter | Start / restart |
| I | Toggle AI |
| P | Pause |
| C | Switch unlocked aircraft |
| G | Cycle Classic Retro, Retro 3D and Cinematic HD |
| M | Select Sentinel quadrant |
| Arrows / Space / Esc | Select quadrant / launch / cancel |

The B-21 Raider unlocks at level 6; the Konami code (Up, Up, Down, Down,
Left, Right, Left, Right, B, A) retains the original reward. Three consecutive
Commander hits award five seconds of NCTA rapid fire. Protect JWST and use
Sentinel strategically. The mission debrief allows CSV export and history.

## Release changes relative to v2.14
- Player laser interception: B-2 and B-21 shots can destroy incoming alien
  projectiles for 5 points. Wingman projectiles do not intercept.
- The AI can deliberately intercept a hostile projectile when an opportunity
  protects its flight path. Existing cooldown, firing capacity and JWST
  protection remain active.
- Interceptions break the consecutive Commander-hit streak.
- Interception telemetry records deliberate attempts, successful shots,
  failed attempts, total projectile kills and emergency interceptions.
- Existing v2.14 adaptive combat and defensive planning are retained. The
  experimental early-defense algorithm of A/C is **not** included.
- Existing graphics, controls, game rules, credits and unofficial-tribute
  disclaimer are preserved.

## Frozen release provenance
The approved v2.15B game scripts are byte-for-byte unchanged. The browser
title, subtitle, credits version and documentation now identify public v2.15.1.
The already-validated internal experiment and mission telemetry label
`2.15B` is intentionally retained for compatibility with historical analyses.
The five gameplay scripts' ordered SHA-256 source fingerprint is:
`20548540eca2ccb1b0cd0ff1405fce10f2132a85562f2c3c74899db478f734fc`.

No further AI tuning or changes to difficulty, aircraft graphics or collision logic
have been made. The cutscene uses a new browser-only script and appended CSS. The separate-file distribution includes the same Headless
Engine 1.1 and campaign comparison tool used for validation, replacing the
older per-game runner. See VALIDATION.md for evidence and limitations.

## Headless verification and simulations
Node.js 18+ is required only for headless simulation; no npm dependencies.
Run from the directory containing app.js and simulate.cjs.

```powershell
node test-defense.cjs
node test-release.cjs
node test-unlock-video.cjs
node simulate.cjs --game . --verify --seed 42 --frames 1200
node simulate.cjs --game . --missions 100 --seed 142 --workers 24 --output validation-v215.jsonl
```

The last command repeats the independent seed population rather than
creating a new holdout. Use a distinct output file and previously unused
seeds (e.g. start at 242) for a new assessment. Add --resume to a matching
command to continue an interrupted run. Reduce workers if workstation
responsiveness matters. On the user's i9-12900, 24 workers gave highest
measured throughput (1,606 frames/s in the earlier short v2.14 benchmark).
Full missions vary in duration, so that short test does not determine
100-mission runtime.

```powershell
node compare.cjs validation-v214.jsonl validation-v215.jsonl
```

Copy the baseline JSONL into the working directory first or provide its path.
Historical v2.15B JSONL files already contain the same fingerprint; there
is no requirement to rerun the validation campaign for this presentation-only release.

## Credits
Inspired by Tomohiro Nishikado's original Space Invaders, released by
TAITO Corporation in 1978. Independently developed, unofficial HTML5
tribute; not affiliated with, sponsored by or endorsed by TAITO Corporation
or Northrop Grumman Corporation. Rights to the original game and characters
belong to their respective owners.
