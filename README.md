# MAZE ESCAPE

A standalone top-down 3D maze puzzle game built for modern browsers.

## Current prototype
- React + Vite + TypeScript
- Three.js through React Three Fiber
- Top-down orthographic camera
- Procedurally generated perfect mazes (depth-first carving)
- Cute player character
- Grid-based movement and deterministic wall collision
- Key pickup and locked exit
- Timer, move counter, restart, and next-level progression
- Keyboard controls and mobile directional pad
- GitHub Codespaces development configuration

## Run in GitHub Codespaces
1. Open the repository.
2. Select **Code → Codespaces → Create codespace on main**.
3. Wait for the Dev Container to install dependencies.
4. Run `npm run build` to check TypeScript and production output.
5. Run `npm run dev` and open forwarded port 5173.

No local installation is required.

## Controls
- W A S D or Arrow Keys: move one corridor cell
- R: generate a fresh maze
- Restart button: regenerate the current level

## Game objective
Find the floating golden key, then navigate to the glowing exit portal. Walls block movement. Completing a level increases maze size and generates a new layout.

## Roadmap
1. Core maze prototype
2. More puzzle mechanics: switches, doors, keys, traps
3. Level progression, scoring and save data
4. Sound, animations and visual polish
5. Optional multiplayer race mode
6. Free-tier deployment

## Cost policy
Use open-source packages and free-tier services only. Never enable paid billing or upgrade resources.