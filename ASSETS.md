# Art provenance
Original generated artwork via OpenAI image generation for Jawk. No third-party game assets. Commercial clearance pending.
* bay.png — 5 × 2 district backgrounds, campaign order.
* crew.png — 14 fighters, 8 elite fighters, crate, coin and medicine.
* kit.png — Kit’s five poses, ten street fighters, ten district bosses.
* icon.png — Kit launcher portrait, generated using kit.png as reference.
* weapons.png — 4 × 4 cartoon equipment, ordered as in src/items.ts.
* moves.png — 4 × 4 Kit action keyframes generated from kit.png.
* story.png — illustrated introduction and ending with the original Kit portrait as reference.

## Animated roster

The playable cast uses six original transparent RGBA sheets generated with OpenAI image generation. Each sheet has walk, run, strike, and reaction rows. See src/fighters.js for the per-pose crops. The old kit and moves sheets are archived. Only props are drawn from crew.png.

| Sheet | Role |
|---|---|
| bruiser | Close-range boxer |
| kicker | Long reach |
| strongman | Heavy |
| hood | Fast charge |
| captain | Ranged |
| kit-runner | Player |

Commanders and elite encounters share the five enemy sheets. Run `node tests/fighters.mjs` to check movement and attacks.
