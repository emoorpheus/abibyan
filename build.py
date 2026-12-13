import re, base64, pathlib, json, hashlib, shutil, zipfile, subprocess, struct
APP_VER = 95
root = pathlib.Path(__file__).resolve().parent; src = root / 'src'; dist = root / 'dist'  # Round 26: the folder build.py is in (a copy of the repo builds into its own dist/)
_KEEP_MARKERS = ('/*PRIO_LINES*/', '/*PRIO_FX*/', '/*DASHA_SEAL*/', '/*TICKET_IMG*/', '/*CHAR_SPRITES*/')
_REGEX_PREV = frozenset(('', '(', '[', '{', ',', ';', ':', '=', '!', '&', '|', '?', '+', '-', '*', '%', '^', '~', '<', '>',
                         'return', 'case', 'typeof', 'void', 'delete', 'throw', 'in', 'of', 'new', 'else', 'do'))
def strip_js(code):
    out = []; i = 0; n = len(code); prev_tok = ''; tpl_depth = []
    while i < n:
        c = code[i]
        if c in ('"', "'"):
            q = c; start = i; i += 1
            while i < n:
                if code[i] == '\\': i += 2; continue
                if code[i] == q: i += 1; break
                i += 1
            out.append(code[start:i]); prev_tok = 'STR'; continue
        if c == '`':
            start = i; i += 1
            while i < n:
                if code[i] == '\\': i += 2; continue
                if code[i] == '`': i += 1; break
                if code[i] == '$' and i + 1 < n and code[i + 1] == '{':
                    out.append(code[start:i + 2]); i += 2; tpl_depth.append(0); prev_tok = '{'; start = -1; break
                i += 1
            if start != -1: out.append(code[start:i]); prev_tok = 'STR'
            continue
        if tpl_depth:
            if c == '{': tpl_depth[-1] += 1; out.append(c); prev_tok = '{'; i += 1; continue
            if c == '}':
                if tpl_depth[-1] > 0:
                    tpl_depth[-1] -= 1; out.append(c); prev_tok = '}'; i += 1; continue
                tpl_depth.pop(); start = i; i += 1
                while i < n:
                    if code[i] == '\\': i += 2; continue
                    if code[i] == '`': i += 1; break
                    if code[i] == '$' and i + 1 < n and code[i + 1] == '{':
                        out.append(code[start:i + 2]); i += 2; tpl_depth.append(0); prev_tok = '{'; start = -1; break
                    i += 1
                if start != -1: out.append(code[start:i]); prev_tok = 'STR'
                continue
        if c == '/' and i + 1 < n:
            nx = code[i + 1]
            if nx == '/':
                i += 2
                while i < n and code[i] != '\n': i += 1
                continue
            if nx == '*':
                kept = next((m for m in _KEEP_MARKERS if code.startswith(m, i)), None)
                if kept: out.append(kept); i += len(kept); continue
                i += 2
                while i + 1 < n and not (code[i] == '*' and code[i + 1] == '/'): i += 1
                i += 2; out.append(' '); continue
            if prev_tok in _REGEX_PREV:
                start = i; i += 1; in_cls = False
                while i < n:
                    if code[i] == '\\': i += 2; continue
                    if code[i] == '[': in_cls = True
                    elif code[i] == ']': in_cls = False
                    elif code[i] == '/' and not in_cls: i += 1; break
                    elif code[i] == '\n': break
                    i += 1
                while i < n and code[i].isalpha(): i += 1
                out.append(code[start:i]); prev_tok = 'REG'; continue
        if c.isalpha() or c in ('_', '$'):
            start = i; i += 1
            while i < n and (code[i].isalnum() or code[i] in ('_', '$')): i += 1
            w = code[start:i]; out.append(w); prev_tok = w; continue
        if c.isdigit():
            start = i; i += 1
            while i < n and (code[i].isalnum() or code[i] in ('.', '_')): i += 1
            out.append(code[start:i]); prev_tok = 'NUM'; continue
        if c in (' ', '\t', '\r'):
            if out and out[-1] not in ('\n', ' ', '\t'): out.append(' ')
            i += 1; continue
        if c == '\n':
            while out and out[-1] == ' ': out.pop()
            if out and out[-1] != '\n': out.append('\n')
            i += 1; continue
        out.append(c); prev_tok = c; i += 1
    return ''.join(out).strip()

