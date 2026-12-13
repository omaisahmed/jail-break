# Jail Break 3D

A 3D browser stealth game for phone and PC. Take the spoon, dig a tunnel under the rug, hide in your bed when guards peek in, and crawl to freedom.

## Run
```
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Controls
- PC: WASD / arrows move, hold E / Space = action (take spoon, dig), H / Shift = hide in bed, Esc / P = pause.
- Phone: left joystick, HOLD button (action), HIDE button.

## Rules
- Guards (blue cone) and cameras see you only through the bars, inside their cone. Standing, moving and digging fill the suspicion bar at different speeds. Full bar = busted.
- Level 2+: guards hear digging when close and stop to listen.
- Stars: escape, under par time, suspicion stayed below 50%.
- 4 levels; progress is saved in localStorage.

## Layout
`src/data/levels.ts` (levels), `src/data/config.ts` (tuning), `src/game/core/GameManager.ts` (simulation), `src/game/systems/GuardAI.ts`, `src/game/world/*` (procedural models), `src/components/*` (UI).
All models are procedural low-poly; audio is synthesised.
