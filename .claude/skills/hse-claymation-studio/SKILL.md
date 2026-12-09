---
name: hse-claymation-studio
description: Produce HSE/K3 vertical claymation shorts with Ben and R.O.B.I.: storyboards, pose/background prompts, sprite handling, lip-sync render plan, callouts and audio mix.
---

# HSE Claymation Studio (Ben + R.O.B.I.)

One skill covering the whole chain: visual identity -> asset prompts -> storyboard -> script -> render plan/code -> QC. Format: vertical 9:16 for TikTok / Reels / Shorts. Audience: international. All on-screen and spoken content is in English (dialogue, captions, titles, cards, stickers, CTA); Indonesian only if the user asks for it. Talk with the user in their own language (they write in Indonesian). The message comes first, humor makes it memorable, and humor never normalizes unsafe work.

## 0. Gatekeeper workflow (never skip a gate)

- **Stage 1 - Storyboard.** Pick the mode (section 6), write the scene list (pose, background, camera, callouts). Stop and wait for approval.
- **Stage 2 - Script + assets.** Write the dialogue script (section 7) and list assets as PROVIDED / REQUIRED / GENERATED / REUSABLE (section 12). Render a silent animatic (estimated timing) so the user can judge pacing. Stop and wait for approval.
- **Stage 3 - Voice + render.** After the script is approved: generate the VO with the series voices (section 8), then timeline, render, audio mix, QC.

If the user is plainly absent or says "gas", state the assumption at the top and continue, but still stop before any irreversible step.

## 1. Global visual style

- Premium 3D claymation / polymer-clay stop-motion look: clay grain, subtle fingerprints, rounded handmade forms. Avoid glossy plastic, live-action realism, anime and flat vector art.
- Soft cinematic lighting, consistent direction and color temperature inside a scene.
- Deliberate stop-motion movement; no random jitter, no proportion changes.
- Character reference/pose assets: plain pure-white background, no frames, no floor shadow. Story environments use real clay backgrounds, not forced white.
- No company names, real logos, watermarks or readable signage unless supplied and approved. The HSE gear emblem is allowed.
- The old 2D anime character (Kak Safa) is retired. Do not use or reference her.

## 2. Characters (identity locks)

Always use the latest user-approved reference image. Never redesign from text alone; ask for the reference if it is missing.

### Ben (curious worker, asks "why?")
- Adult male, friendly, expressive. White HSE hard hat with orange stripes and gear emblem; clear safety glasses worn over the eyes (never pushed up); orange-grey hi-vis vest with HSE patch; navy workwear with reflective shin bands; black gloves; brown safety boots. Proportions are tall (~7.5 heads), so scenes show him smaller or cropped at the waist.
- Personality: spontaneous, curious, practical, occasionally overconfident. Not stupid or careless by default.
- PPE is fully and correctly worn by default. Incomplete PPE only when the story teaches that hazard, and the correction must be shown before the scene ends. PPE requirements depend on task and jurisdiction; never invent universal rules.
- Role in dialogue: asks questions, reacts, voices what the viewer wonders.

### R.O.B.I. (analyst sidekick)
- Small floating HSE assistant robot: cream/white clay body, orange accents and ear modules, black glossy face screen, glowing cyan eyes, cyan top detail, HSE gear logo on chest, small black hands, cyan hover/jet base. No legs or wheels.
- Personality: intelligent, analytical, playful, lightly witty, never condescending, serious for real hazards, not infallible. Supports human judgment; never replaces supervisors or required inspections.
- Role in dialogue: explains, analyses, shows data.
- Mouth rule: closed = eyes only; open = eyes + small mouth matching the emotion.

## 3. Reference image rules

- Use the latest approved reference for every character generation. Do not assume the previous output kept every detail.
- Check Ben: helmet, glasses, vest, bands, gloves, trousers, boots, face, proportions. Check R.O.B.I.: silhouette, screen, eyes, ear modules, antenna, logo, hands, hover glow.
- Collages/turnarounds are identity references, not production sprites.
- Reject identity drift and regenerate. Do not add radios, watches, tools, clipboards or props unless requested or part of the reference. Do not remove approved details.
- For revisions change only the requested element.

## 4. Pose asset format and prompts

One pose per generation unless the user asks for a sheet.

