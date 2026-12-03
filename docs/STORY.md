# STATIC: story bible

The reference for anyone writing new lines, tapes or episodes. Check this before changing any text in `src/episodes/`.

## Premise

At 3:17 AM on December 3, every radio around Harrow Ridge starts playing the same message, in the voice of **Mara Venn**, the relay station's operator:

> "This is Mara Venn. If anyone hears this, it's the sixth. December sixth. They come out of the fog wearing faces. Don't answer the voices. And whatever happens... do not go to the tower."

The message comes from three days in the future. Mara sends it herself on December 6, from the Kestrel Lake dish (Episode 3). Each time the loop runs, she reaches the tower and follows the fresh footprints to the cornice edge, and she dies there. The body in Episode 1 is a previous Mara. The loop breaks only when she refuses the footprints (Episode 4). In Episode 5 she answers her own call from the other end.

**The rule the whole series hangs on:** the broadcast is a call, not a warning. Whoever answers it keeps the loop open. Mara's choice in the finale is to answer it differently.

## Timeline

| Episode           | Date and time   | Place                                                 | What changes                                                                                                                                              |
| ----------------- | --------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 · The Broadcast | Dec 3, 3:17 AM  | Harrow Ridge relay station and tower                  | Mara hears her own future voice. At the tower she finds her own body.                                                                                     |
| 2 · Ashgrove      | Dec 4, 2:40 AM  | Ashgrove, the mining town that burned two winters ago | A voice like Dana's leads her to the mine. The radios there name Kestrel Lake as the source.                                                              |
| 3 · Dead Air      | Dec 6, 5:40 AM  | Kestrel Lake observatory                              | Mara realizes she is the sender. She speaks the broadcast into the dish, and the sun rises on Dec 6.                                                      |
| 4 · Whiteout      | Dec 6, 11:48 PM | Harrow Ridge, north face                              | She shuts the tower down and lights flares. She does not follow the footprints. A helicopter lifts her off. It is Dec 7.                                  |
| 5 · Carrier       | Dec 7, 3:17 AM  | Harrow Valley rail yard                               | The helicopter crashes. Three relays carry a silent carrier wave. At the signal box, Mara talks to herself on Dec 3 and tells her to wait for the flares. |

3:17 AM recurs on purpose: it is the minute the loop opens.

## Characters

- **Mara Venn**: relay operator at Harrow Ridge. She is practical and speaks in short, plain sentences, describing what she sees and what she will do next. She never explains the mystery aloud, and she gets quieter as she understands more.
- **Dana Ruiz**: Mara's friend. She died in the Ashgrove mine fire two winters ago. The thing on the radio uses her voice because it is a voice Mara would follow. Her own tapes (5 and 11) are genuine and predate the loop. Tape 11 was recorded three winters ago, before the fire.
- **The unlabeled tapes**: Mara's own voice from earlier loops. Each loop she gets calmer and more tired, and by Tape 15 there is no static at all. These tapes are the only reliable narrator.
- **Pilot T. Reyes**: rescue pilot (Episodes 4 and 5). He is calm and procedural. He disappears after the crash; whether he was ever really there is left open.
- **Supporting voices**: Ranger Hollis (Tape 1), Sheriff Okafor (Tape 4), Dr. Hale (Tapes 7 and 8), J. Pruitt (Tape 10) and the Harrow Valley signalman (Tape 14). Each tape is a witness's account of one creature's rule.

## Creatures

Each creature has one rule the player can learn. A tape or a line introduces it, and the menu entry restates it (`FOE` in `src/actors/types.js`).

| Creature | Rule                                                                           | First appears |
| -------- | ------------------------------------------------------------------------------ | ------------- |
| Hollow   | Hunts by sound. Crouching delays it.                                           | Episode 1     |
| Stiller  | Cannot move while lit.                                                         | Episode 1     |
| Mimic    | Speaks in voices you know and charges when you are close.                      | Episode 1     |
| Cinder   | Hunts light. Switch the flashlight off.                                        | Episode 2     |
| Echo     | Moves only while you move.                                                     | Episode 3     |
| Hush     | Can only be seen or hurt inside the flashlight beam, and attacks in whiteouts. | Episode 4     |
| Skitter  | Comes in packs of three. Light scatters them only briefly.                     | Episode 5     |

The mimics' lines (`mlines`) are always things a lost person might say, and each episode's set ends with "I can see your light."

## Writing rules

- **Dates and times must agree** with the timeline above. "Two winters ago" means the Ashgrove fire, and nothing else.
- **Tapes are numbered 1 to 15 in story order**, three per episode. The third tape of each episode is unlabeled and is Mara's own voice.
- **Subtitles are short**: one breath per line. Radio lines come from someone else; Mara's lines are hers. Use `''` as the speaker for narration only.
- **Avoid explaining the mystery.** Let the tapes and the player's actions carry it.
- **Each episode's "Previously" recap** (`prev` in the episode data) covers only what the player saw, in the second person and the past tense.

The automated checks in `tests/episodes.test.js` cover the structural rules: objectives, tapes, enemy types and menu entries.
