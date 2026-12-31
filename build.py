import re, base64, pathlib, json, hashlib, shutil, zipfile, subprocess
APP_VER = 149
root = pathlib.Path(__file__).resolve().parent; src = root / 'src'; dist = root / 'dist'  # Round 26: the folder build.py is in (a copy of the repo builds into its own dist/)
_KEEP_MARKERS = ('/*PRIO_LINES*/', '/*PRIO_FX*/', '/*APP_VER*/')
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

def load_voice_payload():
    sp_p = src / 'speech.js'; rec_p = src / 'voice_rec.js'
    sp_st = sp_p.stat(); rec_st = rec_p.stat()
    prio_hash = hashlib.sha1(json.dumps(PRIORITY_KEYS, ensure_ascii=False).encode('utf-8')).hexdigest()
    meta_key = (2, prio_hash, sp_st.st_mtime_ns, sp_st.st_size, rec_st.st_mtime_ns, rec_st.st_size)
    cache_p = dist / '.voice_cache'
    def read_cache():
        try: return json.loads(cache_p.read_text('utf-8'))
        except Exception: return None
    cached = read_cache()
    if cached and tuple(cached.get('meta_key', ())) == meta_key:
        print('voice cache: hit')
        return cached
    sp_bytes = sp_p.read_bytes(); rec_bytes = rec_p.read_bytes()
    sp_sha = hashlib.sha1(sp_bytes).hexdigest(); rec_sha = hashlib.sha1(rec_bytes).hexdigest()
    if cached and cached.get('v') == 2 and cached.get('prio_hash') == prio_hash and cached.get('sp_sha') == sp_sha and cached.get('rec_sha') == rec_sha:
        cached['meta_key'] = list(meta_key)
        try:
            dist.mkdir(exist_ok=True)
            tmp = cache_p.with_suffix('.tmp')
            tmp.write_text(json.dumps(cached, ensure_ascii=False), 'utf-8')
            tmp.replace(cache_p)
        except Exception: pass
        print('voice cache: hit (sha1)')
        return cached
    sp_txt = sp_bytes.decode('utf-8'); rec_txt = rec_bytes.decode('utf-8')
    bank = json.loads(sp_txt[sp_txt.index('const SPEECH = ') + 15:].strip().rstrip(';'))
    bank['rec'] = json.loads(rec_txt[rec_txt.index('SPEECH.rec = ') + 13:].strip().rstrip(';'))
    prio_lines = {k: bank['lines'][k] for k in PRIORITY_KEYS if k in bank['lines']}
    prio_fx = bank.get('fx', {})
    # Round 76 & 91: exclude prio_lines and prio_fx from V1; drop legacy voice2.txt (words/syl bank removed for clean G1 bundle)
    V1 = voice_chunks(bank, ['lines', 'fx', 'rec'], skip={'lines': prio_lines, 'fx': prio_fx})
    assert '</script' not in ''.join(V1)
    voice1_txt = '\n'.join(V1)
    vblocks = ''.join('<script type="text/plain" class="vb" data-g="1">%s</script>' % c for c in V1) + '<script>AUDIO.voiceInline(1)</script>\n'
    prio_lines_json = json.dumps(prio_lines, ensure_ascii=False)
    prio_fx_json = json.dumps(prio_fx, ensure_ascii=False)
    voice_prio_js = 'window.__ABI_PRIO={lines:%s,fx:%s};' % (prio_lines_json, prio_fx_json)
    payload = {
        'v': 2, 'meta_key': list(meta_key), 'prio_hash': prio_hash, 'sp_sha': sp_sha, 'rec_sha': rec_sha,
        'prio_lines_json': prio_lines_json,
        'prio_fx_json': prio_fx_json,
        'voice_prio_js': voice_prio_js,
        'prio_ver': hashlib.sha1(voice_prio_js.encode('utf-8')).hexdigest()[:10],
        'prio_lines_n': len(prio_lines), 'prio_fx_n': len(prio_fx),
        'vblocks': vblocks, 'voice1_txt': voice1_txt,
        'voice_ver': hashlib.sha1(voice1_txt.encode()).hexdigest()[:10],
    }
    dist.mkdir(exist_ok=True)
    tmp = cache_p.with_suffix('.tmp')
    tmp.write_text(json.dumps(payload, ensure_ascii=False), 'utf-8')
    tmp.replace(cache_p)
    print('voice cache: miss (rebuilt)')
    return payload

VP = load_voice_payload()

