#!/usr/bin/env python3
"""Builds src/speech.js — the monkey's voice.

Every line the monkey says (tools/lines.js) plus a word / syllable bank (for typed «Повторюшка» text and custom
names) is spoken by Silero TTS (v4_ru, speaker xenia) and then transformed toward the owner's reference recordings
(assets/voice_src/v*.ogg): WORLD vocoder re-synthesis with the pitch moved to ~570 Hz (range compressed), formants
scaled x1.6, tempo x0.92, then an EQ matched to the long-term spectrum of the references.
Clips are mono 22.05 kHz MP3, base64, keyed by normalized text (same norm() as audio.js).

usage: python3 tools/tts.py [--lines-only]
"""
import os, sys, re, json, hashlib, subprocess, base64, io, time, warnings
warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import firwin2, fftconvolve, butter, sosfiltfilt
from scipy.ndimage import maximum_filter1d
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = '/data/voice' if os.path.exists('/data/voice') else os.path.expanduser('~/.cache/abibyan_voice')
CACHE = os.path.join(WORK, 'cache')
MODEL_CANDIDATES = [
    os.path.join('/data/voice', 'v4_ru.pt'),
    os.path.expanduser('~/.cache/torch/hub/snakers4_silero-models_master/src/silero/model/v4_ru.pt'),
    os.path.join(WORK, 'v4_ru.pt')
]
MODEL = next((p for p in MODEL_CANDIDATES if os.path.exists(p)), MODEL_CANDIDATES[0])
REFS = [os.path.join(ROOT, 'assets', 'voice_src', 'v%d.ogg' % i) for i in (2, 3, 4)]
SR = 48000
WDUR = 0.8   # words / syllables for typed text are spoken a bit faster (they get glued together)
N_WORDS = 1700
P = dict(f0t=570.0, rng=0.5, fs=1.6, dur=0.92, spk='xenia', v=4)
# Round 21: the owner picked voice B in the Round 20 A/B (tools/voice_ab.py): lines / reactions 32k (was 40k), words / syllables 24k (was 32k)
BR_LINE, BR_WORD = '32k', '24k'
CUT = {'40k': 10500, '32k': 10500, '24k': 9500}  # LAME cut-off per bitrate (24k gets a little less top, as heard in the A/B)
os.makedirs(CACHE, exist_ok=True)

