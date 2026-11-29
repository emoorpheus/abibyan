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
from scipy.signal import firwin2, fftconvolve, butter, sosfiltfilt, lfilter
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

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
WDUR = 0.85  # words / syllables slightly unhurried for clear gluing
N_WORDS = 1700
# v=6: pitched (+0.9 st vs v73) & "bratty" nasal cartoon monkey voice (live F0 ~660 Hz with TTS_UP=1.07), crystal-clear vowel body, lookahead plosive/sibilant control, compact 32k/24k MP3
P = dict(f0t=616.0, rng=0.56, fs=1.65, fs_u=1.24, dur=0.95, spk='xenia', v=6)
BR_LINE, BR_WORD = '32k', '24k'
CUT = {'48k': 10500, '40k': 10500, '32k': 10200, '24k': 9400}  # crisp formant cutoff matched to mono voice bitrates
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

def world_xf(x, sr=SR, f0t=None, rng=None, fs=None, dur=None, fp=4.0):
    f0t = f0t or P['f0t']; rng = P['rng'] if rng is None else rng; fs = fs or P['fs']; fs_u = P.get('fs_u', fs); dur = dur or P['dur']
    x = np.concatenate([np.zeros(int(0.03 * sr)), x, np.zeros(int(0.03 * sr))])
    f0, t = pw.dio(x, sr, f0_floor=70, f0_ceil=700, frame_period=fp); f0 = pw.stonemask(x, f0, t, sr)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    v = f0 > 0
    med = 216.0  # true xenia median so target F0 (~616 Hz, live ~660 Hz) lands accurately
    ratio = np.where(v, f0 / med, 1.0)
    # Soft-compress >1.2x upward spikes so pitch stays expressive & pitched without thin >780Hz vowel breakup
    ratio = np.where(ratio > 1.0, 1.0 + (ratio - 1.0) / (1.0 + 0.30 * (ratio - 1.0)), ratio)
    f0n = np.where(v, f0t * (ratio ** rng), 0.0)
    vm = gaussian_filter1d(v.astype(np.float64), sigma=2.5)
    nb = sp.shape[1]; k = np.arange(nb, dtype=np.float64); fr_bins = np.linspace(0, sr / 2, nb)
    lo_ap = (fr_bins >= 900) & (fr_bins <= 4200); hi_ap = fr_bins > 4200
    lsp = np.log(sp + 1e-16); spn = np.empty_like(sp); apn = np.empty_like(ap)
    for i in range(sp.shape[0]):
        fi = fs_u + (fs - fs_u) * vm[i]
        src = k / fi
        spn[i] = np.exp(np.interp(src, k, lsp[i]))
        ap_row = np.interp(src, k, ap[i])
        ap_row[lo_ap] *= (0.72 + 0.28 * vm[i])
        ap_row[hi_ap] *= (0.75 + 0.15 * vm[i])
        apn[i] = np.clip(ap_row, 0.0, 0.995)
    if dur != 1.0:
        n = sp.shape[0]; m = max(2, int(round(n * dur))); pos = np.linspace(0, n - 1, m)
        i0 = np.floor(pos).astype(int); i1 = np.minimum(i0 + 1, n - 1); w = (pos - i0)[:, None]
        spn = np.exp(np.log(spn[i0]) * (1 - w) + np.log(spn[i1]) * w)
        apn = apn[i0] * (1 - w) + apn[i1] * w
        vv = (f0n[i0] > 0) & (f0n[i1] > 0)
        f0n = np.where(vv, f0n[i0] * (1 - w[:, 0]) + f0n[i1] * w[:, 0], np.where(w[:, 0] < 0.5, f0n[i0], f0n[i1]))
    return pw.synthesize(np.ascontiguousarray(f0n), np.ascontiguousarray(spn), np.ascontiguousarray(apn), sr, frame_period=fp)

