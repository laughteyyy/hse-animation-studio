# Asset prompts for the cut-out rig and new sets

Generate each item as **one separate image**. Always attach the latest approved reference image of the character. Send the results back as they come out; matting, scaling and rigging are done in the repo (`tools/matte_sprites.py`, `tools/rig_build.py`).

General rules for every image:
- Plain pure white background, no shadow on the floor, no frame, no text, no watermark.
- Same clay / polymer-clay style and the same soft light from the upper left as the reference.
- Nothing touches the image edges.
- Square 1:1 is fine for hands; portrait 3:4 for full body; 9:16 for backgrounds.

---

## A. Ben's hands (the most important set)

Base prompt (keep it word for word, change only the last line):

```
Same character as the reference image (Ben, claymation safety officer, black work gloves with an orange patch on the back of the glove and a dark wrist cuff). Close-up of ONLY his RIGHT hand in the black work glove, cut off cleanly at the wrist cuff: no forearm, no sleeve, no skin. The wrist cuff sits at the bottom centre of the image and the hand points upward. Same clay style, same glove size, colour and texture as the reference, soft light from the upper left. Plain pure white background, no shadow, no frame, no text. Hand pose:
```

Hand poses (one image each):
1. relaxed, hanging loose, fingers gently curled, seen from the side (back of the hand toward the viewer)
2. loose fist, knuckles toward the viewer
3. pointing with the index finger straight up, other fingers curled, side view
4. pointing at the viewer (index finger toward the camera, foreshortened)
5. thumbs up, back of the hand toward the viewer
6. open palm facing the viewer, fingers together, like "stop"
7. open palm facing up, slightly cupped, presenting something
8. counting two: index and middle finger up
9. counting three: index, middle and ring finger up
10. OK sign
11. gripping a cylindrical handle (empty grip, no object)
12. waving: open palm, fingers slightly spread

The left hand is made by mirroring in the rig (the gloves have no text), so the right hand is enough.

## B. Ben full-body extra poses

Use the skill's two-panel pose prompt (`1. TUTUP` / `2. BUKA`, only the mouth differs) with these poses:
1. sitting on a wooden crate, front view, hands resting on his knees
2. sitting on a crate, leaning forward, elbows on knees, chin on one fist (thinking)
3. kneeling on one knee, front view, both hands on the raised knee

(Crouch and bend already exist: `ben_crouch`, `ben_bend`.)

## C. R.O.B.I.'s hands

```
Same character as the reference image (R.O.B.I., cream and orange clay robot). Close-up of ONLY his small black rubbery RIGHT robot hand with the cream and orange wrist ring, cut off cleanly at the wrist ring: no arm. The wrist ring sits at the bottom centre and the hand points upward. Same clay style, soft light from the upper left. Plain pure white background, no shadow, no frame, no text. Hand pose:
```
1. open palm facing the viewer  2. fist  3. pointing up with the index finger  4. thumbs up  5. waving, fingers spread  6. peace sign  7. open palm up, presenting

## D. New sets (backgrounds), 9:16

```
Claymation diorama background, handmade clay texture with subtle fingerprints, soft cinematic studio lighting, warm key light from the upper left, gentle depth of field. Vertical 9:16. No characters, no people, no text, no logos, no readable signs. Open empty floor space in the lower centre where two characters will stand. Camera at standing eye height looking slightly down. Same style as the reference background. Scene:
```
Scenes:
1. K3 / safety office briefing room with a whiteboard (blank), chairs, a first-aid cabinet, a window with daylight
2. scaffolding and a fixed steel staircase on a building site, guard rails, sky behind
3. electrical room with grey control panels and cable trays (panels closed, no labels)
4. chemical storage area with drums on spill pallets and a yellow cabinet (no labels)
5. loading dock with a parked forklift, pallets and a roller door, afternoon light
6. workshop bench with hand tools, a vice and a pedestal grinder
7. canteen / break area with tables, lockers and a water cooler (closing scenes)
8. night shift version of the production floor, cooler light, a few warm lamps

For each scene, if your generator allows it, also make **one foreground prop image on white** that matches the scene (for example a traffic cone pair, a pallet stack, a drum, a toolbox). It is placed in front of the characters for extra depth.

## E. Music (optional)

If you generate music with an AI tool: instrumental only, upbeat and light, 100-115 BPM, playful plucks/marimba + soft bass + light percussion, no vocals, loopable, 60-90 s. Say which tool made it so the licence can be checked.