# ---------------------------------------------------------------- text helpers (keep in sync with audio.js norm())
def norm(s):
    s = s.lower().replace('ё', 'е')
    s = re.sub(r'[^a-zа-я0-9\- ]+', ' ', s)
    s = re.sub(r'(^|\s)-+|-+(\s|$)', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

# stress / spelling hints for the TTS (display text -> what Silero reads)
STRESS = {
    'тепло-тепло': 'тепл+о-тепл+о', 'тепло': 'тепл+о', 'абибян': 'абибя+н', 'абибя': 'абиб+я', 'агу': 'аг+у', 'гу-гу': 'гу-г+у', 'скууучно': 'ску+-у-учно', 'хррр': 'хр-р-р',
    'блестю': 'блест+ю', 'сфоткай': 'сф+откай', 'спатеньки': 'сп+атеньки', 'бодрячком': 'бодрячк+ом', 'скуфом': 'ск+уфом',
    'шаурмы': 'шаурм+ы', 'шаурму': 'шаурм+у', 'шаурма': 'шаурм+а', 'доширак': 'дошир+ак', 'пюрешку': 'пюр+ешку', 'лианы': 'ли+аны',
    'диванчик': 'див+анчик', 'пузо': 'п+узо', 'пузико': 'п+узико', 'мозоль': 'моз+оль', 'зарядки': 'зар+ядки', 'объедение': 'объед+ение',
    'вкуснятина': 'вкусн+ятина', 'пушистик': 'пуш+истик', 'шашлычок': 'шашлыч+ок', 'чистенький': 'ч+истенький', 'энергетик': 'энерг+етик',
    'диет-чай': 'ди+ет-ч+ай', 'тёпленькая': 'тёпленькая', 'вжух': 'вж+ух', 'буэ': 'бу+э', 'скуф': 'ск+уф', 'пельмени': 'пельм+ени',
    'урчит': 'урч+ит', 'милашка': 'мил+ашка', 'обнимашки': 'обним+ашки', 'бананчик': 'бан+анчик', 'малыш': 'мал+ыш',
    'дашулик': 'даш+улик', 'дашулика': 'даш+улика', 'дашулику': 'даш+улику', 'дашуликом': 'даш+уликом',
    'оставшиеся': 'ост+авшиеся', 'кусочки': 'кус+очки', 'положил': 'полож+ил', 'холодильник': 'холод+ильник',
    'сбудется': 'сб+удется', 'хэллуин': 'хэллоу+ин', 'отвалилась': 'отвал+илась', 'спрятал': 'спр+ятал',
    'сердечки': 'серд+ечки', 'сердечко': 'серд+ечко', 'секретами': 'секр+етами',
    'шбудется': 'шб+удется', 'шбудетшя': 'шб+удетшя', 'шпрятал': 'шпр+ятал',
    'шердечки': 'шерд+ечки', 'шердечко': 'шерд+ечко', 'шекретами': 'шекр+етами',
    'оштавшиеся': 'ошт+авшиеся', 'кушочки': 'куш+очки', 'шпатеньки': 'шп+атеньки',
    'шкуфом': 'шк+уфом', 'шкуф': 'шк+уф', 'вкушнятина': 'вкушн+ятина',
    'пушиштик': 'пуш+иштик', 'чиштенький': 'ч+иштенький', 'блештю': 'блешт+ю',
    'шфоткай': 'шф+откай', 'шкууучно': 'шку+-у-учно', 'шпашибо': 'шпаш+ибо',
    'першонаж': 'першон+аж', 'гумба': 'г+умба', 'штиралки': 'штир+алки', 'поштираю': 'поштир+аю',
    'поштирать': 'поштир+ать', 'отштирал': 'отштир+ал', 'штираю': 'штир+аю', 'полощу': 'полощ+у', 'ишпачкалась': 'ишп+ачкалась', 'ишпачкалашь': 'ишп+ачкалашь',
    'клюк-клюк': 'кл+юк-кл+юк', 'птичка': 'пт+ичка', 'цыпа': 'ц+ыпа', 'обезьянка-цыпа': 'обезь+янка-ц+ыпа', 'гнездо': 'гнезд+о', 'чирик': 'чир+ик',
    'охлаждаетшя': 'охлажд+аетшя', 'передумал': 'перед+умал', 'макушку': 'мак+ушку', 'привидение': 'привид+ение', 'пятнышка': 'п+ятнышка',
}
LINE_TTS = {  # whole-line overrides
    'Абибя-а-ан!': 'Абибя+-а-а+ан!',
    'Это мой любимый першонаж - ГУМБА!!': 'Это мой люб+имый першон+аж — Г+умба!',
    'Интереееешный Вариаант': 'Интере+-е-е-ешный вари+а-а-ант!',
}
def tts_text(line):
    if line in LINE_TTS: return LINE_TTS[line]
    def rep(m):
        w = m.group(0); k = w.lower()
        if k in STRESS:
            r = STRESS[k]; return r[0].upper() + r[1:] if w[0].isupper() else r
        return w
    return re.sub(r'[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*', rep, line)

# ---------------------------------------------------------------- audio pipeline
_model = None
def model():
    global _model
    if _model is None:
        import torch
        torch.set_num_threads(2)
        _model = torch.package.PackageImporter(MODEL).load_pickle('tts_models', 'model'); _model.to('cpu')
    return _model

def synth(text):
    a = model().apply_tts(text=text, speaker=P['spk'], sample_rate=SR, put_accent=True, put_yo=True)
    return a.numpy().astype(np.float64)

_SOS_HP150 = butter(2, 150, btype='highpass', fs=SR, output='sos')
_SOS_HP180 = butter(2, 180, btype='highpass', fs=SR, output='sos')

def world_xf(x, sr=SR, f0t=None, rng=None, fs=None, dur=None, fp=5.0):
    f0t = f0t or P['f0t']; rng = P['rng'] if rng is None else rng; fs = fs or P['fs']; dur = dur or P['dur']
    x = np.concatenate([np.zeros(int(0.03 * sr)), x, np.zeros(int(0.03 * sr))])
    x = np.ascontiguousarray(sosfiltfilt(_SOS_HP150, x), dtype=np.float64)
    f0, t = pw.dio(x, sr, f0_floor=70, f0_ceil=700, frame_period=fp); f0 = pw.stonemask(x, f0, t, sr)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    v = f0 > 0
    med = 245.0  # fixed source median (xenia) so short clips are not re-centred individually
    f0n = np.where(v, f0t * (f0 / med) ** rng, 0.0)
    nb = sp.shape[1]; k = np.arange(nb); src = k / fs
    lsp = np.log(sp + 1e-16)
    spn = np.exp(np.array([np.interp(src, k, row) for row in lsp]))
    apn = np.minimum(0.84, np.array([np.interp(src, k, row) for row in ap]))
    if dur != 1.0:
        n = sp.shape[0]; m = max(2, int(round(n * dur))); pos = np.linspace(0, n - 1, m)
        i0 = np.floor(pos).astype(int); i1 = np.minimum(i0 + 1, n - 1); w = (pos - i0)[:, None]
        spn = np.exp(np.log(spn[i0]) * (1 - w) + np.log(spn[i1]) * w)
        apn = apn[i0] * (1 - w) + apn[i1] * w
        vv = (f0n[i0] > 0) & (f0n[i1] > 0)
        f0n = np.where(vv, f0n[i0] * (1 - w[:, 0]) + f0n[i1] * w[:, 0], np.where(w[:, 0] < 0.5, f0n[i0], f0n[i1]))
    return pw.synthesize(np.ascontiguousarray(f0n), np.ascontiguousarray(spn), np.ascontiguousarray(apn), sr, frame_period=fp)

def ltas(x, sr, n=2048, hop=512):
    w = np.hanning(n); fr = []; pk = np.abs(x).max() + 1e-9
    for i in range(0, len(x) - n, hop):
        seg = x[i:i + n]
        if np.sqrt((seg ** 2).mean()) < pk * 10 ** (-35 / 20): continue
        fr.append(np.abs(np.fft.rfft(seg * w)) ** 2)
    return np.fft.rfftfreq(n, 1 / sr), np.mean(fr, 0)

def smooth_oct(f, Pw, frac=1 / 3):
    out = np.empty_like(Pw)
    for i, fc in enumerate(f):
        if fc <= 0: out[i] = Pw[i]; continue
        m = (f >= fc * 2 ** (-frac / 2)) & (f <= fc * 2 ** (frac / 2)); out[i] = Pw[m].mean()
    return out

def load_refs():
    xs = []
    for p in REFS:
        y, sr = sf.read(p)
        if y.ndim > 1: y = y.mean(1)
        if sr != SR:
            import scipy.signal as ss; y = ss.resample_poly(y, SR, sr)
        xs.append(y / (np.abs(y).max() + 1e-9))
    return np.concatenate(xs)

def design_eq(tts_corpus, ntaps=1023, clamp=18):
    ref = load_refs()
    fr, Pr = ltas(ref, SR); ft, Pt = ltas(tts_corpus, SR)
    d = 10 * np.log10(smooth_oct(fr, Pr) + 1e-20) - 10 * np.log10(smooth_oct(ft, Pt) + 1e-20)
    band = (ft > 500) & (ft < 6000); d -= d[band].mean()
    d = np.clip(d, -clamp, clamp); d[ft < 250] = np.minimum(d[ft < 250], -24)
    g = 10 ** (d / 20); g[0] = 0
    return firwin2(ntaps, ft / (SR / 2), g)

_SOS_LP1 = butter(3, 2200, btype='lowpass', fs=SR, output='sos')
_SOS_LP2 = butter(3, 3600, btype='lowpass', fs=SR, output='sos')
_SOS_VO  = butter(3, [260, 2200], btype='bandpass', fs=SR, output='sos')

def _smooth_env(x, ms, sr=SR):
    w = max(3, int(ms * 0.001 * sr))
    if w % 2 == 0: w += 1
    k = np.hanning(w); k /= k.sum()
    return np.convolve(x, k, mode='same')

def finish(y, h, sr=SR):
    y = fftconvolve(y, h, mode='same')
    y = sosfiltfilt(_SOS_HP180, y)
    win = int(0.01 * sr); n = len(y) // win
    if n < 3: return y
    r = np.sqrt((y[:n * win].reshape(n, win) ** 2).mean(1) + 1e-12); pk = r.max()
    on = r > pk * 10 ** (-38 / 20)
    if not on.any(): return y * 0.0
    idx = np.where(on)[0]; a = max(0, idx[0] - 2) * win; b = min(len(y), (idx[-1] + 3) * win)
    # soft gate for near-silent frames (pauses inside the line)
    g = np.clip((20 * np.log10(r / pk) + 50) / 10, 0, 1); g = np.repeat(g, win); g = np.concatenate([g, np.full(len(y) - len(g), g[-1])])
    g = np.convolve(g, np.ones(win) / win, mode='same'); y = (y * g)[a:b]
    if len(y) < int(0.025 * sr): return y

    # 1. Subtractive zero-phase 3-band split (lo + hi_mid + hi_top === y to machine epsilon when gains == 1)
    lo = sosfiltfilt(_SOS_LP1, y)        # < 2200 Hz (F0 + F1 + vowel core)
    hi = y - lo
    hi_mid = sosfiltfilt(_SOS_LP2, hi)   # 2200 - 3600 Hz (ч/ш/ц/plosive snap)
    hi_top = hi - hi_mid                 # > 3600 Hz (WORLD x1.6 shifted ш/щ/ц sharp hiss)

    nw = max(1, len(y) // win)
    y_vo = sosfiltfilt(_SOS_VO, y)
    rv = np.sqrt((y_vo[:nw * win].reshape(nw, win) ** 2).mean(1) + 1e-12)
    rt = np.sqrt((y[:nw * win].reshape(nw, win) ** 2).mean(1) + 1e-12)
    vo_mask = rv > rv.max() * 0.25
    vo_ref = float(np.percentile(rv[vo_mask], 65)) if vo_mask.any() else float(np.percentile(rt, 70))
    vo_share = float((y_vo ** 2).sum() / ((y ** 2).sum() + 1e-12))

    # Dynamic split-band de-esser: 0 dB reduction on vowels, tames only exploding sibilant/affricate frames
    env_lo  = np.sqrt(_smooth_env(lo ** 2, 14, sr) + 1e-12)
    env_mid = np.sqrt(_smooth_env(hi_mid ** 2, 5, sr) + 1e-12)
    env_top = np.sqrt(_smooth_env(hi_top ** 2, 4, sr) + 1e-12)
    if vo_share < 0.20:
        tot_ref = float(np.percentile(rt, 75))
        ceil_mid = np.full_like(env_mid, tot_ref * 0.36)
        ceil_top = np.full_like(env_top, tot_ref * 0.22)
    else:
        ceil_mid = np.minimum(vo_ref * 0.54, vo_ref * 0.22 + 0.44 * env_lo)
        ceil_top = np.minimum(vo_ref * 0.32, vo_ref * 0.12 + 0.24 * env_lo)
    g_mid = np.where(env_mid > ceil_mid, (ceil_mid / (env_mid + 1e-12)) ** 0.90, 1.0)
    g_top = np.where(env_top > ceil_top, (ceil_top / (env_top + 1e-12)) ** 0.94, 1.0)
    y = lo + hi_mid * _smooth_env(g_mid, 5, sr) + hi_top * _smooth_env(g_top, 4, sr)

    # 2. Fast syllable/plosive transient tamer + 4ms onset-jump slope limiter
    env_tot = np.sqrt(_smooth_env(y ** 2, 9, sr) + 1e-12)
    b_ceil = max(1e-5, vo_ref * 1.24)
    g_b = np.where(env_tot > b_ceil, (b_ceil / (env_tot + 1e-12)) ** 0.78, 1.0)
    y = y * _smooth_env(g_b, 7, sr)

    w4 = max(16, int(0.004 * sr)); nf4 = len(y) // w4
    if nf4 >= 2:
        r4 = np.sqrt((y[:nf4 * w4].reshape(nf4, w4) ** 2).mean(1) + 1e-12)
        g4 = np.ones(nf4, dtype=np.float64)
        max_step = max(0.06, vo_ref * 1.18)
        prev = 0.0
        for k in range(nf4):
            cur = r4[k]
            if cur - prev > max_step and cur > 1e-4:
                g4[k] = (prev + max_step) / cur
            prev = cur * g4[k]
        g4_s = np.repeat(g4, w4)
        if len(g4_s) < len(y): g4_s = np.concatenate([g4_s, np.full(len(y) - len(g4_s), g4[-1])])
        y = y * _smooth_env(g4_s, 6, sr)

    # 3. Voiced-anchored loudness normalization (consistent body loudness across all clips)
    y_vo2 = sosfiltfilt(_SOS_VO, y)
    rv2 = np.sqrt((y_vo2[:nw * win].reshape(nw, win) ** 2).mean(1) + 1e-12)
    rt2 = np.sqrt((y[:nw * win].reshape(nw, win) ** 2).mean(1) + 1e-12)
    vm2 = rv2 > rv2.max() * 0.25
    v_anch = float(np.percentile(rv2[vm2], 65)) if vm2.any() else float(np.percentile(rt2, 75))
    if vo_share < 0.20:
        t_anch = float(np.percentile(rt2[rt2 > rt2.max() * 0.25], 75)) if (rt2 > rt2.max() * 0.25).any() else float(rt2.max())
        y = y * min(4.0, 0.075 / (t_anch + 1e-9))
    else:
        y = y * min(10.0, 0.200 / (v_anch + 1e-9))

    # 4. Smooth cosine edge fades + 3.5ms lookahead soft-limiter at 0.68 (-3.3 dBFS -> 0% MP3 clipping) + 12ms clean zero pad
    f_in = min(len(y) // 4, int(0.008 * sr))
    f_out = min(len(y) // 4, int(0.010 * sr))
    if f_in > 1: y[:f_in] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(f_in) / f_in)
    if f_out > 1: y[-f_out:] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(f_out - 1, -1, -1) / f_out)
    pk_env = maximum_filter1d(np.abs(y), size=max(3, int(0.0035 * sr)))
    g_lim = _smooth_env(np.minimum(1.0, 0.68 / (pk_env + 1e-12)), 4, sr)
    y = y * g_lim
    lim_th, lim_hd = 0.66, 0.06
    av = np.abs(y)
    over = av > lim_th
    if over.any():
        y[over] = np.sign(y[over]) * (lim_th + lim_hd * np.tanh((av[over] - lim_th) / lim_hd))
    pad = np.zeros(int(0.012 * sr), dtype=np.float64)
    return np.concatenate([pad, y, pad])

def mp3(y, br=BR_LINE):
    # the formants sit ~1.6x higher than in normal speech, so keep LAME from low-passing them away at low bitrates
    wav = io.BytesIO(); sf.write(wav, y.astype(np.float32), SR, format='WAV', subtype='FLOAT')
    try:
        p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'wav', '-i', 'pipe:0', '-af', 'aresample=22050:resampler=soxr', '-ac', '1', '-c:a', 'libmp3lame',
                            '-b:a', br, '-cutoff', str(CUT.get(br, 10500)), '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'], input=wav.getvalue(), capture_output=True)
        if p.returncode == 0 and len(p.stdout) > 0:
            return p.stdout
    except Exception:
        pass
    import av
    out = io.BytesIO()
    container = av.open(out, mode='w', format='mp3')
    stream = container.add_stream('libmp3lame', rate=22050)
    stream.bit_rate = int(br.rstrip('k')) * 1000
    stream.layout = 'mono'
    resampler = av.AudioResampler(format='fltp', layout='mono', rate=22050)
    frame = av.AudioFrame.from_ndarray(y.astype(np.float32).reshape(1, -1), format='flt', layout='mono')
    frame.sample_rate = SR
    for r_frame in resampler.resample(frame):
        for packet in stream.encode(r_frame):
            container.mux(packet)
    for packet in stream.encode(None):
        container.mux(packet)
    container.close()
    return out.getvalue()

