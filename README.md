# HSE Animation Studio

Video edukasi K3/HSE 9:16 gaya claymation dengan **Ben** (pekerja penasaran) dan **R.O.B.I.** (robot analis).

## Struktur
- `.claude/skills/hse-claymation-studio/SKILL.md` : skill utama (dibaca otomatis oleh Claude Code)
- `assets/character/ben/`, `assets/character/robi/` : sprite PNG transparan (`<pose>_closed.png` / `<pose>_open.png`)
- `assets/backgrounds/` : background clay 1080x1920
- `assets/audio/bgm/`, `assets/audio/sfx/` : musik dan efek suara (isi sendiri; opsional `CATALOG.md`)
- `tools/sprites.py` : pemotong sprite (butuh Python, Pillow, numpy, scipy)
- `tools/build_timeline.py` : storyboard.json + vo.wav -> timeline.json (Whisper alignment + lip-sync)
- `studio/` : proyek Remotion untuk render (`npm i`, lalu `npm run preview` / render, lihat SKILL.md bagian 9a)
- `episodes/demo/` : contoh storyboard (style demo, belum direview teknis)
- `episodes/epXX/` : naskah, VO, dan hasil render per episode (mp4/zip tidak di-commit)

## Alur
1. Storyboard -> 2. Naskah rekaman + daftar aset -> 3. Render.
Suara karakter: voice ElevenLabs (Voice Design) milik seri ini, ID dan setting dikunci di `assets/voices.json` (lihat SKILL.md bagian 8).
