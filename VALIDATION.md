# v2.15.1 cinematic patch verification

The original v2.15 release results below are historical; they remain relevant
because the five hashed gameplay scripts and v1.1 headless runner are
byte-for-byte unchanged. The eight original browser scripts are also unchanged.
The v2.15.1 patch adds a ninth browser-only script, modal styles/markup and the
original user-supplied video. The standalone file embeds the MP4 exactly.

The new test-unlock-video.cjs uses the actual frozen game loop with a mocked
DOM/media environment. It tests the real 5→6 unlock, no trigger at 4→5,
frozen game state/clock, preserved score/lives/Sentinel inventory, keyboard
isolation, auto-resume on media ended, skip button/Escape, repeat mission,
muted/autoplay fallback, media error/timeout, embedded Blob creation/cleanup,
and AI continuation. The original regression tests also passed.
FFmpeg decoded the original MP4 video and audio without errors. The installed
Chromium launcher lacked its browser executable, so real browser playback
and visual verification were not possible here; this should be checked on
the user's Windows browser. The test suite does not claim actual playback
under browser-specific codec/autoplay policies.

---

# Independent validation and release evidence

## Protocol
- Development seeds 42–141 (100 missions per version).
- Independent held-out seeds 142–241 (100 missions per version).
- Total: 400 completed missions; no frame-cap terminations.
- Windows Node v26.15.0, Headless Engine 1.1, native engine, Maximum AI,
  216,000 frame cap. Both variants ran the same seed ranges.
- All source hashes verified from the four uploaded original JSONL logs.

## Held-out results (primary evidence)

| Metric | v2.14 | v2.15 |
|---|---:|---:|
| Completed missions | 100 | 100 |
| Mean level | 46.550 | 46.910 |
| Median level | 45.0 | 48.5 |
| Highest level | 85 | 81 |
| Median score | 53,385 | 57,650 |
| Total lives lost | 273 | 224 |
| Loss-free missions | 6 | 18 |
| Level 60 or higher (%) | 10.0 | 26.0 |
| Lives lost / 10 active minutes | 2.1248 | 1.6950 |
| JWST hits | 0 | 0 |

Normalized life loss fell 20.2%. Level-60 attainment rose
from 10% to 26%. Of 1,055 emergency interception
attempts, 907 succeeded (85.97%).
Median score increased, and JWST protection held. Mean level increased
only 0.36; the paired 95% bootstrap interval for mean level difference
reported in the prior analysis (-3.50, +4.11) spans zero, so improvement in
mean level is not statistically established. The independent sample's
maximum level also fell from 85 to 81. Emergency interception success
does not prove that every successful interception saved a life.

## Combined results (development plus holdout; descriptive)

| Metric | v2.14 | v2.15 |
|---|---:|---:|
| Completed missions | 200 | 200 |
| Mean level | 45.955 | 47.790 |
| Median level | 46.0 | 49.0 |
| Highest level | 85 | 91 |
| Median score | 54,190 | 58,185 |
| Total lives lost | 543 | 464 |
| Loss-free missions | 13 | 29 |
| Level 60 or higher (%) | 9.5 | 24.5 |
| Lives lost / 10 active minutes | 2.1324 | 1.7265 |
| JWST hits | 0 | 0 |

The released build destroyed 28,531 incoming projectiles, with
14,525/20,233 successful deliberate laser attempts and
1,850/2,153 successful emergency attempts (85.93%).
The highest level was 91 (development seed 65), not a holdout record.
Combined data includes the tuning population and must not be treated as
a second independent test. No assertion is made that all missions improve.

## Source identity
- Baseline v2.14: 44f817437ee0a5ca43a0315622e88ad4096dac64fee0b7871098ef9cf4a32eaa
- Released v2.15 (internal build v2.15B): 20548540eca2ccb1b0cd0ff1405fce10f2132a85562f2c3c74899db478f734fc

The five gameplay scripts used to compute this fingerprint are unchanged.
All eight embedded browser scripts and CSS match the validated separate-file
build. Validation logs remain separate from this distribution.

## Input-log SHA-256 fingerprints

- results-v214.jsonl: `d4bc611788675a46e9efe838ae9341fdc483bc20eddc52375a1d457f7478de8c`
- results-v215b.jsonl: `683141754449c334ccd489cd76f4e0a4fbc11988eec9c4e0b130fb734a517684`
- validation-v214.jsonl: `cdc6f8e5ce3981345221177814428a7845a7bcf95f5bd71feb91b487a659989d`
- validation-v215b.jsonl: `0a69b8ab81690c0a9c6e20ffb41a908e7659e041bb5c58b3698bfe5bf74bc35d`

## Release packaging verification
- All five hashed gameplay scripts and all eight browser scripts plus CSS
  verified identical to the v2.15B originals.
- Single HTML includes the same eight script sources and CSS, no external
  stylesheet or script links.
- Four defensive escape assertions and release-specific feature, collision,
  shield, wingman, cooldown, slot, JWST, precision, accounting and
  600-frame seeded native/VM regression tests passed.
- Fresh 1,200-frame seed-42 native/VM verification passed on Node v24.24.0
  in the release packaging environment: level 1, score 830, identical
  gameplay digest:
  `bbf5cfea9b9fa9c567bd6982f0568c786aaa5156c4c84e9537f240a71cf8ee12`.
- Every separate JavaScript and CJS file passed Node syntax checks.
- No additional end-to-end Windows/browser visual test was performed for
  this metadata-only promotion; the original 400 missions were run on
  the user's Windows workstation. The release is not a claim of universal
  performance superiority. High-level invasions remain possible.
