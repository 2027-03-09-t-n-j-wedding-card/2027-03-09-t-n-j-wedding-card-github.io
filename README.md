# Joanne & Tristan's Wedding Card

A small pixel-art world you walk around. Each place is its own page, and each
room has several things you can interact with.

![Preview](preview.png)

## The rooms

| Page | Place | What's in it |
| --- | --- | --- |
| `index.html` | Lantern Square | The hub — three doors and a notice board |
| `city-hall.html` | San Francisco City Hall | Billboard with the details, getting-there board, plaque |
| `invictus.html` | Invictus · Toronto | The big screen (Twitch), chalkboard, jukebox |
| `time-machine.html` | The Time Machine | The portal (our video), old photographs, the dial |

Walk with the arrow keys or WASD, tap the ground to walk there, and press **E**
(or tap a thing) to interact. Every page also has an **All the details** button
that opens everything as plain text, so nobody has to play a game to find the
date.

## How it's put together

- `engine.js` — the shared engine: movement, interaction, panels, room changes.
  Wedding details live in one `WEDDING` object at the top, so there's a single
  place to change the date, venue, Twitch channel or video.
- `style.css` — shared styling for every room.
- Each room page is just a config: a background, a walkable ground band, and a
  list of interactables.

Scenes are drawn at **512 × 288** and scaled up with nearest-neighbour so the
pixels stay crisp.

## Art

The rooms currently render labelled placeholder boxes. Drop real pixel art into
`assets/` and it takes over automatically — no code changes.
See [`assets/README.md`](assets/README.md) for sizes, filenames and the sprite
sheet layout.

## Still to fill in

- The Twitch channel is a placeholder (`REPLACE_CHANNEL`) in `engine.js`
- Toronto watch-party time and address
- Photos for the Time Machine