def key_of(*a): return hashlib.sha1(json.dumps([P, a], ensure_ascii=False).encode()).hexdigest()[:16]

def raw_xf(text, dur=None):
    """TTS + WORLD transform (before EQ), cached as .npy"""
    k = key_of('raw', text) if dur is None else key_of('raw', text, dur); f = os.path.join(CACHE, k + '.npy')
    if os.path.exists(f): return np.load(f)
    y = world_xf(synth(text), dur=dur); np.save(f, y.astype(np.float32)); return y

def clip(text, h, br, dur=None):
    k = key_of('mp3c_v78', text, br, dur, hashlib.sha1(h.tobytes()).hexdigest()[:8]); f = os.path.join(CACHE, k + '.mp3'); fj = f + '.json'
    if os.path.exists(f) and os.path.exists(fj): return open(f, 'rb').read(), json.load(open(fj))
    y = finish(raw_xf(text, dur).astype(np.float64), h)
    meta = {'d': round(len(y) / SR, 3)}
    b = mp3(y, br); open(f, 'wb').write(b); json.dump(meta, open(fj, 'w')); return b, meta

def syl_clip(text, h):
    """CV syllable unit for spelling unknown words: [mp3, dur, consonant length]; only the consonant + ~0.2 s of the vowel is ever used"""
    k = key_of('syl_v78', text, WDUR, hashlib.sha1(h.tobytes()).hexdigest()[:8], *([BR_WORD] if BR_WORD != '32k' else [])); f = os.path.join(CACHE, k + '.mp3'); fj = f + '.json'
    if os.path.exists(f) and os.path.exists(fj): m = json.load(open(fj)); return open(f, 'rb').read(), m['d'], m['c']
    y = finish(raw_xf(text, WDUR).astype(np.float64), h); c = cons_len(text, h, WDUR) if len(text) == 2 else 0.0
    n = min(len(y), int((c + 0.23) * SR)); y = y[:n].copy(); fade = int(0.03 * SR); y[-fade:] *= np.linspace(1, 0, fade)
    b = mp3(y, BR_WORD); m = {'d': round(n / SR, 3), 'c': c}; open(f, 'wb').write(b); json.dump(m, open(fj, 'w')); return b, m['d'], c