- Two panels side by side, pure white background, full character visible, labels exactly `1. TUTUP` (left) and `2. BUKA` (right).
- Identical pose, scale, position, camera, lighting; only the mouth changes. Ben: closed vs open mouth. R.O.B.I.: eyes only vs eyes + mouth.
- Aspect: 4:3 landscape default for R.O.B.I. and wide poses; 3:4 portrait is fine for tall Ben full body.
- Nothing touches the edges or the center line. No frames, reflections, extra props, ground shadows.
- Poses where the mouth is hidden (hand over mouth) need only a single image.

Base prompt for Ben:
```
Same character as the reference image (Ben, claymation safety officer, WHITE helmet with orange stripes, clear safety glasses, orange-grey hi-vis vest, navy coverall, brown boots), same clay style and proportions. Full body. Plain pure white background, no floor shadow, no frame. Two panels side by side with identical pose: "1. TUTUP" mouth closed, "2. BUKA" mouth open and talking. Only the mouth differs. Pose:
```
Base prompt for R.O.B.I.:
```
Same character as the reference image (R.O.B.I., cream and orange clay robot with a black face screen and cyan glowing eyes, HSE gear logo on the chest, cyan jet glow underneath), same clay style. Floating. Plain pure white background, no frame. Two panels side by side with identical pose: "1. TUTUP" eyes only, "2. BUKA" eyes plus a small mouth. Only the mouth differs. Pose:
```
Base prompt for backgrounds:
```
Claymation diorama background, handmade clay texture with fingerprints, soft studio lighting, vertical 9:16, no characters, no text. Empty open floor space in the lower-center for characters to stand. Scene:
```

### Pose library and file names (`assets/character/<ben|robi>/<name>_closed|open.png`)

Ben: point, wave, present, clipboard, stop, thumbs (closed/open/blink), listen, think (hand on chin), surprised (palms up), shrug (ask), worried (hands clasped), scratch, walk, idea (index finger up), salute (hand at helmet, relief), pointcam (points at viewer), arms_crossed (firm "wrong"), arms_wide (explaining), hips (confident), sad, crouch (inspecting), bend (hands on knees, ergonomics), hand_mouth_static (shock, single image).

R.O.B.I.: present, point, thumbs, idea (light bulb), warning (yellow triangle sign), wave, scan (= TABLET/ANALYZE, tablet with bar chart), sad (= WORRIED, hands together), celebrate (confetti), surprised (round eyes), alarm (= ALERT/EMERGENCY, red light), checklist (= APPROVED, clipboard with checks).

Only use poses that exist. If a scene needs a missing pose, list it as REQUIRED and give the user the prompt.

## 5. Backgrounds

Stored in `assets/backgrounds/` at 1080x1920 (`bg_gudang`, `bg_produksi`, `bg_halaman_sore`, more later). Backgrounds must be clay, not photographic. Planned set: warehouse, production line, meeting/K3 office, stairs/height, electrical panel, chemical area, exterior at sunset (closing scene). Text/data-only scenes use a plain navy/cream gradient built in code; no image needed.

## 6. Content modes (keep all four)

1. **Equipment / SOP.** Hook (wrong or unknown use) -> Ben asks -> R.O.B.I. explains parts/steps with callouts -> correct procedure demo -> checklist.
2. **Accident case.** User-supplied clip plays 100%, freezes at the key moment, then the layout becomes 30:70 (frozen clip on top 30%, characters and callouts in the bottom 70%). R.O.B.I. analyses root causes, Ben asks why, then the correct way. Never joke about the victim.
3. **History / standards / data.** Timeline or data scenes with big year/number callouts, R.O.B.I. as presenter, Ben as the curious viewer.
4. **Occupational health / ergonomics.** Wrong vs right posture (bend vs crouch), R.O.B.I. scan/analysis, simple routine at the end.

Every mode ends with the mandatory closing: the safe way, a short checklist, a CTA, then Ben's thumbs-up with the blink (use `thumbs`) saying "Let's go home with a big smile!".

## 7. Episode formula and dialogue rules

Seven parts: (1) Hook, (2) Dialogue Ben asks / R.O.B.I. answers, (3) Discovery, (4) Solution, (5) Light closing humor, (6) CTA, (7) Tagline "Think safe. Work smart. Go home with a big smile."

