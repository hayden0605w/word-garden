"""Prepare level-matched IPA playback copies from the source recordings."""

import base64
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from scipy.signal import lfilter, resample_poly


SAMPLE_RATE = 48000
TARGET_LEVEL_DB = -15.0
MAX_PEAK_DB = -1.0
# BS.1770 K-weighting coefficients at 48 kHz.
SHELF = ([1.53512485958697, -2.69169618940638, 1.19839281085285],
         [1, -1.69065929318241, 0.73248077421585])
HIGH_PASS = ([1, -2, 1], [1, -1.99004745483398, 0.99007225036621])


def decode(mp3):
    pcm = subprocess.run(
        ['ffmpeg', '-v', 'error', '-xerror', '-f', 'mp3', '-i', 'pipe:0',
         '-ar', str(SAMPLE_RATE), '-ac', '1', '-f', 'f32le', 'pipe:1'],
        input=mp3, capture_output=True, check=True,
    ).stdout
    return np.frombuffer(pcm, dtype='<f4')


def measure(pcm):
    weighted = lfilter(*HIGH_PASS, lfilter(*SHELF, pcm))
    frame_size = SAMPLE_RATE // 50
    frames = np.lib.stride_tricks.sliding_window_view(weighted, frame_size)[::frame_size // 2]
    power = np.mean(frames**2, axis=1)
    # Use active 20 ms windows so the different leading and trailing silences
    # do not make two clips with equally loud speech measure differently.
    active = power[power > max(power.max() * 0.01, 1e-8)]
    if len(active) == 0:
        raise ValueError('The IPA recording has no measurable sound')
    peak = np.max(np.abs(resample_poly(pcm, 4, 1)))
    return float(10 * np.log10(active.mean())), float(20 * np.log10(peak))


def normalize(item):
    symbol, encoded = item
    pcm = decode(base64.b64decode(encoded, validate=True))
    start_level, start_peak = measure(pcm)
    gain = TARGET_LEVEL_DB - start_level
    ceiling = -1.8

    with TemporaryDirectory() as directory:
        output = Path(directory) / 'clip.mp3'
        for _ in range(7):
            filters = [f'volume={gain:.5f}dB']
            if start_peak + gain > ceiling:
                limit = 10 ** (ceiling / 20)
                filters.append(f'alimiter=limit={limit:.5f}:attack=3:release=32:level=0:latency=1')
            subprocess.run(
                ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SAMPLE_RATE),
                 '-ac', '1', '-i', 'pipe:0', '-af', ','.join(filters), '-c:a', 'libmp3lame',
                 '-b:a', '96k', str(output)],
                input=pcm.tobytes(), check=True,
            )
            encoded = output.read_bytes()
            adjusted = decode(encoded)
            level, peak = measure(adjusted)
            if abs(TARGET_LEVEL_DB - level) <= .5 and peak <= MAX_PEAK_DB:
                if abs(len(adjusted) - len(pcm)) > SAMPLE_RATE * .03:
                    raise ValueError(f'Playback timing changed for /{symbol}/')
                return symbol, base64.b64encode(encoded).decode('ascii'), start_level, level, peak
            gain += .9 * (TARGET_LEVEL_DB - level)
            if peak > MAX_PEAK_DB:
                ceiling -= peak - MAX_PEAK_DB + .25
    raise ValueError(f'Volume target did not converge for /{symbol}/')


def main():
    audio_dir = Path(__file__).resolve().parents[1] / 'audio-phonemes'
    source = json.loads((audio_dir / 'ipa-recordings.json').read_text(encoding='utf-8'))
    clips = source['clips'] | source['kokoro']
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(normalize, sorted(clips.items())))
    playback = {symbol: encoded for symbol, encoded, *_ in results}
    with TemporaryDirectory(dir=audio_dir, prefix='.ipa-volume-') as directory:
        staged = Path(directory) / 'ipa-playback.json'
        staged.write_text(json.dumps(playback, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        staged.replace(audio_dir / staged.name)
    for symbol, _, before, after, peak in results:
        print(f'/{symbol}/   active level {before:5.1f} → {after:5.1f} dB   peak {peak:5.1f} dBTP')


if __name__ == '__main__':
    main()
