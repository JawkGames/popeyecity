# Art provenance
Original generated artwork via OpenAI image generation for Jawk. No third-party game assets. Commercial clearance pending.
* bay.png — 5 × 2 district backgrounds, campaign order.
* crew.png — 14 fighters, 8 elite fighters, crate, coin and medicine.
* kit.png — Kit’s five poses, ten street fighters, ten district bosses.
* icon.png — Kit launcher portrait, generated using kit.png as reference.
* moves.png — 4 × 4 Kit action keyframes generated from kit.png.
* story.png — illustrated introduction and ending with the original Kit portrait as reference.

## Animated roster

The playable cast uses six original transparent RGBA sheets generated with OpenAI image generation. Each sheet has walk, run, strike, and reaction rows. See src/fighters.js for the per-pose crops. The original bay, crew, kit and moves sheets are retained only in art/archive.

| Sheet | Role |
|---|---|
| bruiser | Close-range boxer |
| kicker | Long reach |
| strongman | Heavy |
| hood | Fast charge |
| captain | Ranged |
| kit-runner | Player |

Commanders and elite encounters share the five enemy sheets. Run `node tests/fighters.mjs` to check movement and attacks.

## Layered world

All thirty WebP images in public/world were generated separately using OpenAI image generation, then encoded for the web. Each district has one distant panorama (vista), one standalone transparent structure (house) and one continuous floor texture (road). The structure palette mixes neighboring themes. Rendering uses deterministic segment positions, so each checkpoint returns to the same arrangement. World coordinates move only between fights. No camera noise or recoil is applied.

## Sound

Jawk supplied [popeyefighter audio](https://github.com/JawkGames/popeyefighter/tree/264dd7644c84ae7a9ff65edfee8abab945b20e91/www/ses) for reuse. The source project's www/js/ses.js describes the nine numbered stage tracks and boss loop as OpenGameArt CC0. Independent clearance of recordings is pending.

Run `python scripts/mix.py /path/to/popeyefighter/www/ses` to reproduce src/combat.mp3 and src/cues.json. The bank includes trimmed punch, kick, swing, jump, landing, footstep and enemy knockout variations plus synthesized guard, heavy hit and burst cues. Music files in public/music retain their original names.
