"""Build the combat bank from JawkGames/popeyefighter/www/ses. Requires numpy and FFmpeg."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

rate = 32000
source = Path(sys.argv[1])
parts, cues = [], {}
rng = np.random.default_rng(31)

def append(name, samples):
    # Remove leading silence, preserve a short attack and fade the tail.
    active = np.flatnonzero(abs(samples) > max(abs(samples)) * .012)
    samples = samples[max(0,active[0]-128):active[-1]+640].copy()
    peak = max(abs(samples))
    rms = np.sqrt(np.mean(samples**2))
    samples *= min(.87/peak, .16/rms)
    fade = min(len(samples)//2, 640)
    samples[-fade:] *= np.linspace(1, 0, fade)
    samples[:32] *= np.linspace(0, 1, 32)
    cues[name] = [sum(map(len,parts))/rate, len(samples)/rate]
    parts.extend([samples, np.zeros(rate//10)])

for group, ids in [('punch','1567'),('kick','123456'),('whoosh','12345'),
                   ('jump','123'),('inis','12'),('olum','bkfhmp'),
                   ('woodfoot','1234'),('stepsnow','234')]:
    for i in ids:
        name = group+'_'+i
        raw = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(source/(name+'.mp3')),
            '-ac','1','-ar',str(rate),'-f','f32le','-'])
        append(name, np.frombuffer(raw, dtype='<f4'))
        print(name, cues[name][1])
# Original layered impacts and rising energy sweep.
t = np.arange(rate)/rate
noise = rng.standard_normal(rate)
thud = np.sin(2*np.pi*(52*t+2.8*(1-np.exp(-63*t))))*np.exp(-14*t)
append('guard', thud + (.6*np.sin(2*np.pi*435*t)+noise)*np.exp(-46*t))
append('heavy', 1.6*thud + .62*noise*np.exp(-25*t))
append('burst', thud + (np.sin(2*np.pi*(96*t+420*t*t))*.36 +
    np.convolve(noise,np.ones(12)/4,mode='same'))*np.exp(-4*t)*np.sin(20*t)**2)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1',
                '-i','-','-b:a','112k','src/combat.mp3'],
               input=np.concatenate(parts).astype('<f4').tobytes(), check=True)
Path('src/cues.json').write_text(json.dumps(cues,indent=2)+'\n')