def strip_css(code):
    code = re.sub(r'/\*[\s\S]*?\*/', '', code)
    lines = [re.sub(r'[ \t]+', ' ', ln).strip() for ln in code.splitlines()]
    return '\n'.join(ln for ln in lines if ln)
def voice_bank():
    sp = (src / 'speech.js').read_text(); rec = (src / 'voice_rec.js').read_text()
    S = json.loads(sp[sp.index('const SPEECH = ') + 15:].strip().rstrip(';')); S['rec'] = json.loads(rec[rec.index('SPEECH.rec = ') + 13:].strip().rstrip(';'))
    return S

BANK = voice_bank()
PRIORITY_KEYS = [
    'с днем рождения дашулик', 'сегодня твой праздник я позвал друзей',
    'кто там', 'открой меня', 'сегодня же праздник', 'ой сегодня же праздник',
    'пойдем в зал там сюрприз', 'все пришли поздравить дашулика', 'ура все пришли поздравить дашулика',
    'загадай желание и задуй свечки', 'подуй сильнее', 'еще чуть-чуть',
    'желание обязательно сбудется', 'ура желание обязательно сбудется',
    'оставшиеся кусочки я положил в холодильник', 'тортики я положил в холодильник',
    'праздничное фото все в кадр', 'праздничное фото', 'все в кадр',
    'а еще я спрятал сердечки с секретами найдешь', 'а еще я спрятал сердечки с секретами', 'найдешь',
    'а еще я спрятал сердечко с секретом найдешь',
    'сердечко', 'ой сердечко', 'нашла', 'ты нашла все сердечки', 'ура ты нашла все сердечки',
    'я спрятал следующее сердечко ищи', 'я спрятал следующее сердечко', 'ищи',
    'а следующее сердечко я спрятал в другом месте ищи',
    'горячо сердечко в этой комнате', 'холодно-холодно сердечко не здесь',
    'вот это праздник', 'это лучший праздник', 'дашулик это лучший праздник', 'дашулик',
    'привет', 'я абибян', 'теперь я живу у тебя', 'меня зовут абибян',
    'привет дашулик я абибян теперь я живу у тебя', 'привет дашулик с днем рождения',
    'ура я абибян', 'фух теперь тепло',
    'привет я так скучал', 'о ты вернулся', 'ура гости',
    'привет абибян', 'привет как дела',
    'буп', 'мой нос', 'пип', 'голова кружится', 'не мешай я сплю', 'хррр что',
    'шпашибо', 'шпашибо друзья мне так нравитшя', 'ш днем рождения дашулик',
    'фу-у-х', 'уединение', 'не подглядывай', 'кайф', 'жур-жур', 'буль', 'тут занято', 'крышка деревянная',
    'м-м-м кайф', 'как приятно', 'шпашибо пушя', 'вот это машшаж',
    'это мой любимый персонаж гумба', 'интереееесный вариаант',
    'ой мышка в холодильнике', 'она же игрушечная хи-хи', 'пуся это твоя мышка',
    'клюк-клюк', 'клюк-клюк я птичка', 'крыльев нет но я лечу', 'я не обезьянка я цыпа',
    'клюк-клюк гнездо где', 'чирик то есть клюк-клюк', 'лечу без крыльев смотри',
    'вот это мини-пк', 'все летает на линуксе', 'тихий и быстрый',
    'ого новый пылесос', 'сяоми миджа про красота', 'вот это уборка',
    # Common first-minute interactions across all rooms so they speak at 0ms while voice1.txt streams:
    'доброе утро', 'выспался', 'я полон сил',
    'мур то есть ух-ух', 'приятно', 'еще погладь', 'хи-хи-хи', 'щекотно', 'ха-ха перестань',
    'ой-ой-ой', 'я голодный', 'пузико урчит', 'покорми меня пожалуйста',
    'я так устал', 'пора спатеньки', 'фу я весь грязный', 'помоешь меня',
    'фу одежда испачкалась', 'надо бы постирать вещи', 'пятна на мне пора в стирку',
    'мне скууучно', 'поиграй со мной', 'ням-ням', 'вкуснятина', 'еще', 'объедение',
    'ой я лопну', 'почеши мне пузико', 'пойдем поиграем', 'банан бы сейчас',
    'я пушистый и это прекрасно', 'мне нравится наш дом', 'мы с тобой лучшие друзья',
    'постираем', 'стирка', 'стиралки нет постираю в раковине', 'полощу вещички вручную',
    'мылимся', 'сколько пены', 'пенная вечеринка', 'ля-ля-ля', 'тепленькая', 'буль-буль',
    'чистенький', 'свежесть', 'блестю', 'сначала намыль меня',
    'красавчик', 'ну я и пушистик', 'солидный мужчина', 'какой я милашка', 'какой стройный',
    'уточки-путешественницы', 'папа впереди мама сзади', 'кря-кря куда идете', 'утята не отставайте',
    'вот это бас', 'как в кино', 'ура приставка', 'во что поиграем', 'бегу к приставке', 'поиграю на телевизоре',
    'у меня нет телефона', 'купи мне телефон пожалуйста', 'где мой телефон вот он', 'сыграем во что-нибудь', 'телефончик мой',
    'тут нет компьютера', 'хочу компьютер', 'бегу к компьютеру', 'пойду к компьютеру',
    'спасибо', 'ура ты лучший', 'обожаю тебя', 'хочу кое-что', 'давай поиграем в игру',
    'погладь меня по голове', 'хочу в душ с мыльной пеной', 'пощекочи мне пузико'
]
def _lisp_key(s): return s.replace('ё', 'е').replace('Ё', 'Е').replace('с', 'ш').replace('С', 'Ш')
PRIORITY_KEYS = list(dict.fromkeys(PRIORITY_KEYS + [_lisp_key(k) for k in PRIORITY_KEYS]))
prio_lines = {k: BANK['lines'][k] for k in PRIORITY_KEYS if k in BANK['lines']}
prio_fx = BANK.get('fx', {})

