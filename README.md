# The Journey to Jasperkine

A pixel art side scroller. Play it at https://dwavid.github.io/the-journey-to-jasperkine/

## Level 1: The Escape From Krampus

Walk through the neighborhood, fall into the lagoon workshop, and beat Krampus.

- Walk: arrows or A/D. Jump: Space or W. Magic: J or X. Phones get on-screen buttons.
- Game logic is in `js/game.js`, backgrounds in `js/scenery.js`.
- Krampus is drawn by `tools/make_krampus.py`.

## Characters

Jasper, Milo, David and Natalia. Sprite sheets are in `assets/characters/`
(32×48 frames, 3/4 view facing right: 2 standing, 4 walking, 1 magic punch, 1 jump).

To change a character, edit `tools/make_characters.py` and run:

```bash
python3 tools/make_characters.py
```
