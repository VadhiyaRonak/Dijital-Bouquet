(function () {
  const S = window.Shared, A = window.Art, DEMO = !!window.BOUQUET_DEMO;
  const app = document.getElementById('app');
  const $ = (sel, el = document) => el.querySelector(sel);
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('bouquet-draft')); } catch { return null; } },
    set(v) { try { localStorage.setItem('bouquet-draft', JSON.stringify(v)); } catch { /* draft just is not kept */ } }
  };
  const at = (type, x, y, r = 0, s = 1) => ({ type, x, y, r, s });
  const starter = () => S.normalize({
    flowers: [at('rose', 180, 140), at('marigold', 122, 180, -18), at('daisy', 238, 178, 18), at('jasmine', 225, 112, 12), at('lavender', 128, 118, -22)],
    leaves: [at('fern', 95, 160, -40), at('mango', 265, 160, 40), at('eucalyptus', 180, 100)],
    paper: 'kraft', ribbon: 'red'
  });
  const saved = store.get();
  let state = saved ? S.normalize(saved) : starter();
  let tab = 'flowers', sel = null; // sel = {kind, i}
  let ttl = S.TTL_HOURS[0];

  const CHIPS = {
    'I love you': ['I love you.\n\nMore than I say out loud, and on the quiet days too.', 'मैं तुमसे प्यार करता हूँ।\n\nजितना कह पाता हूँ, उससे कहीं ज़्यादा।'],
    'I miss you': ['I miss you.\n\nSomething small happened today and I wanted to tell you first.', 'तुम्हारी बहुत याद आती है।\n\nआज कुछ हुआ, और सबसे पहले तुम्हें बताने का मन हुआ।'],
    'I am sorry': ['I am sorry.\n\nI got it wrong, and I would like to make it right.', 'मुझे माफ़ कर दो।\n\nमुझसे गलती हुई, और मैं उसे सुधारना चाहता हूँ।'],
    'Thank you': ['Thank you.\n\nYou showed up when it mattered. I have not forgotten.', 'धन्यवाद।\n\nज़रूरत के समय आप साथ थे। यह मुझे हमेशा याद रहेगा।'],
    'For Maa': ['Maa,\n\nYou asked if I had eaten a thousand times. I am only now hearing how much love was in it.', 'माँ,\n\nतुमने हज़ार बार पूछा कि खाना खाया या नहीं। उसमें कितना प्यार था, अब समझ आता है।'],
    'For a friend': ['Hey you,\n\nThanks for the long calls, the bad jokes and for staying.', 'यार,\n\nलंबी बातों, बेकार चुटकुलों और साथ निभाने के लिए शुक्रिया।']
  };
  const FONT_NAMES = { hand: 'Handwritten', ink: 'Ink pen', type: 'Typewriter', book: 'Old book', hindi: 'हिन्दी' };
  const SHEET_NAMES = { notebook: 'Notebook', inland: 'Inland letter', airmail: 'Airmail', brown: 'Brown paper' };
  const listOf = { flowers: S.FLOWERS, leaves: S.LEAVES, paper: S.PAPERS, ribbon: S.RIBBONS };
  const chooser = (obj, key) => Object.entries(obj).map(([k, v]) => `<button data-${key}="${k}">${v}</button>`).join('');

  /* ---------- builder ---------- */
  function builder() {
    document.title = 'Digital Bouquet';
    app.innerHTML = `
      ${DEMO ? '<p class="note">Preview copy. Sending links needs the hosted app; everything else works.</p>' : ''}
      <h1>Digital Bouquet</h1>
      <p class="muted">Tap a flower to add it. Drag anything to move it.</p>
      <div class="stage edit" id="stage"></div>
      <div class="row" id="tools"></div>
      <div class="tabs" role="tablist">${['flowers', 'leaves', 'paper', 'ribbon'].map(t => `<button role="tab" data-tab="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      <div class="tray" id="tray"></div>
      <div class="row"><button id="empty">Start with an empty bouquet</button><button id="undo" hidden>Undo</button></div>
      <h2>A photo</h2>
      <div class="polaroid"><div class="pic" id="pic"></div><div class="cap" id="cap"></div></div>
      <div class="row"><label class="btn grow">Choose a photo<input type="file" accept="image/*" id="file" hidden></label><button id="nophoto">Remove</button></div>
      <p class="muted" id="photoMsg" role="status"></p>
      <label>Caption<input type="text" id="caption" maxlength="60"></label>
      <h2>A letter</h2>
      <div class="row">${Object.keys(CHIPS).map(c => `<button data-chip="${c}">${c}</button>`).join('')}</div>
      <div class="row">${chooser(FONT_NAMES, 'font')}</div>
      <div class="row">${chooser(SHEET_NAMES, 'sheet')}</div>
      <textarea id="letter" maxlength="1200" rows="8" aria-label="Your letter" placeholder="Write here…"></textarea>
      <div class="pair" style="margin:14px 0"><label>To<input type="text" id="to" maxlength="40"></label><label>From<input type="text" id="from" maxlength="40"></label></div>
      <label style="margin-bottom:12px">Link expires after
        <select id="ttl">${S.TTL_HOURS.map(h => `<option value="${h}">${h} hours</option>`).join('')}</select></label>
      <button class="primary" id="tie">Tie it and send</button>`;
    for (const id of ['caption', 'letter', 'to', 'from']) {
      const el = $('#' + id);
      el.value = state[id];
      el.oninput = () => { state[id] = el.value; if (id === 'caption') $('#cap').textContent = el.value; store.set(state); };
    }
    $('#ttl').value = ttl;
    $('#ttl').onchange = e => { ttl = +e.target.value; };
    app.onclick = onClick;
    $('#file').onchange = onPhoto;
    wireDrag($('#stage'));
    paint();
  }

  let undo = null;
  function remember() { undo = JSON.stringify(state); $('#undo').hidden = false; }

  function paint() {
    drawStage();
    const arr = sel && (sel.kind === 'flowers' || sel.kind === 'leaves');
    $('#tools').innerHTML = arr ? `<span class="muted grow">Tap another to swap it</span>
      <button data-act="smaller" aria-label="Smaller">−</button><button data-act="bigger" aria-label="Bigger">+</button>
      <button data-act="turn" aria-label="Rotate">↻</button><button data-act="front">Front</button><button data-act="remove">Remove</button><button data-act="done">Done</button>` : '';
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
    const current = arr && sel.kind === tab ? state[tab][sel.i].type : (tab === 'paper' || tab === 'ribbon') ? state[tab] : '';
    $('#tray').innerHTML = listOf[tab].map(k => `<button data-pick="${k}" aria-pressed="${k === current}">${A.thumb[tab](k)}<span>${k}</span></button>`).join('');
    document.querySelectorAll('[data-font]').forEach(b => b.setAttribute('aria-pressed', b.dataset.font === state.font));
    document.querySelectorAll('[data-sheet]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sheet === state.sheet));
    $('#letter').className = `sheet ${state.sheet} f-${state.font}`;
    $('#pic').innerHTML = state.photo ? '<img alt="Your photo">' : '<span class="muted">Your photo</span>';
    if (state.photo) $('#pic img').src = state.photo;
    $('#cap').textContent = state.caption;
    $('#nophoto').disabled = !state.photo;
    store.set(state);
  }
  function drawStage() {
    const stage = $('#stage');
    stage.innerHTML = A.bouquet(state);
    stage.querySelectorAll('.layer').forEach(g => {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      const k = g.dataset.kind;
      g.setAttribute('aria-label', k === 'flowers' || k === 'leaves' ? state[k][g.dataset.i].type : k);
      if (sel && sel.kind === k && (k === 'paper' || k === 'ribbon' || sel.i === +g.dataset.i)) g.classList.add('sel');
    });
  }

  const target = s => s.kind === 'paper' ? state.paperAt : s.kind === 'ribbon' ? state.ribbonAt : state[s.kind][s.i];
  const select = (kind, i) => { sel = { kind, i }; tab = kind; };

  function wireDrag(stage) {
    let drag = null;
    const point = e => {
      const svg = $('svg', stage), p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      return p.matrixTransform(svg.getScreenCTM().inverse());
    };
    stage.onpointerdown = e => {
      const g = e.target.closest('.layer');
      if (!g) { sel = null; return paint(); }
      const s = { kind: g.dataset.kind, i: +g.dataset.i };
      const was = sel && sel.kind === s.kind && sel.i === s.i;
      const p = point(e), o = target(s);
      select(s.kind, s.i);
      drag = { s, was, dx: o.x - p.x, dy: o.y - p.y, sx: e.clientX, sy: e.clientY, moved: false };
      stage.setPointerCapture(e.pointerId);
      drawStage();
    };
    stage.onpointermove = e => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      drag.moved = true;
      const p = point(e), o = target(drag.s);
      o.x = Math.round(Math.min(340, Math.max(20, p.x + drag.dx)));
      o.y = Math.round(Math.min(400, Math.max(20, p.y + drag.dy)));
      drawStage();
    };
    stage.onpointerup = stage.onpointercancel = () => {
      if (!drag) return;
      if (drag.was && !drag.moved) sel = null;
      drag = null;
      paint();
    };
    stage.onkeydown = e => {
      const g = e.target.closest('.layer');
      if (!g) return;
      const s = { kind: g.dataset.kind, i: +g.dataset.i };
      const move = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (!move && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      select(s.kind, s.i);
      if (move) { const o = target(s); o.x += move[0]; o.y += move[1]; state = S.normalize(state); }
      paint();
      const again = $(`.layer[data-kind="${s.kind}"][data-i="${s.i}"]`, stage);
      if (again) again.focus();
    };
  }

  function pickPart(k) {
    if (tab === 'paper' || tab === 'ribbon') { remember(); state[tab] = k; return; }
    const list = state[tab];
    if (sel && sel.kind === tab) { remember(); list[sel.i].type = k; return; }
    const max = tab === 'flowers' ? 20 : 12;
    if (list.length >= max) return;
    remember();
    const n = list.length, side = n % 2 ? 1 : -1, step = Math.ceil(n / 2) % 4;
    list.push(at(k, 180 + side * step * 30, (tab === 'flowers' ? 130 : 155) + (n % 3) * 22, side * step * (tab === 'flowers' ? 9 : 20)));
  }

  function onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; sel = null; }
    else if (d.pick) pickPart(d.pick);
    else if (d.font) state.font = d.font;
    else if (d.sheet) state.sheet = d.sheet;
    else if (d.chip) { remember(); state.letter = CHIPS[d.chip][state.font === 'hindi' ? 1 : 0]; $('#letter').value = state.letter; }
    else if (d.act) {
      if (d.act === 'done') sel = null;
      else if (sel) {
        remember();
        const list = state[sel.kind], o = list[sel.i];
        if (d.act === 'remove') { list.splice(sel.i, 1); sel = null; }
        if (d.act === 'bigger') o.s = Math.min(1.8, o.s + .1);
        if (d.act === 'smaller') o.s = Math.max(.5, o.s - .1);
        if (d.act === 'turn') o.r = o.r >= 165 ? -180 : o.r + 15;
        if (d.act === 'front') { list.push(list.splice(sel.i, 1)[0]); sel.i = list.length - 1; }
      }
    }
    else if (b.id === 'empty') { remember(); Object.assign(state, { flowers: [], leaves: [], paper: 'none', ribbon: 'none', paperAt: { x: 180, y: 270 }, ribbonAt: { x: 180, y: 320 } }); sel = null; }
    else if (b.id === 'undo' && undo) { state = S.normalize(JSON.parse(undo)); undo = null; b.hidden = true; sel = null; for (const id of ['caption', 'letter', 'to', 'from']) $('#' + id).value = state[id]; }
    else if (b.id === 'nophoto') { state.photo = ''; $('#file').value = ''; }
    else if (b.id === 'tie') return shareModal();
    else return;
    paint();
  }

  async function onPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image(), url = URL.createObjectURL(file);
    try {
      img.src = url;
      await img.decode();
      const side = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = Math.min(800, side);
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, c.width, c.height);
      state.photo = c.toDataURL('image/jpeg', .82);
      $('#photoMsg').textContent = 'Photo added, cropped to a square.';
    } catch { $('#photoMsg').textContent = 'That file could not be opened. Try a JPG or PNG.'; }
    URL.revokeObjectURL(url);
    paint();
  }

  /* ---------- share ---------- */
  function modal(html) {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="box" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    const back = document.activeElement;
    m.close = () => { m.remove(); if (back && back.focus) back.focus(); };
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.close(); });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') m.close(); });
    document.body.append(m);
    m.firstChild.focus();
    return m;
  }

  let sent = null; // avoids saving the same bouquet twice within five minutes
  async function makeLink() {
    const json = JSON.stringify({ ...S.normalize(state), ttlHours: ttl });
    if (sent && sent.json === json && Date.now() - sent.at < 5 * 60e3) return sent;
    const res = await fetch('/api/bouquets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Could not save the bouquet.');
    sent = { json, at: Date.now(), link: location.origin + '/b/' + out.id, expiresAt: out.expiresAt };
    return sent;
  }

  function shareModal() {
    const m = modal(`<h1>Tied and ready</h1><p class="muted" id="until">Anyone with the link can open it for ${ttl} hours.</p>
      <div id="links" style="display:grid;gap:8px"><p class="muted" id="msg" role="status">${DEMO ? 'Links are off in this preview copy.' : 'Making your link…'}</p></div>
      <button data-do="preview">Preview as receiver</button><button data-do="picture">Save as a picture</button><button data-close>Keep editing</button>`);
    const links = $('#links', m);
    if (!DEMO) makeLink().then(({ link, expiresAt }) => {
      const until = new Date(expiresAt).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      $('#until', m).textContent = `Anyone with the link can open it until ${until}.`;
      const text = `${state.from || 'Someone'} sent you a bouquet 💐 Open it before ${until}: ${link}`;
      links.innerHTML = `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">Send on WhatsApp</a>
        <button data-do="copy">Copy link</button><input type="text" readonly aria-label="Bouquet link">`;
      $('input', links).value = link;
    }).catch(err => { $('#msg', m).textContent = err.message + ' Close this and try again.'; });
    else links.insertAdjacentHTML('afterbegin', '<button disabled>Send on WhatsApp</button><button disabled>Copy link</button>');
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'copy') {
        const input = $('input', links);
        try { await navigator.clipboard.writeText(input.value); b.textContent = 'Link copied'; }
        catch { input.select(); b.textContent = 'Press and hold the link to copy'; }
      }
      if (b.dataset.do === 'preview') { m.close(); preview(); }
      if (b.dataset.do === 'picture') {
        b.disabled = true;
        try { showPicture(await picture()); } catch { b.textContent = 'Could not make the picture'; }
        b.disabled = false;
      }
    });
  }

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function picture() {
    const c = document.createElement('canvas'), W = 1080, H = state.photo ? 1920 : 1500;
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#eee4d2'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#7a5c3a18';
    for (let y = 0; y < H; y += 6) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.fillStyle = '#3b2a20'; x.textAlign = 'center';
    x.font = '700 72px Caveat, Kalam, "Noto Sans Devanagari", cursive';
    x.fillText(`For ${state.to || 'you'}, from ${state.from || 'someone'}`, W / 2, 120, W - 80);
    const svg = A.bouquet(state).replace('width="360" height="420"', 'width="1008" height="1176"');
    x.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), 36, 170);
    if (state.photo) {
      x.fillStyle = '#fffdf8'; x.fillRect(290, 1350, 500, 530);
      x.drawImage(await load(state.photo), 315, 1375, 450, 420);
      x.fillStyle = '#3b2a20'; x.font = '500 48px Caveat, Kalam, "Noto Sans Devanagari", cursive';
      x.fillText(state.caption, W / 2, 1852, 460);
    }
    return c.toDataURL('image/png');
  }
  function showPicture(url) {
    const m = modal(`<img alt="Your bouquet as a picture"><p class="muted">Press and hold the picture to save it.</p>${DEMO ? '' : '<a class="btn" download="bouquet.png">Download</a>'}<button data-close>Close</button>`);
    $('img', m).src = url;
    if (!DEMO) $('a', m).href = url;
  }

  /* ---------- music: a slow pentatonic tune made in the browser, no audio file ---------- */
  let audio = null;
  function music(on) {
    if (audio) { clearInterval(audio.timer); audio.ctx.close(); audio = null; }
    if (!on) return false;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx(), notes = [261.6, 293.7, 329.6, 392, 440, 523.3], tune = [0, 2, 3, 4, 3, 2, 1, 0, 3, 5, 4, 2];
    let n = 0;
    const play = () => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'triangle'; o.frequency.value = notes[tune[n++ % tune.length]];
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7);
    };
    ctx.resume(); play();
    audio = { ctx, timer: setInterval(play, 650) };
    return true;
  }

  /* ---------- receiver ---------- */
  const WORDS = {
    en: { head: (t, f) => `For ${t || 'you'}, from ${f || 'someone'}`, tap: 'Tap the bouquet to open it', read: 'Read the letter', music: 'Music', on: 'on', off: 'off', lang: 'हिन्दी', left: (h, m) => h ? `${h}h ${m}m left` : `${m}m left`, gone: 'This bouquet has expired', goneText: 'Ask the sender for a new one.', back: 'Back to the bouquet', make: 'Make your own bouquet', close: 'Close preview' },
    hi: { head: (t, f) => `प्रिय ${t || 'आप'}, ${f || 'किसी'} की ओर से`, tap: 'खोलने के लिए गुलदस्ते को छुएँ', read: 'चिट्ठी पढ़ें', music: 'संगीत', on: 'चालू', off: 'बंद', lang: 'English', left: (h, m) => h ? `${h} घंटे ${m} मिनट बाकी` : `${m} मिनट बाकी`, gone: 'इस गुलदस्ते का समय समाप्त हो गया है', goneText: 'भेजने वाले से नया गुलदस्ता माँगें।', back: 'गुलदस्ते पर लौटें', make: 'अपना गुलदस्ता बनाएँ', close: 'पूर्वावलोकन बंद करें' }
  };
  function expiredView(el, lang) {
    const w = WORDS[lang];
    el.onclick = null;
    el.classList.add('receiver');
    el.innerHTML = `<h1>${w.gone}</h1><p>${w.goneText}</p><p><a class="btn" href="/">${w.make}</a></p>`;
  }
  function receiver(el, data, onClose, deadline) {
    let lang = data.font === 'hindi' ? 'hi' : 'en', opened = false, playing = false;
    el.classList.add('receiver');
    el.innerHTML = `<div class="row" style="justify-content:flex-end"><span class="badge grow"><span id="left"></span></span><button id="music"></button><button id="lang"></button></div>
      <h1 id="head"></h1>
      <section id="front"><button class="gift" id="gift">${A.bouquet(data)}</button><p class="muted" id="hint" role="status"></p><button class="primary" id="read" hidden></button></section>
      <section id="inside" class="reveal" hidden>
        <div class="polaroid" ${data.photo ? '' : 'hidden'}><div class="pic"><img alt=""></div><div class="cap"></div></div>
        <div class="sheet ${data.sheet} f-${data.font}" id="text" style="text-align:left;margin:16px 0"></div>
        <button id="back"></button></section>
      <div class="row" style="justify-content:center;margin-top:20px">${onClose ? '<button id="close"></button>' : '<a class="btn" style="padding:0 14px" href="/" id="make"></a>'}</div>`;
    if (data.photo) { $('img', el).src = data.photo; $('img', el).alt = data.caption || 'Photo'; }
    $('.cap', el).textContent = data.caption;
    $('#text', el).textContent = data.letter || '…';
    const tick = () => {
      const ms = deadline - Date.now();
      if (!onClose && ms <= 0) { clearInterval(timer); music(false); return expiredView(el, lang); }
      const mins = Math.max(1, Math.ceil(ms / 60e3));
      $('#left', el).textContent = WORDS[lang].left(Math.floor(mins / 60), mins % 60);
    };
    let timer;
    const words = () => {
      const w = WORDS[lang];
      $('#head', el).textContent = w.head(data.to, data.from);
      $('#music', el).textContent = `${w.music}: ${playing ? w.on : w.off}`;
      $('#music', el).setAttribute('aria-pressed', playing);
      $('#lang', el).textContent = w.lang;
      $('#hint', el).textContent = opened ? '' : w.tap;
      $('#gift', el).setAttribute('aria-label', w.tap);
      $('#read', el).textContent = w.read;
      $('#back', el).textContent = w.back;
      const last = $(onClose ? '#close' : '#make', el);
      last.textContent = onClose ? w.close : w.make;
      tick();
    };
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'music') playing = music(!playing);
      if (b.id === 'lang') lang = lang === 'en' ? 'hi' : 'en';
      if (b.id === 'gift' && !opened) { opened = true; b.classList.add('open'); $('#read', el).hidden = false; petals(el); }
      if (b.id === 'read' || b.id === 'back') { $('#front', el).hidden = b.id === 'read'; $('#inside', el).hidden = b.id === 'back'; }
      if (b.id === 'close') { music(false); onClose(); return; }
      if (!onClose && Date.now() >= deadline) return tick();
      words();
    };
    words();
    if (!onClose) {
      timer = setInterval(tick, 1000);
      // phones pause timers in the background, so check again on return
      document.addEventListener('visibilitychange', () => { if ($('#left', el)) tick(); });
    }
  }
  function petals(el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#cf3f55', '#f4a21a', '#f6b8cc', '#fffaf0', '#a68bcb'];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('i');
      p.className = 'petal';
      p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};--dx:${Math.random() * 120 - 60}px;animation-duration:${3 + Math.random() * 3}s;animation-delay:${Math.random() * 1.5}s`;
      p.onanimationend = () => p.remove();
      el.append(p);
    }
  }
  function preview() {
    const o = document.createElement('div'), page = document.createElement('div');
    o.className = 'overlay'; page.className = 'phone';
    o.append(page); document.body.append(o);
    document.body.style.overflow = 'hidden';
    receiver(page, S.normalize(state), () => { o.remove(); document.body.style.overflow = ''; }, Date.now() + ttl * 3600e3);
  }

  /* ---------- routes ---------- */
  const route = !DEMO && location.pathname.match(/^\/b\/([A-Za-z0-9_-]+)$/);
  if (!route) return builder();
  app.innerHTML = '<p role="status">Fetching your bouquet…</p>';
  fetch('/api/bouquets/' + route[1])
    .then(r => { if (!r.ok) throw r.status; return r.json(); })
    .then(d => receiver(app, S.normalize(d), null, Date.now() + d.msLeft))
    .catch(s => { if (s === 410) return expiredView(app, 'en'); app.innerHTML = `<h1>${s === 404 ? 'No bouquet here' : 'Could not load'}</h1><p>${s === 404 ? 'Check the link, or ask the sender for it again.' : 'Check your connection and reload.'}</p><p><a class="btn" href="/">Make a bouquet</a></p>`; });
})();