def cons_len(text, h, dur=None):
    """for CV syllable units: time (s) where the vowel reaches full strength (consonant part = [0, t])"""
    y = finish(raw_xf(text, dur).astype(np.float64), h); win = int(0.005 * SR); n = len(y) // win
    r = 20 * np.log10(np.sqrt((y[:n * win].reshape(n, win) ** 2).mean(1)) + 1e-9); mx = r.max()
    i = int(np.argmax(r >= mx - 7)); return round(max(0.02, i * 0.005 - 0.012), 3)

# ---------------------------------------------------------------- what to generate
EXTRA = '''абибян абибяша абибянчик обезьянка обезьяна обезьянки обезьянку мартышка мартышку макака банан банана бананы бананов бананчик бананчики
привет приветик пока покеда здравствуй здравствуйте салют хай ку люблю любишь любит любимый любимая обожаю нравишься нравится
хороший хорошая хорошо плохой плохо милый милая милаха милашка красивый красавчик умный умница умничка молодец глупый глупыш дурак дурачок
балбес вредина вредный смешной смешно весёлый грустный грустно злой добрый пушистый пушистик мягкий тёплый лапочка солнышко зайка зайчик котик
киса малыш малышка мама папа мамочка папочка бабушка дедушка брат братик сестра сестрёнка друг дружок подруга кушать покушать кушай ешь пей
спать спи поспи играть поиграй гулять погуляем танцуй танцевать пой петь прыгай беги стой сиди иди сюда туда домой дома школа садик
кот кошка котёнок собака собачка щенок мышка мышь хомяк попугай рыбка игрушка мишка мячик конфета конфетка печенька печенье шоколад торт
мороженое яблоко молоко молочко каша суп вода сок чай кофе пицца шаурма бургер пельмени арбуз пузико пузо животик нос носик ухо ушки уши
хвост хвостик лапа лапка лапки шерсть обнимашки обними обнимаю поцелуй целую чмок спокойной ночи доброе утро добрый день вечер как дела
отлично нормально круто класс классно супер ура ого вау ой ай ох эх ах ха хи ням скажи повтори слово ещё давай нельзя можно спасибо
пожалуйста извини прости да нет конечно ладно окей ок понятно что кто где когда почему зачем сколько какой какая это тут там здесь
лол кек капец блин фу фуу ура хаха хахаха хихи ахах ахаха ммм угу неа ага хм бе бэ мяу гав кря му хрю пук пукнул какашка
скучно скучаешь соскучился голодный голоден устал спатки баиньки сладких снов смотри посмотри слушай послушай знаешь умеешь можешь хочешь
расти вырос большой маленький толстый худой сильный быстрый медленно громко тихо высоко низко вверх вниз прыгать бегать летать
сегодня завтра вчера сейчас потом утром вечером ночью днём неделя год лет день рождения праздник подарок
'''
NAMES = '''маша саша даша аня катя настя миша дима ваня лиза соня полина артём максим егор никита илья алиса вика оля таня лена женя паша
серёжа андрей алексей наташа юля света ксюша кирилл матвей тимофей варя ева мила вера надя люба коля петя вова лёша костя рома денис
влад марк лев тимур арина злата ульяна милана диана кира эля валя гоша гриша федя стёпа ярик ника алина ангелина вероника кристина
'''
NUMS = '''ноль один одна два две три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать
шестнадцать семнадцать восемнадцать девятнадцать двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто сто двести
триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот тысяча тысячи тысяч миллион миллиона миллионов
'''
BAD = re.compile(r'(бля|хуй|хуе|хуё|пизд|ебa|еба|ёба|ебу|ебл|ёб|сука|суки|мудак|пидор|пидар|залуп|гандон|шлюх|дерьм|говн|жоп|сран|срат|трах)')
CONS = 'бвгджзйклмнпрстфхцчшщ'; VOW = 'аоуыэяёюие'
# common things people type into «Повторюшка» — whole phrases sound more natural than glued words
PHRASES = ['Привет!', 'Привет, Абибян!', 'Абибян!', 'Как дела?', 'Привет, как дела?', 'Я тебя люблю!', 'Абибян, я тебя люблю!', 'Ты хороший!', 'Ты милый!',
           'Ты лучший!', 'Ты шмешной!', 'Абибян хороший!', 'Шпокойной ночи!', 'Доброе утро!', 'Пока!', 'Пока-пока!', 'Как тебя зовут?', 'Меня зовут Абибян!',
           'Ты кто?', 'Что делаешь?', 'Ты голодный?', 'Хочешь банан?', 'Давай играть!', 'Молодец!', 'Умница!', 'Я дома!', 'Я пришёл!', 'Я пришла!',
           'Ты дурак!', 'Шам дурак!', 'Шкажи мама!', 'Мама!', 'Папа!', 'Я тоже тебя люблю!', 'Ты мой друг!', 'Обезьянка!', 'Банан!', 'Ура!', 'Да!', 'Нет!',
           'Шпашибо!', 'Я не шоглашен!', 'Шлава!']
