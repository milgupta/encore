# ENCORE

A first-person time-loop murder mystery that lasts exactly one song.

**Play it: https://milgupta.github.io/encore/**

You are the new stagehand at a sold-out arena show. At 1:32 the singer takes the stand mic for the encore and dies. Then the house lights are down again and the band hasn't walked on yet. Everyone else repeats the same ninety seconds. You keep what you learned. Work out who made the microphone lethal, and how, then use a later loop to stop it.

To run it locally, open `index.html` through any static server. Keyboard and mouse. Headphones help.

| Key | |
|---|---|
| W A S D, mouse | move, look |
| Shift, or double-tap W | run |
| Space | jump |
| C | sneak |
| V | change view: first person, third person, facing you |
| E | talk, examine |
| Tab | notebook: clues, people, map, make your case |
| F | torch |

## What is going on under the hood

- **The song is the clock.** The whole show is synthesised live with the Web Audio API: drums, bass, guitar, vocal, keys, crowd, arena reverb. There are no audio files. Notes are scheduled from the loop time, so the music and the timeline cannot drift apart. That matters because the music is evidence: the guitar drops out when the guitarist leaves the stage, the vocal stops when the singer does, and one instrument keeps playing when it should not.
- **Everyone has a schedule.** Eleven people move through the building on fixed routes, deterministic in song time. Changing the past changes the schedule: warn the right person and they stay at their post, and someone else's plan fails in front of you.
- **Sound depends on where you stand.** The mix is low-passed and attenuated by room, so the show is a wall of sound on the floor and a thump through the wall in the tech shop.
- **Clues come three ways.** Things you examine change with time (a hook that has a cable on it at 0:45 and not at 1:00). People say different things depending on when and where you catch them and what you already know. Some things you simply have to be standing in the right place to see.
- **The accusation is checked against your evidence,** not just the name. A correct guess with nothing behind it is rejected, with a hint about what is missing. A wrong name gets a rebuttal drawn from what you have found.
- **Three ways to stop it, two endings.** You can fix the sabotage yourself without ever learning who did it. That saves her and solves nothing.
- **You are guided.** A gold marker always points at the best next lead, people with something new to say carry a gold "!", and every clue is filed with a line saying what it means.
- **People talk.** Lines are spoken with the browser's speech engine where it is available, each character in their own voice, with a synthesised, positioned murmur as the fallback.
- **Rendering:** Three.js. Moving-head spotlights with additive beam cones, an audio-synced LED wall shader, 1,500 instanced crowd members animated in the vertex shader, bloom, and a renderer that drops to a lighter path on slow machines.

## Layout

```
index.html        UI: HUD, dialogue, notebook, title and ending screens
js/story.js       the case: timeline, schedules, clues, conversations, the logic that judges an accusation
js/world.js       the venue: geometry, colliders, lighting rig, crowd
js/people.js      jointed figures, faces, hair and their procedural animation
js/voice.js       spoken lines
js/audio.js       the synthesised show
js/main.js        game loop, player, interaction
vendor/           three.js r170 (MIT, licence included)
fonts/            DM Sans (SIL Open Font License, licence included)
```

## Honest notes

- The art is procedural: no scanned models or photo textures. It aims for the feel of a dark arena, not photorealism.
- The case is authored, not generated. There is one killer.
- Desktop only for now. No touch controls.
- It was built and tested with scripted play in a software-rendered browser (the full case is solved end to end by script), so frame rate on real GPUs has not been measured, and the spoken voices depend on what your browser provides.

The game's own code is MIT licensed (see `LICENSE`). Built by Milan Gupta.
