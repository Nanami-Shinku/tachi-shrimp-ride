"""Synthesize both demo cues locally using MIDI pitches and simple oscillators."""
import os
from pathlib import Path
import subprocess

import numpy as np


RATE = 44100
AUDIO = Path(__file__).resolve().parents[2] / 'assets' / 'audio'


class Track:
    def __init__(self, tempo, bars):
        self.beat = 60 / tempo
        self.data = np.zeros((round(RATE * self.beat * bars * 4), 2), dtype=np.float32)
        self.noise = np.random.default_rng(712)

    def add(self, beat, signal, amp, pan=0.0):
        start = round(beat * self.beat * RATE)
        n = min(len(signal), len(self.data) - start)
        if n > 0:
            self.data[start:start+n] += amp * signal[:n, None] * np.sqrt([1-pan, 1+pan])

    def note(self, beat, pitch, beats, amp, pan=0.0, voice='keys'):
        f = 440 * 2 ** ((pitch - 69) / 12)
        t = np.arange(round(RATE * beats * self.beat)) / RATE
        phase = 2 * np.pi * t * f
        if voice == 'bass':
            wave = np.sin(phase) + .28 * np.sin(phase*2) + .1 * np.sin(phase*3)
            envelope = np.exp(-t*3.5)
        elif voice == 'bell':
            wave = np.sin(phase) + .21 * np.sin(phase*2.01) + .13 * np.sin(phase*3.97)
            envelope = np.exp(-t*5)
        elif voice == 'brass':
            wave = sum(np.sin(phase*j) / j for j in range(1, 8))
            envelope = .47 + .53*np.exp(-t*11)
        else:
            wave = np.sin(phase + .63*np.exp(-t*8)*np.sin(2.002*phase))
            wave += .19*np.sin(2*phase) + .22*np.sin(1.003*phase)
            envelope = np.exp(-t*3.9)
        release = np.minimum(1, (t[-1]-t)/.043)
        signal = wave * envelope * release * (1 - np.exp(-t*310))
        self.add(beat, signal, amp, pan)
        if voice in ('keys','bell'):
            self.add(beat+.375, signal, amp*.13, -pan)

    def percussion(self, beat, kind, gain):
        t = np.arange(round(RATE*.19))/RATE
        noise = self.noise.normal(0, 1, len(t))
        if kind == 'kick':
            hit = np.sin(2*np.pi*(58*t + 2.8*(1-np.exp(-41*t)))) * np.exp(-19*t)
        elif kind == 'rim':
            hit = (.41*noise + np.sin(2*np.pi*247*t)) * np.exp(-36*t)
        else:
            hit = np.diff(noise, prepend=0) * np.exp(-62*t)
        self.add(beat, hit, gain)

    def save(self, name, title):
        data = np.tanh(self.data * 1.94)
        fade = np.linspace(0,1, int(RATE*.055))[:,None]
        data[:len(fade)] *= fade
        data[-len(fade):] *= fade[::-1]
        AUDIO.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            os.environ.get('FFM', 'ffmpeg'), '-v', 'error', '-y', '-f', 'f32le',
            '-ar', str(RATE), '-ac', '2', '-i', 'pipe:0', '-c:a', 'aac', '-b:a', '144k',
            '-metadata', f'title={title}', '-movflags', '+faststart', str(AUDIO / name)
        ], input=data.astype('<f4').tobytes(), check=True)


def coast():
    track = Track(130, 24)
    changes = [
        (38, [57,62,66,73]), (42, [57,61,64,69]), (43, [59,62,66,71]),
        (45, [57,62,64,69]), (47, [59,62,66,73]), (40, [55,59,62,66]),
        (43, [57,59,62,66]), (45, [55,61,64,69])
    ]
    tune = [
        [74,0,78,81,0,78,76,0], [73,0,0,69,76,0,0,0],
        [71,74,78,0,81,0,83,0], [81,0,76,0,0,0,69,73],
        [74,0,78,0,73,0,71,0], [67,0,71,74,0,76,0,0],
        [78,0,74,0,71,0,74,78], [76,0,73,0,0,0,0,0]
    ]
    for i in range(24):
        t = 4*i
        bass, chord = changes[i%8]
        track.note(t,bass,1.65,.132,voice='bass')
        track.note(t+2.5,bass+7,.94,.095,voice='bass')
        for j, k in enumerate([0,1,2,3,1,0,3,2]):
            track.note(t+j/2,chord[k],1.45,.059, .42*(-1)**j)
        for j, n in enumerate(tune[i%8]):
            if n:
                track.note(t+j/2,n,2.1,.109,.14,'bell' if i < 8 else 'keys')
                if 8 <= i < 16:
                    track.note(t+j/2,n+12,1.6,.033,-.35,'bell')
        if i >= 4:
            for j in range(8):
                track.percussion(t+j/2,'tick',.021 if j%2 else .009)
            for j in (0,2.5):
                track.percussion(t+j,'kick',.165)
            for j in (1,3):
                track.percussion(t+j,'rim',.056)
    track.save('ride.m4a','海风出发')


def sprint():
    track = Track(165, 6)
    for j in range(12):
        t = 2*j
        n = [38,38,41,43,45,45,46,48,50,43,38,38][j]
        if j < 9:
            for i in range(4):
                track.note(t+i*.5,n+12*(i%2),.42,.134,voice='bass')
                track.percussion(t+i*.5,'tick',.018)
            track.percussion(t,'kick',.18)
            track.percussion(t+1,'rim',.076)
            for i, step in enumerate([0,7,12,7] if j%2 == 0 else [12,0,7,15]):
                track.note(t+i*.5, n+24+step,.34,.076,.24*(-1)**i,'brass')
    for t,n in [(18,81),(18.5,78),(19,74),(20,63),(21,62)]:
        track.note(t,n,1.25,.143,voice='brass')
        track.note(t,n-12,1.8,.11,voice='bell')
    track.save('boost.m4a','龟速冲刺')


if __name__ == '__main__':
    coast()
    sprint()
