"""Add a film to adillu.com in one command.

  python tools/add_film.py FILM.mp4 --id shop --title "Adillu Shop" --sells "Online shopping" \
      --line "A shopper rides her cart straight into the phone." --start 0 --length 8

Makes public/media/<id>-loop.mp4 (silent hook), <id>.mp4 (full film with sound), <id>.webp (poster),
then adds the film to public/js/films.js. Run it again with the same id to replace a film.
Needs: pip install imageio-ffmpeg
"""
import argparse, json, pathlib, re, subprocess
from imageio_ffmpeg import get_ffmpeg_exe

ROOT = pathlib.Path(__file__).resolve().parent.parent
MEDIA, MANIFEST = ROOT / "public/media", ROOT / "public/js/films.js"
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("film", type=pathlib.Path)
for name in ("id", "title", "sells", "line"): p.add_argument("--" + name, required=True)
p.add_argument("--start", type=float, default=0, help="where the hook starts, in seconds")
p.add_argument("--length", type=float, default=8, help="how long the hook runs")
for name, colour in (("bg", "#ffc531"), ("ink", "#0a3b3c"), ("mark", "#0a3b3c")): p.add_argument("--" + name, default=colour)
p.add_argument("--media-only", action="store_true", help="skip films.js")
a = p.parse_args()
if not re.fullmatch(r"[a-z0-9-]{2,30}", a.id): p.error("id: small letters, numbers and dashes only")
for c in (a.bg, a.ink, a.mark):
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", c): p.error(f"colours look like #ffc531, not {c}")
if not a.film.is_file(): p.error(f"no such file: {a.film}")

def ff(*args): subprocess.run([get_ffmpeg_exe(), "-y", "-v", "error", *map(str, args)], check=True)
size = "scale=480:854:force_original_aspect_ratio=increase:in_range=auto:out_range=tv,crop=480:854,setsar=1,fps=24,format=yuv420p"
h264 = ("-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-movflags", "+faststart")
MEDIA.mkdir(parents=True, exist_ok=True)
ff("-ss", a.start, "-t", a.length, "-i", a.film, "-an", "-vf", size, *h264, "-crf", 29, "-maxrate", "900k", "-bufsize", "1800k", MEDIA / f"{a.id}-loop.mp4")
ff("-i", a.film, "-vf", size, *h264, "-crf", 25, "-maxrate", "1500k", "-bufsize", "3000k", "-c:a", "aac", "-b:a", "128k", MEDIA / f"{a.id}.mp4")
ff("-ss", a.start, "-i", a.film, "-frames:v", 1, "-vf", size, "-c:v", "libwebp", "-quality", 72, MEDIA / f"{a.id}.webp")

if not a.media_only:
    head, _, body = MANIFEST.read_text("utf8").partition("export const films = ")
    films = json.loads(body.rstrip().rstrip(";")) if body else []
    film = {k: getattr(a, k) for k in ("id", "title", "sells", "line", "bg", "ink", "mark")}
    at = next((i for i, f in enumerate(films) if f["id"] == a.id), None)
    if at is None: films.append(film)
    else: films[at] = {**films[at], **film}  # keeps its search page address
    MANIFEST.write_text((head or "// Edited by tools/add_film.py. The first film opens the site.\n") + "export const films = " + json.dumps(films, indent=2, ensure_ascii=False) + ";\n", "utf8")
print("ready:", a.id, *(f"{f.name} {f.stat().st_size // 1024}KB" for f in sorted(MEDIA.glob(a.id + "*"))))