order = ['pixel', 'monkey', 'items', 'rooms', 'zal', 'hall', 'kitchen', 'bath', 'balcony', 'data', 'voicebank', 'audio', 'state', 'ui', 'friends_art', 'friends', 'gags', 'album', 'tour', 'ducks', 'seasons', 'dasha', 'home', 'games', 'tut', 'routine', 'fill', 'main']
# Round 25 (restored 2026-11-08 from the live build 43ac3ef): fill.js + <canvas id="ext"> — FILL, the room's surroundings over the rest of the phone's screen
js = strip_js('\n'.join((src / f'{n}.js').read_text() for n in order))
assert '/*PRIO_LINES*/{}' in js
assert '/*PRIO_FX*/{}' in js
js = js.replace('/*PRIO_LINES*/{}', json.dumps(prio_lines, ensure_ascii=False), 1)
js = js.replace('/*PRIO_FX*/{}', json.dumps(prio_fx, ensure_ascii=False), 1)
print('priority voice: %d lines, %d fx embedded (zero-latency)' % (len(prio_lines), len(prio_fx)))
# Round 95: Cohesive pixel-art sprite sheets (harmonized pixel density, 6 animated frames per friend + 4 base frames for Abibyan)
_spr_dir = root / 'assets' / 'sprites'
_spr_frames = {'monty': 6, 'pusya': 6, 'abibyan': 4, 'mosq': 6, 'zhuk': 6}
_cspr = {}
if _spr_dir.is_dir():
    for f in sorted(_spr_dir.glob('*.png')):
        raw = f.read_bytes()
        w, h = struct.unpack('>II', raw[16:24])
        _cspr[f.stem] = {'src': 'data:image/png;base64,' + base64.b64encode(raw).decode(), 'w': w, 'h': h, 'n': _spr_frames.get(f.stem, 1)}
    _ameta = _spr_dir / 'abibyan_meta.json'
    if _ameta.is_file():
        _cspr['_abiMeta'] = json.loads(_ameta.read_text())