order = ['pixel', 'sprite_engine', 'monkey', 'items', 'rooms', 'zal', 'hall', 'kitchen', 'bath', 'balcony', 'data_catalog', 'data_lines', 'voicebank', 'audio', 'state', 'ui', 'friends_art', 'friends_core', 'friends_heist', 'friends_party', 'cheeps_lines', 'cheeps_art', 'cheeps', 'gags', 'album', 'tour', 'ducks', 'seasons', 'dasha', 'spr_fx', 'home', 'home_acts', 'home_trips', 'games/core', 'games/catch', 'games/vine', 'games/tsypa', 'games/bongo', 'games/gym', 'games/stack', 'games/super', 'games/race', 'games/space', 'games/dig', 'games/pong', 'games/zuma', 'games/d_keys', 'games/d_pusya', 'games/d_monty', 'games/d_mosq', 'tut', 'routine', 'fill', 'main']
# Round 25 (restored 2026-11-08 from the live build 43ac3ef): fill.js + <canvas id="ext"> — FILL, the room's surroundings over the rest of the phone's screen
js_raw = strip_js('\n'.join((src / f'{n}.js').read_text() for n in order))
assert '/*PRIO_LINES*/{}' in js_raw
assert '/*PRIO_FX*/{}' in js_raw
assert '/*APP_VER*/' in js_raw
js_base = js_raw.replace('/*APP_VER*/', str(APP_VER))
js_inline = js_base.replace('/*PRIO_LINES*/{}', VP['prio_lines_json'], 1).replace('/*PRIO_FX*/{}', VP['prio_fx_json'], 1)
js_site = js_base.replace('/*PRIO_LINES*/{}', '{}', 1).replace('/*PRIO_FX*/{}', '{}', 1)
print('priority voice: %d lines, %d fx (%d KB external voice_prio.js, embedded in dist)' % (VP['prio_lines_n'], VP['prio_fx_n'], len(VP['voice_prio_js']) // 1024))
subprocess.run(['node', '--check', '-'], input=js_inline.encode('utf-8'), check=True)
subprocess.run(['node', '--check', '-'], input=js_site.encode('utf-8'), check=True)
subprocess.run(['node', '--check', '-'], input=VP['voice_prio_js'].encode('utf-8'), check=True)
vblocks = VP['vblocks']
css = strip_css((src / 'style.css').read_text())
css = re.sub(r'(?<![\w.#-])(-?\d+(?:\.\d+)?)u(?![a-zA-Z])', lambda m: f'calc(var(--u)*{m.group(1)})', css)
css += '\na.btn{text-decoration:none}\n'
def ff(file, w, fam='Pixelify Sans', fmt='woff'):
    b = base64.b64encode((root / 'assets' / file).read_bytes()).decode()
    return f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:block;src:url(data:font/{fmt};base64,{b}) format('{fmt}')}}"
# offline Cyrillic-fixed Pixelify Sans (400 + 700, fixed Е/Ё/е/Б/б/7/8 + clean digits)
fonts = ff('pix400.woff', 400) + ff('pix700.woff', 700)
def render_html(js_bundle, prio_tag=''):
    return f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1d1622"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Абибян">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<title>Мой Абибян — плюшевый тамагочи</title>
