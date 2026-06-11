# Neon Dash 3D

Browser-based cyberpunk runner with lane switching, jumps, neon obstacles, portals, boss-style campaign levels, local progress, particle feedback, and mobile controls.

## Status

Finished browser game prototype. It is playable as a static site and is still open to future level, balancing, and visual polish.

## Highlights

- Real-time 3D runner loop with collision, speed scaling, shields, score, and game-over states.
- Campaign mode with deterministic seeded level generation and boss encounters.
- Duel/arena mode hooks and local high-score/progress persistence.
- Touch controls, keyboard controls, audio feedback, particles, explosions, speed lines, and neon shader effects.
- Static deployment friendly: no backend required for gameplay.

## Tech Stack

HTML, CSS, JavaScript, Three.js/WebGL-style rendering.

## Running Locally

Open index.html in a browser, or serve the folder with any static web server:

`ash
python -m http.server 8000
`

Then visit http://localhost:8000.

## Roadmap

- Add more campaign levels and boss patterns.
- Improve mobile performance on lower-end devices.
- Add a persistent leaderboard backend.