- Target 45-90 s (up to about 120 s for a deep explainer). Short lines (max about 12 words). One idea per line.
- Delivery about 2.5 words per second, 0.3-0.6 s between lines, first word within the first 0.3 s. No dead air.
- Speaker labels on every line (`BEN:`, `ROBI:`). Ben asks, R.O.B.I. explains; do not swap.
- Closing humor only after the solution is shown, never about injury or the victim, never making an unsafe act look acceptable.
- Write in simple global English: short words, no slang that only works in one country, spell out an acronym the first time (PPE = personal protective equipment). If the user also wants Indonesian, the English script is the master.

## 8. Voice and audio

- **Series voices:** Ben and R.O.B.I. speak with the user's ElevenLabs **Voice Design** voices (AI-designed for this series, not cloned from a real person). Their IDs and locked settings (model, stability, similarity, style, seed) live in `assets/voices.json`; never change them between episodes without the user's approval, so the characters always sound the same.
- `python3 tools/elevenlabs_vo.py episodes/<ep>` generates one take per line (cached; `--redo N` regenerates a line), applies the fixed chain per character (Ben: clean + compress; R.O.B.I.: the same plus a light robot colour), places the lines with their pauses into `vo.wav`, and writes exact word timings to `vo_words.json`. Then `tools/build_timeline.py` uses those timings and the VO envelope for lip-sync.
- The ElevenLabs key is a network secret for `api.elevenlabs.io` in the `hse-animation-studio` cloud environment (header `xi-api-key`); never ask for it in chat.
- Never clone or imitate a real person's voice (no celebrity or voice-actor sound-alikes) without that person's written consent. Never use other TTS voices for the characters. A line that sounds off is regenerated (`--redo`), not hand-pitched.
- Delivery: Ben young, curious, warm; R.O.B.I. young, warm, playful, lightly futuristic, never stiff or babyish. Use the text itself for delivery (punctuation, short sentences); add per-line `"pause"` seconds in the storyboard for comic timing.
- The user's own recordings remain allowed: put them in `episodes/<ep>/vo.wav` and the Whisper alignment path is used instead.
- BGM and SFX live in `assets/audio/bgm/` and `assets/audio/sfx/`. The user adds files over time and may add a short `assets/audio/CATALOG.md` listing file, mood, and best use. Read the folder and catalog before choosing; the user's library is not mandatory, so add other sounds only when needed and say so.
- Mix: BGM is a continuous bed from the first frame to the end card, ducked about 12 dB under the VO (fast attack, slow release; up to 17 dB if the track is busy). SFX on every visual event (section 9b). Final loudness -16 LUFS integrated, true peak below -1 dBTP.

## 9. Production (Stage 3)

- Render with the Remotion project in `studio/` (section 9a). `tools/sprites.py` cuts new pose sheets into sprites.
- Layout: Ben left, R.O.B.I. right, 9:16, keep a text-safe zone. Ben sprites are about 1090 px tall (full body); R.O.B.I. about 480 px. Scale Ben down or crop at the waist so both fit.
- Sprites are transparent PNG pairs; composite over backgrounds. Never bake characters into the background.
- Lip-sync: `tools/build_timeline.py` derives the VO loudness envelope at 30 fps with hysteresis and gives each frame to the speaker of the current line; closed/open sprites switch on it. Use the blink frame for the thumbs-up ending.
- Timing: the same tool aligns the script to the VO with Whisper word timestamps (script spelling is kept), so scenes, pose changes, captions, cards, stickers and SFX are all timed from the real recording.
- Camera, transitions, captions and overlays follow section 9b. Optional Three.js parallax via `@remotion/three` with layered clay backgrounds.
- Palette navy + orange, readable at phone size. Fonts (bundled through npm `@fontsource`, no web download at render): **Nunito Black/ExtraBold** for captions, titles, cards and stickers; **Anton** only for big numbers and badges.
- Text/data scenes: plain background, built entirely in code (charts, notes, bullet reveals).
- Image-to-video prompts (if used): preserve identity and materials, describe only movement, specify start pose, action, end pose, camera, duration; R.O.B.I. gets subtle hover bob and never legs; avoid finger deformation, face/logo drift, background morphing. Never synthesize audio.

## 9a. Render system (`studio/`)