<style>{fonts}
{css}</style></head>
<body><div id="app"><canvas id="ext" width="1" height="1"></canvas><div id="stage"><canvas id="cv" width="180" height="320"></canvas><div id="ui"></div></div></div>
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
  window.__pwaClearCache = function () {{
    var go = function () {{ location.href = location.pathname + '?_t=' + Date.now(); }};
    /*SW_START*/try {{
      var p1 = ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations)
        ? navigator.serviceWorker.getRegistrations().then(function (rs) {{ return Promise.all(rs.map(function (r) {{ return r.unregister().catch(function () {{}}); }})); }})
        : Promise.resolve();
      var p2 = (typeof caches !== 'undefined' && caches.keys)
        ? caches.keys().then(function (ks) {{ return Promise.all(ks.map(function (k) {{ return caches.delete(k).catch(function () {{}}); }})); }})
        : Promise.resolve();
      Promise.race([Promise.all([p1, p2]), new Promise(function (r) {{ setTimeout(r, 2000); }})]).then(go, go);
      return;
    }} catch (e) {{}}/*SW_END*/
    go();
  }};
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
{prio_tag}<script>
{js_bundle}
</script>
<script>
// when hosted on a website: installable app (manifest + offline cache); skipped for a local file
function pwa() {{
  if (location.search.indexOf('_t=') !== -1 && window.history && history.replaceState) {{
    try {{ history.replaceState(null, '', location.pathname + location.hash); }} catch (e) {{}}
  }}
  if (!document.querySelector('link[rel=manifest]')) {{ var l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l); }}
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
prio_ver = VP['prio_ver']
html = render_html(js_inline)
html_site_raw = render_html(js_site, f'<script src="voice_prio.js?v=v36_{prio_ver}"></script>\n')
ver = hashlib.sha1((html_site_raw + VP['voice_prio_js'] + vblocks).encode('utf-8')).hexdigest()[:10]
preloads = f'<link rel="manifest" href="manifest.webmanifest">\n<link rel="preload" href="voice1.txt?v=v36_{ver}" as="fetch" crossorigin>\n'
html_site = html_site_raw.replace('</head>', preloads + '</head>', 1)
html_site = html_site.replace('<script>\n', f"<script>window.ABI_VOICE = 'files'; window.ABI_REV = 'v36_{ver}';</script>\n<script>\n", 1) # the website: voice1.txt
assert "ABI_VOICE = 'files'" in html_site and f'voice_prio.js?v=v36_{prio_ver}' in html_site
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
def testify(h, coins=100000, top=True, key='martyn_tamagotchi_test_v1', reset_token='20261111_test_v137', title='Абибян — ТЕСТ (21.11, 100 000 монет)', skip_gift=True):
    cfg = {'date': [2026, 11, 21], 'resetToken': reset_token}
    if coins: cfg['coins'] = coins
    if top: cfg['top'] = True
    if skip_gift: cfg['skipGift'] = True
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
fresh_html = testify(html, coins=0, top=False, key='martyn_tamagotchi_fresh_v1', reset_token='20261112_clean1', title='Абибян — 21.11 (чистый запуск)', skip_gift=False)
(root / 'dist' / 'abibyan-fresh.html').write_text(fresh_html); print('built fresh', root / 'dist' / 'abibyan-fresh.html')

# ---- website / phone-app package (GitHub Pages, Netlify, any static hosting) ----
site = root / 'dist' / 'site'; shutil.rmtree(site, ignore_errors=True); site.mkdir(parents=True)
(site / 'index.html').write_text(html_site)
(site / 'test.html').write_text(testify(html_site)) # Round 23: …/abibyan/test.html — the rehearsal on the phone (https → the microphone works)
(site / 'fresh.html').write_text(testify(html_site, coins=0, top=False, key='martyn_tamagotchi_fresh_v1', reset_token='20261112_clean1', title='Абибян — 21.11 (чистый запуск)', skip_gift=False))
(site / 'voice1.txt').write_text(VP['voice1_txt'])
(site / 'voice_prio.js').write_text(VP['voice_prio_js'], 'utf-8')
icons = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']
for n in icons: shutil.copy(root / 'assets' / 'icons' / n, site / n)
manifest = {
  'name': 'Мой Абибян', 'short_name': 'Абибян', 'description': 'Плюшевый тамагочи: корми, мой, играй и наряжай обезьянку.',
  'lang': 'ru', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
  'background_color': '#1d1622', 'theme_color': '#1d1622',
  'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
(site / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
voice_ver = VP['voice_ver']
sw = '''const CACHE = 'abibyan-v%d-%s';
const VOICE_CACHE = 'abibyan-voice-%s-%s';
const PRIO_VOICE_URL = './voice_prio.js?v=v36_%s';
const CORE = ['./index.html', './manifest.webmanifest', %s];
const cleanHtml = (res) => (res && res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res);
const offlinePage = () => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#1d1622;color:#fff4e2;font-family:sans-serif;text-align:center;padding:40px"><h3>Нет связи</h3><p>Проверь интернет и нажми «Обновить».</p><button onclick="location.reload()" style="padding:10px 18px;font-weight:700">Обновить</button></body>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(CORE)),
    caches.open(VOICE_CACHE).then((vc) => vc.match(PRIO_VOICE_URL).then((hit) => hit || vc.add(PRIO_VOICE_URL))).catch(() => {})
  ]));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/test.html') || u.pathname.endsWith('/fresh.html')) return;
  if (u.pathname.endsWith('/voice1.txt') || u.pathname.endsWith('/voice_prio.js')) {
    e.respondWith(
      caches.open(VOICE_CACHE).then((vc) => vc.match(r).then((cached) => {
        if (cached) return cached;
        return fetch(r).then((res) => {
          if (res && res.status === 200 && !res.redirected) {
            const copy = res.clone();
            vc.keys().then((ks) => Promise.all(ks.filter((k) => new URL(k.url).pathname === u.pathname && k.url !== r.url).map((k) => vc.delete(k)))).then(() => vc.put(r, copy)).catch(() => {});
          }
          return res;
        }).catch(() => vc.match(r, { ignoreSearch: true }).then((c) => c || new Response('', { status: 503 })));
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
''' % (APP_VER, ver, voice_ver, prio_ver, prio_ver, ', '.join("'./%s'" % n for n in icons))
subprocess.run(['node', '--check', '-'], input=sw.encode('utf-8'), check=True)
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