def _smooth_env(sig, att_ms, rel_ms, la_ms=2.0, sr=SR):
    # Fast C-level asymmetric envelope: lookahead max window + smoothing decay filter
    ax = np.abs(sig)
    la = max(1, int(la_ms * 0.001 * sr))
    pk = maximum_filter1d(np.concatenate([ax[la:], np.zeros(la)]), size=max(3, la * 2 + 1), mode='nearest')
    rel_a = float(np.exp(-1.0 / (max(0.5, rel_ms) * 0.001 * sr)))
    # Leaky integrator on peak-held signal smooths attack (~att_ms) and decays with rel_ms
    e = lfilter([1.0 - rel_a], [1.0, -rel_a], pk)
    att_len = max(1, int(att_ms * 0.001 * sr))
    if att_len > 1:
        e = np.convolve(e, np.ones(att_len) / att_len, mode='same')
    return np.maximum(e, pk * 0.35)

def dyn_deess(y, ref_rms, sr=SR):
    if len(y) < 64: return y
    # Multi-band lookahead plosive (1100-4000 Hz) + sibilant (4000-10200 Hz) burst control:
    # tames п/т/к/б/д/ч and ш/щ/ч cracks before vowel normalization while keeping steady vowels bright & readable
    band_plos = sosfiltfilt(butter(4, [1100, 4000], btype='bandpass', fs=sr, output='sos'), y)
    band_sib = sosfiltfilt(butter(4, [4000, 10200], btype='bandpass', fs=sr, output='sos'), y)
    rest = y - band_plos - band_sib
    ep_mid = _smooth_env(band_plos, 0.3, 12.0, 2.5, sr)
    gp_mid = np.maximum(0.24, np.maximum(1.0, ep_mid / (ref_rms * 1.15 + 1e-9)) ** (-0.78))
    ep_sib = _smooth_env(band_sib, 0.3, 15.0, 2.5, sr)
    gp_sib = np.maximum(0.20, np.maximum(1.0, ep_sib / (ref_rms * 0.42 + 1e-9)) ** (-0.82))
    return rest + band_plos * gp_mid + band_sib * gp_sib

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

def design_eq(tts_corpus, ntaps=1023, clamp=12):
    # Matches reference tonal character + cheeky nasal cartoon monkey bite without scooping vowel core
    ref = load_refs()
    fr, Pr = ltas(ref, SR); ft, Pt = ltas(tts_corpus, SR)
    d = 10 * np.log10(smooth_oct(fr, Pr) + 1e-20) - 10 * np.log10(smooth_oct(ft, Pt) + 1e-20)
    band = (ft > 450) & (ft < 3800); d -= d[band].mean()
    f_pts = np.array([0, 200, 340, 520, 760, 1020, 1380, 1850, 2350, 3050, 3900, 5500, 7800, 10000, 24000], dtype=float)
    d_pts = np.array([-42, -24, -10, -2.2, -1.6, +2.0, +5.2, +4.8, +3.0, -0.2, -2.0, -4.0, -6.2, -13.5, -42], dtype=float)
    d_bias = np.interp(ft, f_pts, d_pts)
    d = 0.18 * np.clip(d, -8, 5) + 0.82 * d_bias
    d[ft >= 3200] = np.minimum(d[ft >= 3200], d_bias[ft >= 3200])
    d[ft < 240] = np.minimum(d[ft < 240], -24)
    g = np.where(ft > 0, 10 ** (d / 20), 0.0)
    return firwin2(ntaps, ft / (SR / 2), g)