1. Write `episodes/<ep>/storyboard.json`: `lines` (speaker + text, exactly the recording script), `shots` (which lines each covers, background, camera, transition, Ben/R.O.B.I. pose and position), plus optional `title`, `cards`, `stickers`, `recap`, `sfx`, `bgm`. Copy `episodes/demo/storyboard.json` as the template.
2. Times are references, never hand-typed seconds: `"L3"` (line start), `"L3e"` (line end), `"W3:helm"` (word in line 3), with offsets like `"L3+0.4"`. Shots start 0.12 s before their first line. Re-timing after a new recording is automatic.
3. `python3 tools/build_timeline.py episodes/<ep>` writes `timeline.json`. Without `vo.wav` timing is estimated (animatic preview); with `episodes/<ep>/vo.wav` it aligns to the VO and adds mouth data.
4. Preview: `cd studio && npm i && npm run preview`. Render: `npx remotion render src/index.ts Episode out/<ep>.mp4 --props='{"episode":"<ep>"}'`.
5. Stills for QC: `npx remotion still src/index.ts Episode out/f.jpg --frame=<n> --props=...`.

## 9b. Editing grammar (from the reference study, pushed further)

Reference: two vertical 3D character explainers (human asks, small mascot explains): 115-138 s, a cut every 2.5-4.5 s, word-by-word captions, UI cards popping into the upper half, stickers and stamps, a recap at the end, a continuous music bed. Our version keeps that grammar and adds smoother motion: every move is eased or sprung, transitions carry motion blur, the background has parallax and depth of field.

**Shots and camera**
- One shot per line or beat; cut every 2-4 s. Never hold one framing longer than about 5 s.
- Every shot moves: `push-in`, `pull-out`, `drift-left/right`, `rise`, `focus-ben`, `focus-robi`, `focus-*-push`. No static camera.
- Rhythm: wide two-shot for setup -> close-ups on the speaker for questions and punchlines -> wide again for explanations with cards.
- Background moves at 70 % of the camera (parallax); focus shots blur it about 3 px (depth of field).
- Camera shake only on impact moments (stamps, alarms, hazard reveal).

**Transitions** (`whip-left/right` 0.27 s with blur, `zoom` 0.33 s, `slide-up` 0.33 s, `wipe` 0.4 s, `fade` 0.4 s, `cut`)
- Never the same transition twice in a row. Whip for quick back-and-forth, zoom into a reveal, slide-up into a card scene, wipe for a change of place.

**Characters**
- Always alive: Ben breathes (tiny scale and sway), R.O.B.I. hovers (bob plus tilt), and the speaker rises gently while talking (eased in and out per line, never tied to single mouth flaps, so the body never jitters).
- Mouth cadence: open runs at least 3 frames, closed gaps inside speech at least 2 frames, mouth closed between words. From the VO envelope when `vo.wav` exists; otherwise one open per syllable from the estimated word timing.
- Each pose change pops in with a short squash-and-settle. Ben and R.O.B.I. get a soft contact shadow / glow pool so they sit in the scene.
- Never mirror a sprite: it flips the HSE logo. If a character must face the other way, list the pose as REQUIRED.
- `thumbs` is a waist-up crop: place it with the cut edge below the frame (y about 1.05, scale about 1.25).

**Captions** (always on)
- 1-3 words per chunk, break after punctuation; the word being spoken is coloured by speaker: **Ben yellow `#FFC531`, R.O.B.I. cyan `#43E4F2`**, others white. The viewer knows who talks without labels.
- Nunito Black 82 px, dark stroke, dark rounded pill, centred at about 65 % of the height. Spring pop on every new chunk.
- Safe zones for TikTok/Reels/Shorts: keep text out of the bottom 17 % and the right 13 %.

**Overlays**
- Hook title: top of frame from 0 s until the end of the first exchange, keyword in yellow, words pop one after another.
- Info card: cream card with a navy header slides up into the upper half; numbered items appear on the word that says them; check/cross marks pop after. Characters stay visible below.
- Stickers: `tag` (white pill with a dot), `warn` (yellow with warning sign), `stamp-good` / `stamp-bad` (slam in, with shake), `badge`/`number` (orange circle). Tilt a few degrees; pop on the exact word.
- Recap: in the closing scene, short summary lines type in at the top left, each ends with a green check.

**Sound design**
- SFX follow events automatically when the episode `sfx` map names a file: whip/zoom -> `whoosh`, card -> `whoosh`, card item / recap line -> `tick`, check -> `ding`, sticker -> `pop`, stamp -> `stamp`.

## 9c. Other tools in the kit (use only where they beat `studio/`)

