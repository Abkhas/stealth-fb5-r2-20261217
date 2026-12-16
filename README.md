# BLINDEYE AUCTION

[![Best Stealth Game entry](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![Rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb5-r2-20261217/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![Reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb5-r2-20261217/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

A bright dawn stealth game in a lighthouse tide archive. You are a blindeye runner stealing tide charts past named keepers. Steal three charts, bank two at the skiff, and cast off before the tide bell floods the archive.

## Play

```bash
node serve.ts
```

Open http://localhost:8080 in desktop Chrome. The game is plain static files in `game/` (Canvas 2D + WebAudio, no libraries, no network requests).

## Controls

- `WASD` / arrows: move
- Mouse: aim (snuffer targets the lamp nearest the cursor)
- `Shift`: sneak
- `E`: bank carried charts at the skiff / cast off
- `1`-`6`: select a tool
- `Space` or click the playfield: use the selected tool
- `B`: buy the selected tool
- `R`: restart round, `P` / `Esc`: pause, `M`: mute, `T`: title, `Enter`: confirm

## Rules

- 14 named rounds, 72 named keepers across 7 kinds, 6 priced tools, par and 1-3 loot stars per round.
- Each round has 3 tide charts with different values and weights. Weight slows your escape.
- `BANK` value is safe. `CARRY` shows `value x alarm multiplier = exact loss`; a collar loses carried charts and fines the exact loss, while banked value is untouched.
- Alarm levels raise the loss multiplier (x1, x1.5, x2, x2.5), widen cones and start a lockdown timer.
- Tools: Brass Clicker $12, Gull Whistle $18, Fog-Bell $30, Lamp Snuffer $22, Soft Soles $16, Tide Glass $20. Every round starts with one of each tool stocked; buy more with `B`.
- Noise depends on surface (stone, dock, rug, grate, water). Thrown clickers pull keepers; the Fog Bell masks all noise.
- A moving tide-shadow band sweeps the archive every 22s. Inside it, your exposure drops to 28% and keeper sight shortens to 62%; the NEXT MOVE panel shows when it reaches or leaves you.
- Guards build suspicion to 100, call the alarm, chase and collar. Cross 50% and escape down to 25% or lower for a near-miss recovery banner and +$25.
- Patrol learning remembers repeated trouble spots and adds them as stops on later rounds.
- The NEXT MOVE panel shows exact seen%, shadow timer, bell timer, bank-safe value and carry exact loss.
- Stars at 50% / 80% / 100% of par. Bank 2 charts to cast off.

## Screenshots

`screenshots/` holds four live renders of the game at 1024x640: `1-play.jpg` (cover, live play), `2-alarm.jpg` (alarm and fog-bell masking), `3-result.jpg` (cast-off score), and `4-title.jpg` (round select).

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `vendor/makefun-game.ts`.

## License

MIT. See [LICENSE](LICENSE).