assert '/*CHAR_SPRITES*/{}' in js
js = js.replace('/*CHAR_SPRITES*/{}', json.dumps(_cspr, ensure_ascii=False), 1)
print('character sprites (HD): %d PNG sheets embedded (%.1f KB raw)' % (sum(1 for k in _cspr if not k.startswith('_')), sum((_spr_dir / (k + '.png')).stat().st_size for k in _cspr if not k.startswith('_')) / 1024))
# Round 22: pictures for «24 секрета» — assets/secrets/<n>.jpg|png|webp go into the game as data: URLs (keep each under ~200 KB)
_sec = root / 'assets' / 'secrets'; _img = {}
if _sec.is_dir():
    for f in sorted(_sec.iterdir()):
        m = re.match(r'^(\d+)\.(jpe?g|png|webp)$', f.name, re.I)
        if m: _img[int(m.group(1))] = 'data:image/%s;base64,' % ('jpeg' if m.group(2).lower() in ('jpg', 'jpeg') else m.group(2).lower()) + base64.b64encode(f.read_bytes()).decode()
# ... and their texts from docs/24-secrets.md (tools/secrets_md.py)
import sys; sys.path.insert(0, str(root / 'tools')); import secrets_md, secret_box
_txt = secrets_md.parse(root / 'docs' / '24-secrets.md')
# Round 26: texts + pictures go in only as a cipher that her phrase opens (tools/secret_box.py; the phrase file is outside the repo).
# No notes → null (no question in the game); notes but no phrase → stop here, before anything is written.
_seal = None
if _txt or _img:
    _ph = secret_box.read_phrase()
    if not _ph: sys.exit('build.py: есть записки, но нет фразы — впиши «вопрос: …» и «ответ: …» в %s (файл вне репозитория, chmod 600)' % secret_box.phrase_path())
    _seal = dict(secret_box.seal({'t': _txt, 'i': _img}, _ph), n=sorted(k for k in _txt if k != 'final'), fin='final' in _txt)
assert js.count('/*DASHA_SEAL*/null') == 1; js = js.replace('/*DASHA_SEAL*/null', json.dumps(_seal, ensure_ascii=False).replace('</', '<\\/'), 1)
subprocess.run(['node', '--check', '-'], input=js.encode('utf-8'), check=True)
print('secrets: %d texts%s, %d pictures%s' % (len([k for k in _txt if k != 'final']), ' + the final note' if 'final' in _txt else '', len(_img), ' — locked with her phrase (question: «%s»)' % _seal['q'] if _seal else ''))
# Round 19: the voice bank (src/speech.js + src/voice_rec.js) as plain text after the first frame — group 1: lines, reactions, his
# recordings; group 2: words, syllables. '@section' then 'key\tbase64\tnumber…' (a reaction: one line per variant). Blocks ≤ 256 KB.
def voice_chunks(S, secs, cap=262144, skip=None):
    out = []; cur = []; n = 0; skip = skip or {}
    for sec in secs:
        ex = skip.get(sec)
        items = [(k, v) for k, v in S[sec].items() if not (ex and k in ex)]
        if not items: continue
        hdr = '@' + sec; cur.append(hdr); n += len(hdr) + 1
        for k, v in items:
            assert '\t' not in k and '\n' not in k
            for e in (v if sec == 'fx' else [v]):
                ln = '\t'.join([k, e[0]] + [json.dumps(x) for x in e[1:]])
                if n + len(ln) > cap and len(cur) > 1: out.append('\n'.join(cur)); cur = [hdr]; n = len(hdr) + 1
                cur.append(ln); n += len(ln) + 1
    if len(cur) > 1: out.append('\n'.join(cur))
    return out
# Round 76 & 91: exclude prio_lines and prio_fx from V1; drop legacy voice2.txt (words/syl bank removed for clean G1 bundle)
V1 = voice_chunks(BANK, ['lines', 'fx', 'rec'], skip={'lines': prio_lines, 'fx': prio_fx})
vblocks = ''.join('<script type="text/plain" class="vb" data-g="1">%s</script>' % c for c in V1) + '<script>AUDIO.voiceInline(1);AUDIO.voiceInline(2)</script>\n'
assert '</script' not in ''.join(V1)
css = strip_css((src / 'style.css').read_text())
css = re.sub(r'(?<![\w.#-])(-?\d+(?:\.\d+)?)u(?![a-zA-Z])', lambda m: f'calc(var(--u)*{m.group(1)})', css)
css += '\na.btn{text-decoration:none}\n'
def ff(file, w):
    b = base64.b64encode((root / 'assets' / file).read_bytes()).decode()
    return f"@font-face{{font-family:'Pixelify Sans';font-style:normal;font-weight:{w};font-display:block;src:url(data:font/woff2;base64,{b}) format('woff2')}}"