- **Blender** (`blender -b`): 3D clay props, parallax layers or a set extension rendered to PNG layers, then composited in `studio/`. Characters stay the approved 2D sprites; do not remodel Ben or R.O.B.I. in 3D.
- **huashu-motion** (skill + `om` CLI): standalone motion-graphics inserts such as a stat count-up, a kinetic title card or a data chart, rendered to MP4/MOV and dropped into an episode as a cutaway. Its `om qa` motion curve is a useful second check on a finished episode.
- **lemo-opuscar** (plugin `/lemo-opuscar:lemo-opuscar`): a library of code-rendered film styles; borrow a technique for a special episode or a cold open. Films we make with it are ours (commercial use allowed); its docs are CC BY-NC 4.0, so follow and adapt them for our films but do not copy its text into this repository.
- Voice rule applies to every tool: their TTS features (`om voice --text`, lemo-opuscar voice packages) are never used for Ben or R.O.B.I.; the characters only speak with the series voices of section 8.

## 10. Sprite processing notes

- After cutting new sprites, run `python3 tools/clean_sprites.py <stem>` once on the fresh cut (for example `ben_hips`), then check the QC sheet (`--qc out.jpg`: navy background, removed pixels outlined in red). It removes studio white left between fingers, arms and body, legs, around the jet glow and on the rim, and stray label bits; it keeps the hard hat (locked zone), the HSE logo, the reflective tape, R.O.B.I.'s cream shell and black screen, and Ben's eyes and teeth. It also rebuilds Ben's `_open` sprite as the `_closed` sprite plus only the feathered mouth area, so his eyes, glasses, helmet and hands never jump while he talks. Running it twice shrinks the edge another pixel: if a sprite needs a re-run, restore the raw cut from git first.
- If the tool prints `mouth patch SKIPPED` (currently `ben_sad`), the mouth could not be found automatically: check that pair by eye.
- Zoom QC: always look at raised hands (between the fingers), the gap between arm and body, between the legs, and the helmet top before accepting a sprite.

- Cut pairs by panel, remove the white background by flood fill from the border, keep inner whites (helmet highlights, reflective stripes), remove floor shadows.
- Align the open panel to the closed one, keep the closed body and paste only the changed face region so the body never jitters.
- Check on a magenta background; reject sprites with holes, halos or label leftovers.

## 11. HSE accuracy and visual safety

- Safety content must be technically reviewed before publication. Distinguish law, company procedure, good practice and illustration.
- OSHA, UK HSE, ILO, ISO and Indonesian regulations (UU No. 1/1970, Permenaker, SNI) are not interchangeable; confirm country, industry, task and source.
- For the international audience, frame advice as good practice ("follow the manufacturer's instructions and your site rules") unless the episode names one country's rule and its source.
- Do not invent PPE requirements, exposure limits, inspection intervals or legal citations. Flag uncertain claims for review.
- Do not depict unsafe acts as acceptable or funny. If necessary for the story, make the hazard clear and show the correction.
- Use controlled visuals or real references for safety-critical equipment details.

## 12. Asset ownership

Classify every asset: PROVIDED (user supplied), REQUIRED (user must supply before production), GENERATED (made with approved tools), REUSABLE (already in the library). The user supplies and approves voice recordings, real clips/photos, and final script, safety claims and video. Never silently replace a missing required asset with a generated substitute. Never claim approval before the user gives it.

## 13. QC checklist

- Character: matches latest reference; correct face/screen, PPE, logos, proportions; no unrequested props.
- Sprites: clean alpha, zero body jitter, consistent scale between poses.
- Environment: clay style, no company names, space for staging.
- Audio: series voices from `assets/voices.json` only, settings unchanged, robot colour only on R.O.B.I., BGM ducked, -16 LUFS.
- Timing: lip-sync on, callouts and SFX aligned, text readable on a phone, duration in range.
- Edit: cut every 2-4 s, every shot moves, no transition repeated back to back, captions on every line with speaker colours, no text in the platform UI zones, no mirrored sprites.
- HSE: PPE correct, no unsafe behavior normalized, no invented technical details.

If a critical check fails, explain the mismatch and fix or request a clearer reference. Do not present a failed asset as final.

## 14. Response behavior

Be concise and direct. For one pose or image, produce only that asset. Ask for a missing reference instead of guessing. Preserve the user's wording and labels. For revisions change only what was asked.