FX = {'giggle': ['Хи-хи-хи!', 'Хи-хи!'], 'happy': ['Уии!', 'Ммм!'], 'sad': ['Ох...', 'Эх...'], 'yawn': ['А-а-ах...'], 'boop': ['Ой!']}

def get_lines():
    out = subprocess.run(['node', os.path.join(ROOT, 'tools', 'lines.js')], capture_output=True, text=True, cwd=ROOT, check=True).stdout
    return json.loads(out)

def get_words(lines, total=None, fallback_keys=None):
    """word bank: words of the game lines, pet/kid words, numerals, names, then the most frequent words (OpenSubtitles) up to N_WORDS"""
    total = total or N_WORDS; words = {}  # norm key -> tts text
    def add(w):
        w = w.strip().lower().replace('с', 'ш')
        if not w or not re.fullmatch(r'[а-яё]+(-[а-яё]+)*', w) or BAD.search(w): return
        k = norm(w)
        if k not in words: words[k] = w
    for l in lines:
        for w in re.findall(r'[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*', l): add(w)
    for w in (EXTRA + NUMS + NAMES).split(): add(w)
    freq_path = os.path.join(WORK, 'ru_50k.txt')
    if os.path.exists(freq_path):
        for row in open(freq_path, encoding='utf-8'):
            if len(words) >= total: break
            w = row.split()[0]
            if not re.fullmatch(r'[а-яё]+(-[а-яё]+)?', w) or BAD.search(w): continue
            if len(w) == 1 and w not in 'яиаоувксж': continue
            add(w)
    elif fallback_keys:
        for w in fallback_keys:
            add(w)
    return words

