# The Journey to Jasperkine

A pixel art side scroller. Play it at https://dwavid.github.io/the-journey-to-jasperkine/

## Level 1: The Escape From Krampus

Walk through the neighborhood and fall into the flooded swamp workshop. Use magic to
smash the attacking jack-in-the-boxes and break the chains on the cages, then beat Krampus.
When he lunges to scare you, face away from him.

## Level 2: Wrath of the Bloodthirster

Beating Krampus opens a black portal to a lagoon of blood. Splash all eight goopy blood
people (two hits each), then face the Bloodthirster: jump over his purple hearts, run out
of the red circle before he squeezes you, and if he catches you, tap Jump or Attack fast.
The title screen can also start straight at Level 2.

## Controls

- Walk: arrows or A/D (press a direction twice to sprint). Jump: Space or W. Attack: J or X (a punch above ground, magic below; hold 3 seconds
  and let go for a big blast). Sound on/off: M. Phones get on-screen buttons.
- Music ("Jingle Bells", public domain) is generated in `js/music.js`.
- Game logic is in `js/game.js`, backgrounds in `js/scenery.js`,
  the workshop in `js/workshop.js`, and Level 2 in `js/lagoon.js`.
- Krampus is drawn by `tools/make_krampus.py`, and the Level 2 enemies by `tools/make_level2.py`.

## Difficulty

The game starts on easy. "Hard mode" on the title screen gives fewer hearts, much tougher bosses
and faster enemies with shorter warnings. The numbers are `EASY` and `HARD` in `js/game.js`.

## Characters

Jasper, Milo, David and Natalia. Sprite sheets are in `assets/characters/`
(32×48 frames, 3/4 view facing right: 2 standing, 4 walking, 1 magic punch, 1 jump).

To change a character, edit `tools/make_characters.py` and run:

```bash
python3 tools/make_characters.py
```
