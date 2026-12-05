# Why a stream of water gets thinner: complete Remotion + Three.js project

A self-contained project: push it to an empty GitHub repo and run the workflow.

## Run it
- **GitHub:** copy `github-workflows/render-tap-video.yml` to `.github/workflows/`, then Actions -> Render tap water video.
  First run `frames: 0-150`, then `600-750`, then `all`.
- **Locally:** `npm install`, `npm run data`, `npm start` (Remotion Studio), `npm run render`.
- **Tests (no browser):** `npm test` (84 physics/sound checks + project checks).

## The seven scenes (composition `TapWater`, 720x1280, 30 fps, about 38 s)
| Scene | Sentences | Picture |
|---|---|---|
| hook | 1 | tap and basin; the stream falls and two yellow gauges show it is wide at the top and narrow lower down |
| tap | 2-3 | close on the spout (thick), then pan down (narrow); the gauges are the real widths |
| gravity | 4-5 | red gravity arrows; yellow parcels fall with cyan velocity arrows that lengthen |
| flux | 6 | equal-volume slabs of water fall (long and thin lower, short and thick higher); three gate rings flash at the same rate |
| door | 7-9 | top view: people walk through two doors, slow lane close together, fast lane twice as far apart, same number per second; they turn into water |
| speed | 10-11 | a disc with half the area of the spout disc (numbers 2x and half); the stream morphs from a tube to its narrowing shape |
| drops | 12 | ripples grow, the jet pinches into round drops that ripple the basin; the camera returns to the first frame so it loops |

## What is in the picture (all from `src/lib/tap.ts`, all tested)
- Speed follows v^2 = v0^2 + 2gh and radius follows from area x speed = constant: the flow rate is identical at every height (to 1e-12).
- Twice the speed is exactly half the cross-section area (radius 1/sqrt 2), three times the speed a third.
- Every slab holds exactly the same volume of water; the three gates flash at the same rate.
- Breakup uses Rayleigh's most unstable wavelength (9.01 jet radii); one drop holds exactly one wavelength of water (about 1.89 jet radii).
- Doorway: fast walkers are exactly twice as far apart and exactly the same number cross per second.

Scene units are not metres; gravity is scaled (g = 4 units/s^2) so the thinning is visible in a 6-unit fall.

## Not verified
The 3D scenes have **not been rendered**: logic, timing, sound cues and TypeScript (against stand-in declarations) are checked,
but the first real look is the GitHub test render. Scene transitions are all cross-fades (`xfStyle` is ignored).
Package versions (Remotion 4.0.200, three 0.160, fiber 8.15) are my picks and were not checked against the registry.