# fixed static subsets built by tools/fixfont.py (Cyrillic glyph fixes)
fonts = ff('pix400.woff2', 400) + ff('pix700.woff2', 700)
html = f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1d1622"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Абибян">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<title>Мой Абибян — плюшевый тамагочи</title>
<style>{fonts}
{css}</style></head>
<body><div id="app"><canvas id="ext" width="1" height="1"></canvas><div id="stage"><canvas id="cv" width="180" height="320"></canvas><canvas id="hd" width="540" height="960"></canvas><div id="ui"></div></div></div>
<div id="boot-fallback" style="display:none;position:fixed;inset:0;z-index:99999;background:#1d1622;color:#fff4e2;font-family:-apple-system,BlinkMacSystemFont,sans-serif;align-items:center;justify-content:center;padding:24px;text-align:center">
  <div style="max-width:340px;background:#2d1f35;border:2px solid #e8cba5;border-radius:12px;padding:18px 16px">
    <div style="font-size:18px;font-weight:700;margin-bottom:8px">Не удалось запустить игру</div>
    <div id="boot-err-msg" style="font-size:13px;opacity:.85;margin-bottom:14px;word-break:break-word">Ошибка загрузки ресурсов или кэша.</div>
    <button onclick="window.__pwaClearCache&&window.__pwaClearCache()" style="width:100%;padding:11px 12px;margin-bottom:8px;background:#ffd04a;color:#3b2433;border:2px solid #3b2433;border-radius:8px;font-weight:700;font-size:14px;cursor:pointer">Сбросить кэш (сейв сохранится)</button>
    <button onclick="location.href=location.pathname+'?_t='+Date.now()" style="width:100%;padding:10px 12px;background:#fff4e2;color:#3b2433;border:2px solid #3b2433;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer">Перезагрузить</button>
  </div>
