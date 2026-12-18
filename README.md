# Night Market Showdown — 60 Cards · 12 Rivals · 144 Procedural Duels

A complete, original card game that runs offline in a desktop browser from
plain static files. You take over a stall in the old-street night market and
fight the stallholder across the street for tonight's crowd. Three alleys —
whose stall burns brightest tonight?

## Bounty

This game is an entry for the make.fun bounty
[Make the best card game](https://make.fun/c/best-card-game-20261218-0000).

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/senfreg/card-game/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/senfreg/card-game/reward.svg)

## How to play

Three alleys score three different ways; **win two alleys to win the night**:

- **Grill Alley** — raw points. Biggest fire takes the crowd.
- **Bubble Tea Lane** — sweetness must land inside the **12–16 band**
  for a +7 bonus; overshoot and the overflow spills popularity away.
- **Ring Toss Row** — every card carries a hit rate. At the end of
  each round the dice roll: a landed toss pays full prize points, a miss
  still draws 1 onlooker.

- **60 keyword-tagged cards**: grill 18 / bubble tea 18 / ring toss 18 / shout tricks 6.
  Every face prints its real keywords (SMOKE +n, BAND 12-16 +7, DICE n%,
  BLOCK INTENT, SURE HIT...) plus rarity, cost and value; the battle screen
  carries a 12-stat wall (crowd totals, alleys, decks, intent, night bonus).
  (draw, free samples, queue plants that block the rival's intent alley,
  flash discount energy, lantern show, toss coaching for a sure hit).
- **12 stall rivals**: from Granny at the Gate to the Night Market King,
  each with a signature stall, a focus alley and a telegraphed intent
  (intent alley + expected popularity) you can read and counter.
- **144 procedural duels**: 12 rivals x 12 night modifiers (Rainy Night,
  Festival Night, Jackpot Bell...) — each night boosts one alley for both
  stalls from the opening bell, so every rematch reshapes.
- 5 rounds a night, 3 prep-energy a round, hand of 5. Both popularity bars
  crash into each other in the middle of every alley; the leading alley
  lights its lantern. A labelled battle log records every play and dice roll.
- Campaign street map with 12 stall nodes, a 60-card collection grid,
  quick duel, win and loss report screens with the three-alley scorecard.
- Mouse: click a card to play it. Keyboard: `1`–`5` play, `Space` end turn,
  `C` collection, `M` map, `Esc` title.

Every card face is drawn in code as inline SVG — no image, font or sound
files. Chimes are synthesized with WebAudio. No network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static file server and open `game/index.html`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page frame, lantern street styling
- `game/src/cards.js` — the 60-card collection and 12 stall rivals
- `game/src/rules.js` — pure rules: decks, alley scoring, intent, dice
- `game/src/render.js` — SVG card faces, alley panels, popularity clash bars
- `game/src/main.js` — screens, match flow, input, screenshot presets
- `game/src/sound.js` — synthesized WebAudio market sounds
- `screenshots/` — real screenshots of the game being played

## License

MIT — see `LICENSE`.
