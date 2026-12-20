# Art assets

Everything here is optional — if a file is missing, the page falls back to a
labelled placeholder and still works. Drop a real file in at the right path and
it takes over on the next reload. No build step, no code changes.

## Design resolution

Scenes are drawn on a **512 × 288** pixel canvas (16:9, a 32 × 18 grid of 16px
tiles) and scaled up with nearest-neighbour, so pixels stay sharp. Author art at
exactly 512 × 288, or at a clean multiple (1024 × 576, 1536 × 864) — anything
else gets squashed to fit.

The **ground band** (where the player can walk) is roughly `y = 200…274`.
Keep the floor in that strip and put buildings/walls above it.

## Backgrounds

One per room. These are the whole scene — buildings, floor, lanterns, sky.

| File | Room |
| --- | --- |
| `hub/background.png` | Lantern Square (the outdoor hub) |
| `city-hall/background.png` | Inside City Hall |
| `invictus/background.png` | Inside Invictus Toronto |
| `time-machine/background.png` | Inside the Time Machine |

Optional `foreground.png` in the same folder draws *over* the player — use it
for things they should walk behind (a counter edge, a pillar, foreground
plants). Transparent PNG, same 512 × 288.

## Interactable positions

Each room's clickable areas are defined in its HTML file (the `hotspot` boxes,
in scene coordinates). Paint the billboard, screen, chalkboard etc. into the
background at those coordinates — or move the coordinates to match your art,
whichever is easier. The current boxes:

- **hub** — City Hall door `196,112 56×86` · Invictus door `54,138 48×60` ·
  Time Machine `394,124 56×74` · notice board `304,160 32×38`
- **city-hall** — billboard `168,62 168×104` · getting-there board `62,104 62×70` ·
  plaque `366,132 56×40` · exit `26,150 30×48`
- **invictus** — big screen `162,56 180×108` · chalkboard `60,96 70×62` ·
  jukebox `372,128 44×60` · exit `452,150 30×48`
- **time-machine** — portal `196,58 120×140` · photos `70,100 76×60` ·
  dial `376,134 52×50` · exit `26,150 30×48`

If you'd rather draw an object as a separate sprite than paint it into the
background, add `art: 'assets/<room>/<file>.png'` to that object and it'll be
drawn at its hotspot box, depth-sorted against the player.

## The player

`sprites/player.png` — a sprite sheet, **4 columns × 4 rows**, every frame the
same size (32 × 32 works well; the engine divides the image by 4 either way).

- Columns = walk cycle frames 1–4 (frame 1 is also the standing pose)
- Rows, top to bottom = facing **down, left, right, up**

Feet should sit at the bottom edge of each frame — the engine anchors the
sprite by its bottom centre.

## Where to find art

Tilesets and character sheets that suit this style: itch.io (search "16x16
town tileset" or "cozy pixel art interior"), Kenney.nl (free, CC0), or a
commission. Check the licence allows use on a public web page.