def syl_units():
    u = {}
    for v in VOW: u[v] = v
    for c in CONS:
        if c == 'й': continue
        for v in VOW: u[c + v] = c + v
    return u

def b64(b): return base64.b64encode(b).decode('ascii')

def main():
    lines = get_lines(); t0 = time.time()
    print('lines', len(lines), flush=True)
    raw_cache = {}
    def raw_xf_fast(text, dur=None):
        k = key_of('raw', text) if dur is None else key_of('raw', text, dur)
        f = os.path.join(CACHE, k + '.npy')
        if os.path.exists(f): return np.load(f)
        if k not in raw_cache:
            raw_cache[k] = synth(text)
        return None
    def ensure_raw_batch(items_dur):
        # 1. Synth sequentially on Silero (fast ~15ms/item), 2. WORLD transform in parallel across 8 workers
        todo = []
        for text, dur in items_dur:
            k = key_of('raw', text) if dur is None else key_of('raw', text, dur)
            f = os.path.join(CACHE, k + '.npy')
            if not os.path.exists(f) and k not in raw_cache:
                raw_cache[k] = (f, synth(text), dur)
                todo.append(k)
        if todo:
            def _wx(k):
                f, sx, dur = raw_cache[k]
                y = world_xf(sx, dur=dur)
                np.save(f, y.astype(np.float32))
                raw_cache[k] = None
            with ThreadPoolExecutor(max_workers=8) as ex:
                list(ex.map(_wx, todo))

    eqf = os.path.join(ROOT, 'tools', 'eq_fir.npy')
    if os.path.exists(eqf) and '--re-eq' not in sys.argv: h = np.load(eqf)
    else:
        ensure_raw_batch([(tts_text(l), None) for l in lines])
        corpus = np.concatenate([raw_xf(tts_text(l)) for l in lines]); h = design_eq(corpus.astype(np.float64)); np.save(eqf, h)
        print('eq designed', round(time.time() - t0, 1), flush=True)
    out = {'lines': {}, 'words': {}, 'syl': {}, 'fx': {}}
    existing_speech = os.path.join(ROOT, 'src', 'speech.js')
    prev_word_keys = []
    if os.path.exists(existing_speech) and '--fresh' not in sys.argv:
        try:
            prev_txt = open(existing_speech, 'r', encoding='utf-8').read()
            j_start = prev_txt.find('{')
            j_end = prev_txt.rfind('}') + 1
            prev = json.loads(prev_txt[j_start:j_end])
            out['words'] = prev.get('words', {})
            out['syl'] = prev.get('syl', {})
            print('loaded existing words:', len(out['words']), 'syl:', len(out['syl']), flush=True)
        except Exception as e:
            print('Could not load prev speech.js:', e, flush=True)
    if '--words-list' in sys.argv:
        wi = sys.argv.index('--words-list')
        if wi + 1 < len(sys.argv) and os.path.exists(sys.argv[wi + 1]):
            prev_word_keys = json.load(open(sys.argv[wi + 1], encoding='utf-8'))
            print('loaded words-list:', len(prev_word_keys), flush=True)
    all_lines = lines + [p for p in PHRASES if norm(p) not in {norm(x) for x in lines}]
    ensure_raw_batch([(tts_text(l), None) for l in all_lines] + [(l, None) for arr in FX.values() for l in arr])
    with ThreadPoolExecutor(max_workers=8) as ex:
        line_res = list(ex.map(lambda l: (norm(l), clip(tts_text(l), h, BR_LINE)), all_lines))
    for nk, (b, m) in line_res: out['lines'][nk] = [b64(b), m['d']]
    print('lines done', round(time.time() - t0, 1), flush=True)
    for k, arr in FX.items():
        out['fx'][k] = []
        for l in arr:
            b, m = clip(l, h, BR_LINE); out['fx'][k].append([b64(b), m['d']])
    if '--lines-only' not in sys.argv:
        su = syl_units()
        ensure_raw_batch([(t, WDUR) for t in su.values()])
        with ThreadPoolExecutor(max_workers=8) as ex:
            syl_res = list(ex.map(lambda kv: (kv[0], syl_clip(kv[1], h)), su.items()))
        for k, (b, d, c) in syl_res: out['syl'][k] = [b64(b), d, c]
        print('syl done', len(su), round(time.time() - t0, 1), flush=True)
        words = get_words(lines, fallback_keys=prev_word_keys or list(out['words'].keys()))
        ensure_raw_batch([(tts_text(w), WDUR) for w in words.values()])
        def _do_word(kv):
            k, w = kv
            try:
                b, m = clip(tts_text(w), h, BR_WORD, WDUR); return k, [b64(b), m['d']]
            except Exception as e:
                print('skip', w, e, flush=True); return k, None
        with ThreadPoolExecutor(max_workers=8) as ex:
            for i, (k, val) in enumerate(ex.map(_do_word, words.items())):
                if val is not None: out['words'][k] = val
                if i % 400 == 0: print('words', i, len(words), round(time.time() - t0, 1), flush=True)
    js = "'use strict';\n// ===== Monkey voice: every line + word/syllable bank, built by tools/tts.py (Silero TTS -> WORLD -> EQ matched to assets/voice_src) =====\nconst SPEECH = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    dst = os.path.join(ROOT, 'src', 'speech.js'); open(dst, 'w', encoding='utf-8').write(js)
    print('wrote', dst, len(js) // 1024, 'KB', 'lines', len(out['lines']), 'words', len(out['words']), 'syl', len(out['syl']), round(time.time() - t0, 1), 's', flush=True)

if __name__ == '__main__':
    main()