def finish(y, h, sr=SR):
    if len(y) > 48:
        y = sosfiltfilt(butter(4, 220, btype='highpass', fs=sr, output='sos'), y)
    y = fftconvolve(y, h, mode='same')
    win = int(0.01 * sr); n = len(y) // win
    if n < 3: return y
    # Median-referenced gate & trim so plosive peaks never chop soft consonant onsets
    r = np.sqrt((y[:n * win].reshape(n, win) ** 2).mean(1) + 1e-12)
    on_med = float(np.median(r[r > r.max() * 0.05])) if np.any(r > r.max() * 0.05) else float(r.max())
    on = r > on_med * 10 ** (-30 / 20)
    idx = np.where(on)[0]
    a = max(0, idx[0] - 3) * win if len(idx) else 0; b = min(len(y), (idx[-1] + 4) * win) if len(idx) else len(y)
    g = np.clip((20 * np.log10(r / (on_med + 1e-12)) + 36) / 8, 0, 1); g = np.repeat(g, win); g = np.concatenate([g, np.full(len(y) - len(g), g[-1])])
    g = np.convolve(g, np.ones(win) / win, mode='same'); y = y * g
    y = y[a:b]
    if len(y) < 3000:
        y = np.concatenate([y, np.zeros(3000 - len(y))])
    n2 = len(y) // win
    r2 = np.sqrt((y[:n2 * win].reshape(n2, win) ** 2).mean(1) + 1e-12)
    on2 = r2 > r2.max() * 10 ** (-24 / 20)
    act_rms = float(np.median(r2[on2])) if on2.any() else float(np.sqrt((y ** 2).mean()))
    # Cheeky nasal cartoon edge strictly on steady low-crest voiced vowels (zero transient/plosive splatter!)
    if len(y) > 64:
        mid_v = sosfiltfilt(butter(2, [850, 2200], btype='bandpass', fs=sr, output='sos'), y)
        e_fast = _smooth_env(y, 1.0, 12.0, 2.0, sr)
        steady = np.clip(1.9 - e_fast / (act_rms * 1.45 + 1e-9), 0.0, 1.0)
        drive = np.clip(mid_v / (act_rms * 0.85 + 1e-9), -1.8, 1.8)
        edge = (np.tanh(drive * 1.35 + 0.10 * (drive ** 2)) - 0.80 * drive) * (act_rms * 0.85)
        y = y + 0.17 * steady * edge
    y = dyn_deess(y, act_rms, sr)
    if len(y) > 48:
        y = sosfiltfilt(butter(4, 9400, btype='lowpass', fs=sr, output='sos'), y)
    # Gentle syllable leveler
    ef = _smooth_env(y, 6.0, 40.0, 1.5, sr)
    n3 = len(y) // win
    r3 = np.sqrt((y[:n3 * win].reshape(n3, win) ** 2).mean(1) + 1e-12)
    on3 = r3 > r3.max() * 10 ** (-24 / 20)
    act_med = float(np.median(r3[on3])) if on3.any() else float(np.sqrt((y ** 2).mean()))
    thr_c = act_med * 1.55
    y = y * np.where(ef > thr_c, (ef / (thr_c + 1e-9)) ** (-0.42), 1.0)
    # Normalize strictly by active voiced median RMS (-15.1 dBFS ~ 0.175) so short & long lines match evenly!
    r4 = np.sqrt((y[:n3 * win].reshape(n3, win) ** 2).mean(1) + 1e-12)
    on4 = r4 > r4.max() * 10 ** (-18 / 20)
    v_med = float(np.median(r4[on4])) if on4.any() else float(np.sqrt((y ** 2).mean()))
    y = y * (0.175 / (v_med + 1e-9))
    ep = _smooth_env(y, 0.2, 12.0, 2.2, sr)
    y = y * np.minimum(1.0, 0.72 / (ep + 1e-9))
    y = np.tanh(y / 0.84) * 0.84
    fi = min(len(y) // 4, int(0.006 * sr)); fo = min(len(y) // 4, int(0.008 * sr))
    if fi: y[:fi] *= np.linspace(0, 1, fi)
    if fo: y[-fo:] *= np.linspace(1, 0, fo)
    return y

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
    k = key_of('mp3c', text, br, dur, hashlib.sha1(h.tobytes()).hexdigest()[:8]); f = os.path.join(CACHE, k + '.mp3'); fj = f + '.json'
    if os.path.exists(f) and os.path.exists(fj): return open(f, 'rb').read(), json.load(open(fj))
    y = finish(raw_xf(text, dur).astype(np.float64), h)
    meta = {'d': round(len(y) / SR, 3)}
    b = mp3(y, br); open(f, 'wb').write(b); json.dump(meta, open(fj, 'w')); return b, meta

def syl_clip(text, h):
    """CV syllable unit for spelling unknown words: [mp3, dur, consonant length]; only the consonant + ~0.2 s of the vowel is ever used"""
    k = key_of('syl', text, WDUR, hashlib.sha1(h.tobytes()).hexdigest()[:8], *([BR_WORD] if BR_WORD != '32k' else [])); f = os.path.join(CACHE, k + '.mp3'); fj = f + '.json'
    if os.path.exists(f) and os.path.exists(fj): m = json.load(open(fj)); return open(f, 'rb').read(), m['d'], m['c']
    y = finish(raw_xf(text, WDUR).astype(np.float64), h); c = _cons_len_wav(y) if len(text) == 2 else 0.0
    n = min(len(y), int((c + 0.23) * SR)); y = y[:n].copy(); fade = int(0.03 * SR); y[-fade:] *= np.linspace(1, 0, fade)
    b = mp3(y, BR_WORD); m = {'d': round(n / SR, 3), 'c': c}; open(f, 'wb').write(b); json.dump(m, open(fj, 'w')); return b, m['d'], c

def _cons_len_wav(y):
    win = int(0.005 * SR); n = max(1, len(y) // win)
    r = 20 * np.log10(np.sqrt((y[:n * win].reshape(n, win) ** 2).mean(1)) + 1e-9); mx = r.max()
    i = int(np.argmax(r >= mx - 7)); return round(max(0.02, i * 0.005 - 0.012), 3)

def cons_len(text, h, dur=None):
    """for CV syllable units: time (s) where the vowel reaches full strength (consonant part = [0, t])"""
    return _cons_len_wav(finish(raw_xf(text, dur).astype(np.float64), h))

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
           'Ты лучший!', 'Ты смешной!', 'Абибян хороший!', 'Спокойной ночи!', 'Доброе утро!', 'Пока!', 'Пока-пока!', 'Как тебя зовут?', 'Меня зовут Абибян!',
           'Ты кто?', 'Что делаешь?', 'Ты голодный?', 'Хочешь банан?', 'Давай играть!', 'Молодец!', 'Умница!', 'Я дома!', 'Я пришёл!', 'Я пришла!',
           'Ты дурак!', 'Сам дурак!', 'Скажи мама!', 'Мама!', 'Папа!', 'Я тоже тебя люблю!', 'Ты мой друг!', 'Обезьянка!', 'Банан!', 'Ура!', 'Да!', 'Нет!',
           'Шпашибо!', 'Я не шоглашен!', 'Шлава!']
FX = {'giggle': ['Хи-хи-хи!', 'Хи-хи!'], 'happy': ['Уии!', 'Ммм!'], 'sad': ['Ох...', 'Эх...'], 'yawn': ['А-а-ах...'], 'boop': ['Ой!']}

def get_lines():
    out = subprocess.run(['node', os.path.join(ROOT, 'tools', 'lines.js')], capture_output=True, text=True, cwd=ROOT).stdout
    return json.loads(out)

def get_words(lines, total=None, seed_words=None):
    """word bank: words of the game lines, pet/kid words, numerals, names, then ru_50k.txt or preserved word keys up to N_WORDS"""
    total = total or N_WORDS; words = {}  # norm key -> tts text
    def add(w):
        w = w.strip().lower()
        if not w or not re.fullmatch(r'[а-яё]+(-[а-яё]+)*', w) or BAD.search(w): return
        k = norm(w)
        if k not in words: words[k] = w
    for l in lines:
        for w in re.findall(r'[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*', l): add(w)
    for w in (EXTRA + NUMS + NAMES).split(): add(w)
    ru50k = os.path.join(WORK, 'ru_50k.txt')
    if os.path.exists(ru50k):
        for row in open(ru50k, encoding='utf-8'):
            if len(words) >= total: break
            w = row.split()[0]
            if not re.fullmatch(r'[а-яё]+(-[а-яё]+)?', w) or BAD.search(w): continue
            if len(w) == 1 and w not in 'яиаоувксж': continue
            add(w)
    elif seed_words:
        for kw in seed_words:
            if kw not in words: words[kw] = kw
    return words

def syl_units():
    u = {}
    for v in VOW: u[v] = v
    for c in CONS:
        if c == 'й': continue
        for v in VOW: u[c + v] = c + v
    return u

def b64(b): return base64.b64encode(b).decode('ascii')

def _warm_raw(tasks):
    """Worker entrypoint to populate .npy cache in parallel."""
    import torch
    torch.set_num_threads(1)
    for text, dur in tasks:
        raw_xf(text, dur)
    return len(tasks)

def main():
    lines = get_lines(); t0 = time.time()
    print('lines', len(lines), flush=True)
    all_phrases = lines + [p for p in PHRASES if norm(p) not in {norm(x) for x in lines}]
    out = {'lines': {}, 'words': {}, 'syl': {}, 'fx': {}}
    existing_speech = os.path.join(ROOT, 'src', 'speech.js')
    seed_words = None
    if os.path.exists(existing_speech):
        try:
            prev_txt = open(existing_speech, 'r', encoding='utf-8').read()
            j_start = prev_txt.find('{')
            j_end = prev_txt.rfind('}') + 1
            prev = json.loads(prev_txt[j_start:j_end])
            out['words'] = prev.get('words', {})
            out['syl'] = prev.get('syl', {})
            seed_words = list(out['words'].keys())
            print('loaded existing words:', len(out['words']), 'syl:', len(out['syl']), flush=True)
        except Exception as e:
            print('Could not load prev speech.js:', e, flush=True)

    # Parallel pre-warm of uncached .npy raw WORLD syntheses when requested
    if '--workers' in sys.argv:
        nw = int(sys.argv[sys.argv.index('--workers') + 1])
    else:
        nw = 4
    su = syl_units()
    words = get_words(lines, seed_words=seed_words) if '--lines-only' not in sys.argv else {}
    todo = []
    seen_k = set()
    def queue_raw(t, d=None):
        k = key_of('raw', t) if d is None else key_of('raw', t, d)
        if k not in seen_k and not os.path.exists(os.path.join(CACHE, k + '.npy')):
            seen_k.add(k); todo.append((t, d))
    for l in all_phrases: queue_raw(tts_text(l), None)
    for arr in FX.values():
        for l in arr: queue_raw(l, None)
    if '--lines-only' not in sys.argv:
        for t in su.values(): queue_raw(t, WDUR)
        for w in words.values(): queue_raw(tts_text(w), WDUR)
    if todo and nw > 1:
        import multiprocessing as mp
        ctx = mp.get_context('spawn')
        chunks = [todo[i::nw] for i in range(nw) if todo[i::nw]]
        print(f'pre-warming {len(todo)} uncached voices on {len(chunks)} workers...', flush=True)
        with ctx.Pool(len(chunks)) as pool:
            pool.map(_warm_raw, chunks)
        print('pre-warm done', round(time.time() - t0, 1), 's', flush=True)

    eqf = os.path.join(ROOT, 'tools', 'eq_fir.npy')
    if os.path.exists(eqf) and '--re-eq' not in sys.argv: h = np.load(eqf)
    else:
        corpus = np.concatenate([raw_xf(tts_text(l)) for l in lines]); h = design_eq(corpus.astype(np.float64)); np.save(eqf, h)
        print('eq designed', round(time.time() - t0, 1), flush=True)
    for i, l in enumerate(all_phrases):
        b, m = clip(tts_text(l), h, BR_LINE); out['lines'][norm(l)] = [b64(b), m['d']]
    print('lines done', round(time.time() - t0, 1), flush=True)
    for k, arr in FX.items():
        out['fx'][k] = []
        for l in arr:
            b, m = clip(l, h, BR_LINE); out['fx'][k].append([b64(b), m['d']])
    if '--lines-only' not in sys.argv:
        for i, (k, t) in enumerate(su.items()):
            b, d, c = syl_clip(t, h); out['syl'][k] = [b64(b), d, c]
        print('syl done', len(su), round(time.time() - t0, 1), flush=True)
        for i, (k, w) in enumerate(words.items()):
            try:
                b, m = clip(tts_text(w), h, BR_WORD, WDUR); out['words'][k] = [b64(b), m['d']]
            except Exception as e: print('skip', w, e, flush=True)
            if i % 400 == 0: print('words', i, len(words), round(time.time() - t0, 1), flush=True)
    js = "'use strict';\n// ===== Monkey voice: every line + word/syllable bank, built by tools/tts.py (Silero TTS -> voiced WORLD -> DeEsser -> EQ matched to assets/voice_src) =====\nconst SPEECH = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    dst = os.path.join(ROOT, 'src', 'speech.js'); open(dst, 'w', encoding='utf-8').write(js)
    print('wrote', dst, len(js) // 1024, 'KB', 'lines', len(out['lines']), 'words', len(out['words']), 'syl', len(out['syl']), round(time.time() - t0, 1), 's', flush=True)

if __name__ == '__main__':
    main()
