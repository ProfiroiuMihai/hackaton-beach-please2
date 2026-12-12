"""Personal aftermovie "VARA TA" — artist live sets mashed with a participant's own clips.

Vertical 1080x1920, ~53 s, four acts on four live songs:
  ZIUA (Ursaru)  ->  APUSUL (Noua Unspe)  ->  NOAPTEA (Playboi Carti drop)  ->  ULTIMA PIESĂ (IDK)
Every cut sits on a detected beat; when an artist is on screen the picture is
in sync with the live audio we hear (same source timecode).

usage:  python3 aftermovie/make.py [--preview]     (needs ffmpeg + Pillow)
"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
DL = os.path.expanduser("~/Downloads")
BUILD = os.environ.get("BUILD_DIR", os.path.join(HERE, ".build"))
OUT = os.path.join(HERE, "vara-ta.mp4")
W, H, FPS = 1080, 1920, 30
FONT = "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf"
GREEN, PINK = (0, 255, 0), (226, 76, 248)


def dl(prefix):
    for f in sorted(os.listdir(DL)):
        if f.startswith(prefix):
            return os.path.join(DL, f)
    raise FileNotFoundError(prefix)


SRC = {
    "ursaru": dl("URSARU X MADATORRICELLI - Hai tu Maria"),
    "noua": dl("NOUA UNSPE - Lacrimi din soare"),
    "carti": dl("Playboi Carti - CARNIVAL"),
    "idk": dl("IDK - Celopatra"),
    "terorist": dl("AlbertNbn - Terorist"),
    "yeat": dl("Yeat - Griddle"),
    "sunsetgirl": dl("Albert NBN va c"),
    "dusk": dl("În seara asta se scumpesc"),
    "france": f"{REPO}/public/media/bp/stories/france.mp4",
    "liam": f"{REPO}/public/media/bp/stories/liam.mp4",
    "ukfriends": f"{REPO}/public/media/bp/stories/uk-friends.mp4",
    "djmoon": f"{REPO}/public/media/bp/stories/djmoon.mp4",
    "ukcouple": f"{REPO}/public/media/bp/stories/uk-couple.mp4",
    "alessio": f"{REPO}/public/media/bp/stories/alessio.mp4",
}
WIDE = {"ursaru", "noua", "carti", "idk", "terorist", "yeat"}  # 16:9 live sets

# ---- music: (song, source in-point, output start, output end) --------------------------
# beat grids measured on the kick drum: Ursaru 0.75 s, Noua 0.785 s, Carti 0.395 s, IDK 0.90 s
A0, B0, C0, D0 = 2.155, 58.21, 6.99, 151.09
TA, TB, TC, TD, TEND = 0.0, 12.75, 23.74, 39.15, 53.0

GRADE = {
    "day": "eq=contrast=1.06:saturation=1.14,colorbalance=rs=0.03:bs=-0.03",
    "gold": "eq=contrast=1.08:saturation=1.2,colorbalance=rs=0.07:gs=0.01:bs=-0.07:rm=0.04:bm=-0.05",
    "night": "eq=contrast=1.12:saturation=1.22,colorbalance=rs=0.02:bs=0.05:bm=0.02",
    "outro": "eq=contrast=1.08:saturation=1.12,colorbalance=rs=0.02:bs=0.02",
}

# ---- the edit: (out_start, out_end, source, in_point | None=in-sync, crop_center_x, grade, overlays, fx)
# in_point None -> picture taken at the same timecode as the act's audio (lip sync).
S = []


def shot(t0, t1, src, at, cx=0.5, grade="day", tags=(), fx=""):
    S.append(dict(t0=t0, t1=t1, src=src, at=at, cx=cx, grade=grade, tags=list(tags), fx=fx))


def sync(act_t0, act_src0, t0):
    return act_src0 + (t0 - act_t0)


# ZIUA — Ursaru "Hai tu Maria"
shot(0.00, 3.00, "ursaru", 115.4, 0.50, "day", ["title"], "push")
shot(3.00, 4.50, "france", 0.4, grade="day", tags=["ch:ZIUA"])
shot(4.50, 6.00, "ursaru", sync(TA, A0, 4.50), 0.45, "day")
shot(6.00, 7.50, "liam", 1.0, grade="day", tags=["me:oameni noi"])
shot(7.50, 9.75, "ursaru", sync(TA, A0, 7.50), 0.47, "day", ["art:URSARU × MADATORRICELLI"])
shot(9.75, 11.25, "ukfriends", 0.4, grade="day")
shot(11.25, 12.75, "ursaru", 14.2, 0.50, "day")
# APUSUL — Noua Unspe "Lacrimi din soare"
shot(12.75, 14.32, "sunsetgirl", 0.2, grade="gold", tags=["ch:APUSUL"], fx="slow")
shot(14.32, 15.89, "noua", sync(TB, B0, 14.32), 0.42, "gold", ["art:NOUA UNSPE"])
shot(15.89, 17.46, "dusk", 26.5, grade="gold")
shot(17.46, 20.60, "noua", sync(TB, B0, 17.46), 0.48, "gold")
shot(20.60, 22.17, "noua", 21.6, 0.66, "gold")
shot(22.17, 23.74, "noua", 108.5, 0.50, "gold")
# NOAPTEA — Playboi Carti "CARNIVAL", from the drop
shot(23.74, 25.32, "carti", sync(TC, C0, 23.74), 0.47, "night", ["ch:NOAPTEA", "art:PLAYBOI CARTI"], "flash")
shot(25.32, 26.11, "idk", 18.0, 0.55, "night")
shot(26.11, 26.90, "djmoon", 2.0, grade="night")
shot(26.90, 28.48, "carti", sync(TC, C0, 26.90), 0.50, "night")
shot(28.48, 29.27, "yeat", 31.0, 0.50, "night")
shot(29.27, 30.06, "ukcouple", 1.0, grade="night")
shot(30.06, 31.64, "carti", sync(TC, C0, 30.06), 0.50, "night")
shot(31.64, 32.43, "terorist", 37.0, 0.50, "night")
shot(32.43, 33.22, "alessio", 1.0, grade="night")
shot(33.22, 34.80, "carti", sync(TC, C0, 33.22), 0.50, "night")
shot(34.80, 35.59, "carti", 54.6, 0.50, "night")  # main stage, pyro at twilight
shot(35.59, 36.38, "idk", 36.6, 0.50, "night")
shot(36.38, 38.25, "carti", sync(TC, C0, 36.38), 0.50, "night")
shot(38.25, 39.15, "carti", 56.55, 0.45, "night")  # bright close-up (the in-sync one goes dark)
# ULTIMA PIESĂ — IDK "Celopatra"
shot(39.15, 41.06, "idk", sync(TD, D0, 39.15), 0.50, "outro", ["ch:ULTIMA PIESĂ", "art:IDK"])
shot(41.06, 43.31, "idk", sync(TD, D0, 41.06), 0.58, "outro")
shot(43.31, 45.11, "terorist", 121.0, 0.32, "outro")  # drone over the whole festival
shot(45.11, 47.00, "idk", sync(TD, D0, 45.11), 0.42, "outro")
shot(47.00, 49.00, "idk", sync(TD, D0, 47.00), 0.50, "outro")
shot(49.00, TEND, "idk", sync(TD, D0, 49.00), 0.50, "outro", ["end"], "endcard")


# ---- overlays (transparent PNGs, drawn with Pillow) --------------------------------------
def font(size):
    return ImageFont.truetype(FONT, size)


def shadowed(layer, blur=10, alpha=170):
    sh = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    a = layer.split()[3].filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * alpha // 255)
    sh.putalpha(a)
    out = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    out.alpha_composite(sh, (0, 6))
    out.alpha_composite(layer)
    return out


def tag_png(text, fill, size=68):
    f = font(size)
    l, t, r, b = f.getbbox(text)
    padx, pady = 22, 14
    im = Image.new("RGBA", (r - l + 2 * padx, b - t + 2 * pady), fill + (255,))
    ImageDraw.Draw(im).text((padx - l, pady - t + 2), text, font=f, fill=(0, 0, 0))
    return im


def overlay_png(tags, path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    y = 1450
    for tg in reversed([t for t in tags if ":" in t]):
        kind, text = tg.split(":", 1)
        fill = {"ch": (255, 255, 255), "art": GREEN, "me": PINK}[kind]
        size = {"ch": 74, "art": 86, "me": 74}[kind]
        p = tag_png(text, fill, size)
        y -= p.height
        im.alpha_composite(p, (64, y))
        y -= 14
    if "title" in tags:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        f1, f2, f3 = font(62), font(300), font(54)
        for txt, f, col, yy in [("BEACH, PLEASE! 2026", f1, GREEN, 560),
                                ("VARA TA.", f2, (255, 255, 255), 640),
                                ("filmul tău", f3, (255, 255, 255), 960)]:
            l, t, r, b = f.getbbox(txt)
            d.text(((W - (r - l)) // 2 - l, yy - t), txt, font=f, fill=col)
        im.alpha_composite(shadowed(lay, 14, 190))
    if "end" in tags:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        logo = Image.open(f"{REPO}/public/media/bp/logo.webp").convert("RGBA")
        lw = 620
        logo = logo.resize((lw, int(logo.height * lw / logo.width)), Image.LANCZOS)
        lay.alpha_composite(logo, ((W - lw) // 2, 560))
        d = ImageDraw.Draw(lay)
        for txt, f, col, yy in [("NE VEDEM LA ANUL.", font(132), (255, 255, 255), 1110),
                                ("BEACH, PLEASE! 2027", font(58), GREEN, 1270)]:
            l, t, r, b = f.getbbox(txt)
            d.text(((W - (r - l)) // 2 - l, yy - t), txt, font=f, fill=col)
        im.alpha_composite(shadowed(lay, 16, 200))
    im.save(path)


# ---- render one shot --------------------------------------------------------------------
def frames(t):
    return round(t * FPS)


def render_shot(i, s):
    n = frames(s["t1"]) - frames(s["t0"])
    src = SRC[s["src"]]
    out = f"{BUILD}/shot{i:02d}.mp4"
    slow = 0.6 if s["fx"] == "slow" else 1.0
    if s["src"] in WIDE:
        # 16:9 live set -> 9:16 window from the top 870 px (drops the burned-in ticket ticker
        # at y ~872-962), kept left of the corner logo (x >= 1750).
        cw, ch = 484, 860
        x = int(min(max(s["cx"] * 1920 - cw / 2, 0), 1750 - cw - 4))
        geo = f"crop={cw}:{ch}:{x}:0,scale={W}:{H}:flags=lanczos"
    else:
        geo = f"scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H}"
    chain = [f"setpts={1/slow:.4f}*PTS" if slow != 1 else "null", f"fps={FPS}", geo, GRADE[s["grade"]],
             "unsharp=5:5:0.45", "vignette=PI/5", "noise=alls=3:allf=t+u", "format=yuv420p"]
    if s["fx"] == "push":
        chain.insert(3, f"scale={W*2}:{H*2},zoompan=z='1+0.0009*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}")
    if s["fx"] == "flash":
        chain.append("fade=t=in:st=0:d=0.22:color=white")
    if s["fx"] == "endcard":
        chain[-1:-1] = ["gblur=sigma=26", "eq=brightness=-0.16:saturation=0.9"]
        chain.append(f"fade=t=in:st=0:d=0.5:color=black")
    vf = ",".join(c for c in chain if c != "null")
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{s['at']:.3f}", "-i", src]
    if s["tags"]:
        png = f"{BUILD}/ov{i:02d}.png"
        overlay_png(s["tags"], png)
        dur = n / FPS
        # tags slide in from the left; title/end fade in
        cmd += ["-loop", "1", "-t", f"{dur:.3f}", "-i", png,
                "-filter_complex",
                f"[0:v]{vf}[v];[1:v]format=rgba,fade=t=in:st={0.25 if 'end' in s['tags'] else 0.05}:d=0.25:alpha=1,"
                f"fade=t=out:st={max(dur-0.18, 0):.3f}:d=0.18:alpha=1[o];"
                f"[v][o]overlay=x='if(lt(t,0.22),-60+60*t/0.22,0)':y=0:format=auto,format=yuv420p[out]",
                "-map", "[out]"]
        if "end" in s["tags"]:
            cmd[cmd.index("-filter_complex") + 1] = cmd[cmd.index("-filter_complex") + 1].replace(
                f"fade=t=out:st={max(dur-0.18, 0):.3f}:d=0.18:alpha=1", "null").replace(
                "x='if(lt(t,0.22),-60+60*t/0.22,0)'", "x=0")
    else:
        cmd += ["-vf", vf]
    cmd += ["-frames:v", str(n), "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-r", str(FPS), out]
    subprocess.run(cmd, check=True)
    got = int(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                              "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", out],
                             capture_output=True, text=True).stdout.strip() or 0)
    if got != n:
        raise SystemExit(f"shot {i} ({s['src']} @ {s['at']}): {got} frames, wanted {n}")
    return out


# ---- music bed ----------------------------------------------------------------------------
def render_audio():
    out = f"{BUILD}/music.wav"
    # (song, src in, out start, out end, fade in, fade out, gain dB)
    segs = [
        ("ursaru", A0, TA, TB + 0.12, 0.45, 0.25, -0.5),
        ("noua", B0 - 0.15, TB - 0.15, TC, 0.15, 0.04, 4.0),
        ("carti", C0, TC, TD + 0.35, 0.0, 0.5, 1.5),
        ("idk", D0 - 0.4, TD - 0.4, TEND, 0.4, 2.6, -1.5),
    ]
    cmd = ["ffmpeg", "-v", "error", "-y"]
    fc = []
    for k, (song, sin, t0, t1, fi, fo, g) in enumerate(segs):
        d = t1 - t0
        cmd += ["-ss", f"{sin:.3f}", "-t", f"{d:.3f}", "-i", SRC[song]]
        fx = f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g}dB"
        if fi:
            fx += f",afade=t=in:st=0:d={fi}"
        fx += f",afade=t=out:st={d - fo:.3f}:d={fo},adelay={int(round(t0 * 1000))}:all=1[a{k}]"
        fc.append(fx)
    fc.append("".join(f"[a{k}]" for k in range(len(segs))) +
              f"amix=inputs={len(segs)}:normalize=0:duration=longest,atrim=0:{TEND},"
              "loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000[mix]")
    cmd += ["-filter_complex", ";".join(fc), "-map", "[mix]", "-c:a", "pcm_s16le", out]
    subprocess.run(cmd, check=True)
    return out


def main():
    os.makedirs(BUILD, exist_ok=True)
    preview = "--preview" in sys.argv
    clips = []
    for i, s in enumerate(S):
        print(f"shot {i:02d} {s['t0']:6.2f}-{s['t1']:6.2f}  {s['src']:10s} @ {s['at']:.2f}", flush=True)
        clips.append(render_shot(i, s))
    with open(f"{BUILD}/list.txt", "w") as fh:
        fh.writelines(f"file '{c}'\n" for c in clips)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{BUILD}/list.txt",
                    "-c", "copy", f"{BUILD}/picture.mp4"], check=True)
    if preview:
        return
    music = render_audio()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{BUILD}/picture.mp4", "-i", music,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
                    "-maxrate", "14M", "-bufsize", "28M",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
                    "-shortest", OUT], check=True)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
