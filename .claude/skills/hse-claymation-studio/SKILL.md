---
name: hse-claymation-studio
description: Produce HSE/K3 vertical claymation shorts with Ben and R.O.B.I.: storyboards, pose/background prompts, sprite handling, lip-sync render plan, callouts and audio mix.
---

# HSE Claymation Studio (Ben + R.O.B.I.)

One skill covering the whole chain: visual identity -> asset prompts -> storyboard -> script -> render plan/code -> QC. Format: vertical 9:16 for TikTok / Reels / Shorts. Language: casual Indonesian unless the user asks for English. The message comes first, humor makes it memorable, and humor never normalizes unsafe work.

## 0. Gatekeeper workflow (never skip a gate)

- **Stage 1 - Storyboard.** Pick the mode (section 6), write the scene list (pose, background, camera, callouts). Stop and wait for approval.
- **Stage 2 - Script + assets.** Write the dialogue script (section 7) as a recording script for the user, and list assets as PROVIDED / REQUIRED / GENERATED / REUSABLE (section 12). Stop and wait for approval.
- **Stage 3 - Render.** Only after the user supplies the voice recordings and approves the assets: alignment, timeline, render code, audio mix, QC.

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

- Target 45-90 s. Short lines (max about 12 words). One idea per line.
- Speaker labels on every line (`BEN:`, `ROBI:`). Ben asks, R.O.B.I. explains; do not swap.
- Closing humor only after the solution is shown, never about injury or the victim, never making an unsafe act look acceptable.
- Write the English master only if the user wants both languages; otherwise write Indonesian directly.

## 8. Voice and audio

- **Never generate, clone, synthesize or replace character voices.** The user records or supplies approved VO. Stage 2 is a recording script, not TTS.
- Allowed on supplied VO: clean, trim, balance, sync, and a robot effect on R.O.B.I.'s recording (approved by the user) as long as the performance is not replaced.
- Ben: young male voice. R.O.B.I.: young male voice with light futuristic/robot effect, warm and playful, never stiff or babyish.
- BGM and SFX live in `assets/audio/bgm/` and `assets/audio/sfx/`. The user adds files over time and may add a short `assets/audio/CATALOG.md` listing file, mood, and best use. Read the folder and catalog before choosing; the user's library is not mandatory, so add other sounds only when needed and say so.
- Mix: BGM ducked about 17 dB under the VO, SFX synced to callouts, loudness -16 LUFS.

## 9. Production (Stage 3)

- Render with Remotion or the Python/ffmpeg pipeline; Remotion is preferred when running on the user's laptop. `tools/sprites.py` cuts new pose sheets into sprites.
- Layout: Ben left, R.O.B.I. right, 9:16, keep a text-safe zone. Ben sprites are about 1090 px tall (full body); R.O.B.I. about 480 px. Scale Ben down or crop at the waist so both fit.
- Sprites are transparent PNG pairs; composite over backgrounds. Never bake characters into the background.
- Lip-sync: derive the volume envelope per speaker at 30 fps with hysteresis; closed/open frames switch on it. Use the blink frame for the thumbs-up ending.
- Timing: force-align the script to the VO (e.g. pocketsphinx alignment) and time scenes, pose changes, callouts and SFX from the result.
- Camera: use slow zoom, pan, small shake on impact moments. Vary transitions (wipe, push, zoom-through, whip); never reuse one effect all video. Optional Three.js parallax via `@remotion/three` with layered clay backgrounds.
- Callouts: spring pop-in for key points only (year, number, step, header, check, CTA). Palette navy + orange, readable at phone size. Google Fonts only (suggested: Anton for headlines, Fira Sans Bold for body).
- Text/data scenes: plain background, built entirely in code (charts, notes, bullet reveals).
- Image-to-video prompts (if used): preserve identity and materials, describe only movement, specify start pose, action, end pose, camera, duration; R.O.B.I. gets subtle hover bob and never legs; avoid finger deformation, face/logo drift, background morphing. Never synthesize audio.

## 10. Sprite processing notes

- Cut pairs by panel, remove the white background by flood fill from the border, keep inner whites (helmet highlights, reflective stripes), remove floor shadows.
- Align the open panel to the closed one, keep the closed body and paste only the changed face region so the body never jitters.
- Check on a magenta background; reject sprites with holes, halos or label leftovers.

## 11. HSE accuracy and visual safety

- Safety content must be technically reviewed before publication. Distinguish law, company procedure, good practice and illustration.
- OSHA, UK HSE, ILO, ISO and Indonesian regulations (UU No. 1/1970, Permenaker, SNI) are not interchangeable; confirm country, industry, task and source.
- Do not invent PPE requirements, exposure limits, inspection intervals or legal citations. Flag uncertain claims for review.
- Do not depict unsafe acts as acceptable or funny. If necessary for the story, make the hazard clear and show the correction.
- Use controlled visuals or real references for safety-critical equipment details.

## 12. Asset ownership

Classify every asset: PROVIDED (user supplied), REQUIRED (user must supply before production), GENERATED (made with approved tools), REUSABLE (already in the library). The user supplies and approves voice recordings, real clips/photos, and final script, safety claims and video. Never silently replace a missing required asset with a generated substitute. Never claim approval before the user gives it.

## 13. QC checklist

- Character: matches latest reference; correct face/screen, PPE, logos, proportions; no unrequested props.
- Sprites: clean alpha, zero body jitter, consistent scale between poses.
- Environment: clay style, no company names, space for staging.
- Audio: VO intact, robot effect only as approved, BGM ducked, -16 LUFS.
- Timing: lip-sync on, callouts and SFX aligned, text readable on a phone, duration in range.
- HSE: PPE correct, no unsafe behavior normalized, no invented technical details.

If a critical check fails, explain the mismatch and fix or request a clearer reference. Do not present a failed asset as final.

## 14. Response behavior

Be concise and direct. For one pose or image, produce only that asset. Ask for a missing reference instead of guessing. Preserve the user's wording and labels. For revisions change only what was asked.
