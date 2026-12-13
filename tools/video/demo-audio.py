"""Mix a 48 kHz stereo soundtrack and mux the 60 fps feature demo."""
import json
import os
from pathlib import Path
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "assets" / "audio"
OUT = ROOT / "dist" / "video"
WORK = OUT / "_work"
FFMPEG = os.environ.get("FFM") or "ffmpeg"
RATE = 48_000


def decode(filename, samples):
    """Loop shorter cues, and decode only the portion used by the edit."""
    path = AUDIO / filename
    if not path.is_file():
        raise FileNotFoundError(path)
    raw = subprocess.check_output(
        [
            FFMPEG, "-v", "error", "-stream_loop", "-1", "-i", path,
            "-t", str((samples + RATE) / RATE), "-ac", "2", "-ar", str(RATE),
            "-f", "f32le", "pipe:1",
        ]
    )
    track = np.frombuffer(raw, dtype="<f4").reshape(-1, 2)
    if len(track) < samples:
        raise ValueError(f"无法解码完整配乐 {filename}")
    return track


def mix_audio(cfg):
    fps = cfg["fps"]
    if RATE % fps:
        raise ValueError("音频采样率必须是视频帧率的整数倍")
    per = RATE // fps
    length = per * cfg["duration"]
    start, end = per * cfg["start"], per * cfg["end"]
    snap, play = [a["frame"] * per for a in cfg["actions"] if a["act"] == "Space"]
    mix = np.zeros((length, 2), dtype=np.float32)
    ride = decode("ride.m4a", length - (end - start) - (play - snap))
    burst = decode("boost.m4a", end - start)
    rand = np.random.default_rng(9273)

    def music(clip, begin, finish, offset, amp, fade_in, fade_out):
        track = clip[offset:offset + finish - begin] * amp
        for edge, duration in ((track, fade_in), (track[::-1], fade_out)):
            n = min(len(track), round(RATE * duration))
            edge[:n] *= np.sin(np.linspace(0, np.pi / 2, n))[:, None] ** 2
        mix[begin:finish] += track

    # Playback speed affects only the animation. The main track pauses during
    # the camera freeze and resumes at its previous sample after the bonus.
    music(ride, 0, snap, 0, .805, .028, .038)
    music(ride, play, start, snap, .805, .025, .068)
    music(burst, start, end, 0, .74, .014, .33)
    music(ride, end, length, start - (play - snap), .805, .028, .57)

    def add(when, samples, volume, pan):
        i = round(RATE * when)
        n = min(length - i, len(samples))
        if n > 0:
            mix[i:i + n] += samples[:n, None] * volume * np.sqrt([1 - pan, 1 + pan])

    def chime(when, freq, level, duration, pan=0, slide=0):
        t = np.arange(int(duration * RATE)) / RATE
        w = 2 * np.pi * freq * t * (1 + .5 * slide * t / duration)
        wave = np.sin(w) + .17 * np.sin(2.003 * w) + .08 * np.sin(3.002 * w)
        envelope = (1 - np.exp(-t * 930)) * np.exp(-t * (5 / duration))
        add(when, wave * envelope * np.minimum((duration - t) * 220, 1), level, pan)

    def noise(when, duration, spread, volume, pan=0, curve=0):
        t = np.arange(int(duration * RATE)) / RATE
        n = np.convolve(rand.normal(0, 1, len(t)), np.hanning(spread), "same")
        n /= n.std() + 1e-9
        if curve:
            n *= np.exp(-t * curve / duration) * (1 - np.exp(-t * 2100))
        else:
            n *= np.sin(t * np.pi / duration) ** 2.5
        add(when, n, volume, pan)

    def turn(t):
        noise(t - .195, .29, 26, .013, -.46)
        noise(t - .132, .31, 14, .009, .47)

    def bell(t):
        for lag, f, v in [(0, 1292, .064), (.097, 1305, .069)]:
            for r, s in [(1, 1), (1.018, .30), (1.535, .32), (2.622, .143)]:
                chime(t + lag, f * r, v * s, 1.1 / r, .23)

    bell(.4)
    turn(3.7)
    tones = {"s1": 740, "s15": 880, "s2": 987.8, "s3": 1174.66, "normal": 659.255}
    for action in cfg["actions"]:
        kind = action["act"]
        now = action["frame"] / fps
        if kind in ("sakura", "b"):
            turn(now)
        if kind in ("cam", "c", "full", "h", "pick", "sakura", "b"):
            noise(now, .052, 9, .022, .22, 7)
            chime(now, 790 if kind == "pick" else 1090, .043, .078, .27, -.68)
        if kind in tones:
            f = tones[kind]
            chime(now, f, .074, .18, -.15, .1)
            chime(now + .037, f * 1.5, .036, .165, .2)

    # A shutter, then a short acoustic release during the still frame.
    for delay, vol in [(.068, .18), (.149, .11), (.21, .075), (.31, .043)]:
        n = int(delay * RATE)
        tail = ride[snap - n:snap][::-1] * vol * np.sin(np.linspace(0, np.pi, n))[:, None]
        mix[snap:snap + n] += tail
    for delay, vol in [(0, .085), (.036, .029), (.113, .072), (.135, .035)]:
        noise(snap / RATE + delay, .072, 7, vol, -.08, 6)
        chime(snap / RATE + delay, 320, .051, .053, 0, -1.08)
    chime(snap / RATE + .14, 1400, .027, .45, .3)
    chime(play / RATE, 880, .065, .115, -.33, .16)

    # Wind-up, point counter, turtle and punch line.
    t0 = start / RATE
    turn(t0)
    chime(t0, 207, .107, .327, .12, 3.25)
    for i in range(27):
        chime(t0 + i / 4.3, 780 * (2 ** ((i % 5) / 12)), .039, .085, .47 if i % 2 else -.47, .65)
    chime(t0 + 3.42, 435, .069, .24, -.33, -.43)
    chime(t0 + 3.54, 560, .054, .22, -.33, -.51)
    for t, f in [(6.225, 322), (6.396, 227)]:
        chime(t0 + t, f, .116, .63, 0, -.61)
        chime(t0 + t, f * .5, .095, .6, -.25, -.58)
    bell(end / RATE + .07)

    # Soft limiting only above the peak threshold.
    excess = np.maximum(np.abs(mix) - .795, 0.)
    return np.sign(mix) * (np.minimum(np.abs(mix), .795) + np.tanh(excess / .068) * .068)


def export():
    picture = WORK / "picture.mp4"
    if not picture.is_file() or not (WORK / "edits.json").is_file():
        raise FileNotFoundError("请先运行 demo.cjs 渲染完整的功能演示")
    cfg = json.loads((WORK / "edits.json").read_text(encoding="utf-8"))
    mix = mix_audio(cfg)
    wav = WORK / "stereo.wav"
    subprocess.run(
        [
            FFMPEG, "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
            "-i", "pipe:0", "-c:a", "pcm_s24le", wav,
        ],
        input=mix.astype("<f4").tobytes(),
        check=True,
    )
    final = OUT / "太刀虾海边蹬单车 - 功能演示.mp4"
    pending = WORK / "demo.mux.mp4"
    subprocess.run(
        [
            FFMPEG, "-v", "error", "-y", "-i", picture, "-i", wav,
            "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "-1",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", pending,
        ],
        check=True,
    )
    pending.replace(final)
    print(final)


if __name__ == "__main__":
    export()