</div>
<script>
(function(){{
  var shown = false;
  /*SW_START*/window.__pwaClearCache = function () {{
    var go = function () {{ location.href = location.pathname + '?_t=' + Date.now(); }};
    try {{
      var p1 = ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations)
        ? navigator.serviceWorker.getRegistrations().then(function (rs) {{ return Promise.all(rs.map(function (r) {{ return r.unregister().catch(function () {{}}); }})); }})
        : Promise.resolve();
      var p2 = (typeof caches !== 'undefined' && caches.keys)
        ? caches.keys().then(function (ks) {{ return Promise.all(ks.map(function (k) {{ return caches.delete(k).catch(function () {{}}); }})); }})
        : Promise.resolve();
      Promise.race([Promise.all([p1, p2]), new Promise(function (r) {{ setTimeout(r, 2000); }})]).then(go, go);
    }} catch (e) {{ go(); }}
  }};/*SW_END*/
  window.__showBootError = function (err) {{
    if (shown) return;
    shown = true;
    var el = document.getElementById('boot-fallback');
    var msg = document.getElementById('boot-err-msg');
    if (msg && err) msg.textContent = String((err && (err.message || err)) || 'Ошибка запуска').slice(0, 180);
    if (el) el.style.display = 'flex';
  }};
  window.addEventListener('error', function (ev) {{
    if (!window.__appFirstFrame) window.__showBootError(ev && (ev.message || (ev.error && ev.error.message)));
  }});
  window.addEventListener('unhandledrejection', function (ev) {{
    if (!window.__appFirstFrame && ev && ev.reason) window.__showBootError(ev.reason && (ev.reason.message || ev.reason));
  }});
  setTimeout(function () {{
    if (!window.__appFirstFrame && document.visibilityState !== 'hidden') window.__showBootError('Таймаут запуска (возможно, устаревший кэш).');
  }}, 8000);
}})();
</script>
<script>
{js}
</script>
<script>
// when hosted on a website: installable app (manifest + offline cache); skipped for a local file
function pwa() {{
  if (location.search.indexOf('_t=') !== -1 && window.history && history.replaceState) {{
    try {{ history.replaceState(null, '', location.pathname + location.hash); }} catch (e) {{}}
  }}
  var l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
  var i = document.createElement('link'); i.rel = 'icon'; i.href = 'icon-192.png'; document.head.appendChild(i);
  if ('serviceWorker' in navigator) {{
    /*SW_START*/var refreshing = false, updTimer = 0;
    navigator.serviceWorker.addEventListener('controllerchange', function () {{
      if (window.__pwaUserReload && !refreshing) {{ refreshing = true; if (updTimer) clearTimeout(updTimer); window.location.reload(); }}
    }});
    var notifyUpd = function (w) {{
      if (!w) return;
      window.__pwaWaiting = w;
      window.__pwaUpdateReady = true;
      if (window.UI && UI.onUpdateReady) UI.onUpdateReady();
    }};
    navigator.serviceWorker.register('sw.js?v={APP_VER}').then(function (reg) {{
      window.__pwaReg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) notifyUpd(reg.waiting);
      reg.addEventListener('updatefound', function () {{
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function () {{
          if (nw.state === 'installed' && navigator.serviceWorker.controller) notifyUpd(nw);
        }});
      }});
      try {{ reg.update(); }} catch (e) {{}}
    }}).catch(function () {{}});
    window.__pwaApplyUpdate = function () {{
      var doReload = function () {{ window.location.href = window.location.pathname + '?_t=' + Date.now(); }};
      var w = window.__pwaWaiting || (window.__pwaReg && window.__pwaReg.waiting);
      if (w) {{
        window.__pwaUserReload = true;
        try {{ w.postMessage({{ type: 'SKIP_WAITING' }}); }} catch (e) {{ doReload(); return; }}
        updTimer = setTimeout(function () {{ if (!refreshing) doReload(); }}, 1500);
        return;
      }}
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {{
        navigator.serviceWorker.getRegistrations().then(function (regs) {{
          Promise.all(regs.map(function (r) {{ return r.update().catch(function () {{}}); }})).then(function () {{
            var w2 = regs.map(function (r) {{ return r.waiting; }}).find(Boolean);
            if (w2) {{
              window.__pwaUserReload = true;
              try {{ w2.postMessage({{ type: 'SKIP_WAITING' }}); }} catch (e) {{ doReload(); return; }}
              updTimer = setTimeout(function () {{ if (!refreshing) doReload(); }}, 1500);
            }} else {{
              doReload();
            }}
          }}).catch(doReload);
        }}).catch(doReload);
      }} else {{
        doReload();
      }}
    }};/*SW_END*/
  }}
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {{}});
}}
if (/^https?:$/.test(location.protocol)) {{
  pwa();
}}
</script></body></html>'''
ver = hashlib.sha1((html + vblocks).encode()).hexdigest()[:10]
preloads = f'<link rel="preload" href="voice1.txt?v=v36_{ver}" as="fetch" crossorigin>\n'
html_site = html.replace('</head>', preloads + '</head>', 1)
html_site = html_site.replace('<script>\n', f"<script>window.ABI_VOICE = 'files'; window.ABI_REV = 'v36_{ver}';</script>\n<script>\n", 1) # the website: voice1/voice2.txt; ticket_clean.png loaded lazily
assert "ABI_VOICE = 'files'" in html_site
html = html.replace('</script></body></html>', '</script>\n' + vblocks + '</body></html>', 1); assert 'class="vb"' in html
(root / 'dist').mkdir(exist_ok=True)  # Round 26: a fresh clone (or a copy of the repo) has no dist/ yet
out = root / 'dist' / 'index.html'; out.write_text(html); (root / 'dist' / 'abibyan.html').write_text(html)  # the one-file game to send (r22: never a stale copy)
print('built', out, len(html) // 1024, 'KB')
# Round 14b: a test build for trying the shop — 100 000 coins on every start, its own save (the real one is not touched); not on the website
# Round 15b #1: …and the top level + the last growth stage («Легенда»): everything in the shop is unlocked
# Round 23: …and it lives on 21.11.2026 (the real time of day): a rehearsal of her birthday with the money, again and again
# («Начать репетицию заново» in the settings, or «abibyan-test.html#fresh»); on the website it is test.html
# Round 33: a clean test build without cheats/bonuses (0 extra coins, level 1, newborn stage) for previewing vanilla first start on 21.11
SHIFT = '''(function () { var T = window.ABI_TEST; if (!T || !T.date || window.ABI_NODATE || /nodate/.test(location.hash)) return;
  var R = Date, now = R.now(), d = new R(now), off = new R(T.date[0], T.date[1] - 1, T.date[2], d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()).getTime() - now;
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
  window.Date = D; T.shifted = true; })();'''
def testify(h, coins=100000, top=True, key='martyn_tamagotchi_test_v1', reset_token='20261111_fresh1', title='Абибян — ТЕСТ (21.11, 100 000 монет)'):
    cfg = {'date': [2026, 11, 21], 'resetToken': reset_token}
    if coins: cfg['coins'] = coins
    if top: cfg['top'] = True
    if key and key != 'martyn_tamagotchi_test_v1': cfg['key'] = key
    cfg_json = json.dumps(cfg)
    h = h.replace('<title>Мой Абибян — плюшевый тамагочи</title>', f'<title>{title}</title>', 1)
    test_btn = (
        '<button id="btn-test-voice" '
        'onclick="(function(){var A=window.AUDIO||(window.__game&&window.__game.AUDIO);if(A){A.init();var r=A.say(\'С днём рождения, Дашулик!\');if(!r)r=A.say(\'Привет! Я так скучал!\');if(!r)alert(\'Голос ещё загружается или ошибка\');}})()" '
        'style="position:fixed;top:8px;right:8px;z-index:999999;background:#ffd04a;color:#1a1016;border:2px solid #1a1016;border-radius:6px;padding:6px 12px;font-size:12px;font-family:sans-serif;font-weight:bold;cursor:pointer;box-shadow:0 2px 0 #1a1016;">'
        '🔊 Тест голоса'
        '</button>'
    )
    h = h.replace('<div id="ui"></div>', '<div id="ui"></div>' + test_btn, 1)
    test_boot = """(function() {
      window.ABI_REV = 'v36_test_' + Date.now();
    })();"""
    h = h.replace('<script>\n', f'<script>window.ABI_TEST = {cfg_json};\n' + SHIFT + '\n' + test_boot + '</script>\n<script>\n', 1)
    h = re.sub(r"/\*SW_START\*/.*?/\*SW_END\*/", "// test build: no sw", h, flags=re.S)
    h = re.sub(r"navigator\.serviceWorker\.register\([^)]+\)", "// test build: no sw", h)
    h = re.sub(r'<link rel="preload" href="voice[12]\.txt[^"]*"[^>]*>\n?', '', h)
    assert 'window.ABI_TEST = ' in h and title in h and 'T.shifted = true' in h and 'serviceWorker.register' not in h
    return h
test_html = testify(html)
(root / 'dist' / 'abibyan-test.html').write_text(test_html); print('built test', root / 'dist' / 'abibyan-test.html')
fresh_html = testify(html, coins=0, top=False, key='martyn_tamagotchi_fresh_v1', reset_token='20261112_clean1', title='Абибян — 21.11 (чистый запуск)')
(root / 'dist' / 'abibyan-fresh.html').write_text(fresh_html); print('built fresh', root / 'dist' / 'abibyan-fresh.html')
# Round 95: Dedicated local-only full-access QA sandbox (NEVER copied to site/ or dist/site/)
_sb_path = root / 'tools' / 'sandbox_overlay.js'
if _sb_path.is_file():
    _sb_js = _sb_path.read_text()
    _sb_cfg = json.dumps({'coins': 99999, 'top': True, 'key': 'martyn_tamagotchi_sandbox_v1'})
    sb_html = html.replace('<title>Мой Абибян — плюшевый тамагочи</title>', '<title>Абибян — SANDBOX QA (local only)</title>', 1)
    sb_html = sb_html.replace('<script>\n', f'<script>window.ABI_TEST = {_sb_cfg}; window.ABI_NODATE = true;</script>\n<script>\n', 1)
    sb_html = re.sub(r"/\*SW_START\*/.*?/\*SW_END\*/", "// sandbox: no sw", sb_html, flags=re.S)
    sb_html = re.sub(r"navigator\.serviceWorker\.register\([^)]+\)", "// sandbox: no sw", sb_html)
    sb_html = sb_html.replace('</body></html>', f'<script>\n{_sb_js}\n</script></body></html>', 1)
    assert '__SANDBOX' in sb_html and '__SANDBOX' not in html_site
    (root / 'dist' / 'abibyan-sandbox.html').write_text(sb_html)
    print('built sandbox (local only)', root / 'dist' / 'abibyan-sandbox.html')

# ---- website / phone-app package (GitHub Pages, Netlify, any static hosting) ----
site = root / 'dist' / 'site'; shutil.rmtree(site, ignore_errors=True); site.mkdir(parents=True)
(site / 'index.html').write_text(html_site)
(site / 'test.html').write_text(testify(html_site)) # Round 23: …/abibyan/test.html — the rehearsal on the phone (https → the microphone works)
(site / 'fresh.html').write_text(testify(html_site, coins=0, top=False, key='martyn_tamagotchi_fresh_v1', reset_token='20261112_clean1', title='Абибян — 21.11 (чистый запуск)'))
(site / 'voice1.txt').write_text('\n'.join(V1))
icons = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']
for n in icons: shutil.copy(root / 'assets' / 'icons' / n, site / n)
manifest = {
  'name': 'Мой Абибян', 'short_name': 'Абибян', 'description': 'Плюшевый тамагочи: корми, мой, играй и наряжай обезьянку.',
  'lang': 'ru', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
  'background_color': '#1d1622', 'theme_color': '#1d1622',
  'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
(site / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
voice_ver = hashlib.sha1('\n'.join(V1).encode()).hexdigest()[:10]
sw = '''const CACHE = 'abibyan-v%d-%s';
const VOICE_CACHE = 'abibyan-voice-%s';
const CORE = ['./index.html', './manifest.webmanifest', %s];
const cleanHtml = (res) => (res && res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res);
const offlinePage = () => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#1d1622;color:#fff4e2;font-family:sans-serif;text-align:center;padding:40px"><h3>Нет связи</h3><p>Проверь интернет и нажми «Обновить».</p><button onclick="location.reload()" style="padding:10px 18px;font-weight:700">Обновить</button></body>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/test.html') || u.pathname.endsWith('/fresh.html')) return;
  if (u.pathname.endsWith('/voice1.txt')) {
    e.respondWith(
      caches.open(VOICE_CACHE).then((vc) => vc.match(r, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(r).then((res) => {
          if (res && res.status === 200 && !res.redirected) { const copy = res.clone(); vc.put(r, copy).catch(() => {}); }
          return res;
        });
      })).catch(() => new Response('', { status: 503 }))
    );
    return;
  }
  const isHtml = r.mode === 'navigate' || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/') || !!(r.headers.get('accept') && r.headers.get('accept').includes('text/html'));
  if (isHtml) {
    const req = new Request(r.url, { cache: 'no-cache' });
    if (u.searchParams.has('_t')) {
      e.respondWith(fetch(req).then((res) => {
        const out = cleanHtml(res);
        if (out && out.status === 200 && !res.redirected) caches.open(CACHE).then((c) => c.put('./index.html', out.clone()).catch(() => {}));
        return out;
      }).catch(() => caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage())));
      return;
    }
    e.respondWith(caches.open(CACHE).then((cache) => cache.match('./index.html').then((cached) => {
      const net = fetch(req).then((res) => {
        const out = cleanHtml(res);
        if (out && out.status === 200 && !res.redirected) cache.put('./index.html', out.clone()).catch(() => {});
        return out;
      }).catch(() => null);
      if (cached) { e.waitUntil(net); return cleanHtml(cached); }
      return net.then((res) => res || caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage()));
    })).catch(() => caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage())));
    return;
  }
  e.respondWith(caches.open(CACHE).then((cache) => cache.match(r, { ignoreSearch: true }).then((cached) => {
    const net = fetch(r).then((res) => {
      if (res && res.status === 200 && !res.redirected) cache.put(r, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return net.then((res) => res || caches.match(r, { ignoreSearch: true }).then((c) => c || new Response('', { status: 503 })));
  })).catch(() => new Response('', { status: 503 })));
});
''' % (APP_VER, ver, voice_ver, ', '.join("'./%s'" % n for n in icons))
(site / 'sw.js').write_text(sw)
(site / '.nojekyll').write_text('')
zp = root / 'dist' / 'moy-abibyan-site.zip'
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(site.iterdir()): z.write(f, f.name)
print('site', site, '->', zp, zp.stat().st_size // 1024, 'KB')
pub = root / 'site'; shutil.rmtree(pub, ignore_errors=True); pub.mkdir(parents=True)
for f in site.iterdir():
    if not f.name.endswith('.zip'):
        (pub / f.name).write_bytes(f.read_bytes())
print('copied site assets to', pub)
