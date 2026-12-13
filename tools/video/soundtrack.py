"""Add the sample music tracks to the 24 fps films rendered by film.cjs."""
import json
import os
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "dist" / "video"
WORK = OUT / "_work"
AUDIO = ROOT / "assets" / "audio"
FFMPEG = os.environ.get("FFM") or "ffmpeg"


def mux(clip, fps):
    picture = WORK / (clip["id"] + ".mp4")
    music = AUDIO / clip["audio"]
    if not picture.is_file():
        raise FileNotFoundError(f"缺少 {picture}，请先运行 film.cjs")
    if not music.is_file():
        raise FileNotFoundError(f"缺少配乐 {music}")

    duration = clip["frames"] / fps
    fade_out = min(.43, duration / 2)
    filters = (
        f"atrim=duration={duration},asetpts=PTS-STARTPTS,volume=0.64,"
        f"afade=t=in:d={min(.065, fade_out)},"
        f"afade=t=out:st={duration - fade_out}:d={fade_out}"
    )
    final = OUT / (clip["title"] + ".mp4")
    pending = WORK / (clip["id"] + ".mux.mp4")
    subprocess.run(
        [
            FFMPEG, "-hide_banner", "-v", "error", "-y",
            "-i", picture, "-stream_loop", "-1", "-i", music,
            "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "-1",
            "-t", str(duration), "-c:v", "copy", "-af", filters,
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", pending,
        ],
        check=True,
    )
    pending.replace(final)
    print(final)


if __name__ == "__main__":
    settings = json.loads((HERE / "films.json").read_text(encoding="utf-8"))
    for item in settings["clips"]:
        mux(item, settings["fps"])
