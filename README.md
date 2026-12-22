# kart-racer

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/barubinan123-boop/kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/barubinan123-boop/kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**SLIPSTREAM BANK** — tail a rival to fill your bank, spend it all at once for a +54 km/h slingshot: 12 circuits, 96 named corners, 12 drivers, 12 karts, 8 items, 6 surfaces, 5 weathers, 36 medals.

The bank is savings, not a timer: drafting in a rival's wake fills it over ~6 seconds, it never decays, and SHIFT/SPACE spends the whole balance as boost scaled by how full it was. A hit spills a third of your savings, so a full bank is both a weapon and a liability. Every rival's bank bar shows on the leaderboard — you can see who is saving a slingshot for you.

- 12 data-defined circuits (Harbour Loop to Tidal Causeway), each with 8 named corners announced on the HUD, a surface and a weather
- 12 named drivers in 12 distinct karts with their own top speed, acceleration, grip and bank-fill rate
- 8 items from position-weighted ? boxes: leaders draw defence, trailers draw comebacks
- Drifting charges a mini-boost; a gravel shortcut chords one lobe of every circuit
- 7-panel HUD: position/lap, leaderboard with live bank bars, minimap, speedometer + bank gauge, item slot, corner-ahead sign, race clock
- Keyboard (WASD/arrows, Z drift, SHIFT spend, E item) and mouse steering; fully offline static files, synthesized audio, no network

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand-in check (writes game/, screenshots/ and dossier.json):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=s0awek38&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
