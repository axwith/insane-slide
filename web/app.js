// 화면. 만드는 일(make)과 보여 주는 일(Show)을 나눴다.
// make는 AI에게 일을 시키고 일어난 일을 [시각, 종류, 장, 내용]으로 적는다. Show는 그 기록만 보고 그린다.
import { recent, seekers, long, planPrompt, writePrompt, fixPrompt, seekPrompt, findPrompt, parseFind, parseFacts, mergeFacts, day, parsePlan, partTitle, toneOf, foreign, own as given } from './agent.js';
import { loadObjects, paint, strip, inspect, dull, strangers } from './deck.js';
import { collect, build } from './pptx.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const back = k => { k = clamp(k, 0, 1); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
const COLORS = ['#FF4B2B', '#1F8BFF', '#00B87A', '#FF9F0A', '#A24BFF', '#00B4CC', '#FF3D8B', '#7BB800', '#5B6CFF', '#E0672B', '#00A3A3', '#D43BD4', '#C28A00', '#3D7BFF', '#1FAE3D', '#FF6B6B', '#8A63FF', '#0099E0', '#E8478B', '#5E9E00'];
const sheet = new CSSStyleSheet();

// ---------- 보여 주기 ----------
class Tile {
  constructor(p, no) {
    this.no = no; this.c = COLORS[(no - 1) % COLORS.length];
    this.box = el('div', 'tile', p); this.box.style.setProperty('--c', this.c); this.box.dataset.s = 'wait';
    this.plan = el('div', 'plan', this.box); this.num = el('b', '', this.plan); this.num.textContent = String(no).padStart(2, '0'); this.ti = el('span', '', this.plan); this.note = el('div', 'note', this.box);
    this.host = el('div', 'host', this.box);
    this.root = this.host.attachShadow({ mode: 'open' }); this.root.adoptedStyleSheets = [sheet];
    this.fr = el('div'); this.fr.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0'; this.root.append(this.fr);
    this.ring = el('div', 'ring', this.box); this.ok = el('div', 'ok', this.box);
    this.ok.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20"/><path d="M11 20.5l6 6 12-13"/></svg>';
    this.say = el('div', 'say', this.box);
  }
  write(kind, name, text, color) { // 조사하는 동안 칸에 붙는 쪽지. ask: 찾는 중, pin: 찾은 것
    this.note.style.setProperty('--w', color); this.note.replaceChildren(); el('b', '', this.note).textContent = name; el('span', '', this.note).textContent = text;
    this.box.classList.remove('ask', 'pin'); void this.box.offsetWidth; this.box.classList.add(kind);
  }
  warn() { this.box.classList.add('left'); $('path', this.ok).setAttribute('d', 'M20 9v13M20 29.5v.1'); } // 끝내 고치지 못한 장에는 초록 표시 대신 노란 느낌표를 단다
  fit() { this.fr.style.transform = `scale(${this.box.clientWidth / 1920})`; }
  tip() { // 방금 붙은 글자나 도형의 자리
    const s = this.fr.firstChild; if (!s) return null;
    const hd = s.lastChild, w = document.createTreeWalker(s, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let last = s, n; while ((n = w.nextNode()) && !hd.contains(n)) last = n;
    const R = this.box.getBoundingClientRect();
    for (let i = 0; i < 14 && last && last !== s; i++) {
      let r = null;
      if (last.nodeType === 3) { if (last.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(last); const q = g.getClientRects(); if (q.length) r = { x: q[q.length - 1].right, y: (q[q.length - 1].top + q[q.length - 1].bottom) / 2 }; } }
      else { const e = last.getBoundingClientRect(); if (e.width > 1 || e.height > 1) r = { x: e.right, y: lerp(e.top, e.bottom, .6) }; }
      if (r) return { x: clamp(r.x, R.left + 6, R.right - 6), y: clamp(r.y, R.top + 6, R.bottom - 6) };
      w.currentNode = last; last = w.previousNode();
    }
    return { x: R.left + R.width * .1, y: R.top + R.height * .2 };
  }
}
class Arrow {
  constructor(p, c, label) { this.e = el('div', 'arrow', p); this.e.style.setProperty('--c', c); this.e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 2l7.2 19 2.9-8 8-2.9z"/></svg><b></b>'; this.b = this.e.lastChild; this.b.textContent = label; this.o = 0; this.p = null; }
  put(t, k, W) {
    if (!t) { this.o = Math.max(0, this.o - k * .6); if (!this.o) this.p = null; } else {
      this.p = this.p ? { x: lerp(this.p.x, t.x, k), y: lerp(this.p.y, t.y, k) } : { ...t };
      this.o = Math.min(1, this.o + k);
    }
    this.e.style.opacity = this.o;
    if (this.p) { this.w ||= this.b.offsetLeft + this.b.offsetWidth; this.e.classList.toggle('flip', this.p.x > W - this.w - 4); this.e.style.transform = `translate(${this.p.x}px,${this.p.y}px)`; }
  }
}
const BRIEF = [[/뻔하다/, '더 와닿는 숫자로 바꿀게요'], [/자료에 없는 숫자/, '자료에 없는 숫자예요'], [/숫자 자리/, '숫자가 빠졌어요'], [/한글이 섞/, '다른 언어가 섞였어요'], [/셈이|계산 상자/, '계산이 맞지 않아요'], [/막대 길이/, '막대 길이가 맞지 않아요'], [/제목/, '제목이 너무 길어요'], [/작다/, '글자가 너무 작아요'], [/안 보인다/, '글자가 잘 안 보여요'], [/겹친|덮는/, '글자가 겹쳤어요'], [/넘친|넘치|넓다|길다/, '글자가 넘쳤어요'], [/모자라/, '내용이 부족해요'], [/응답/, 'AI가 응답하지 않았어요']];
const brief = t => BRIEF.find(([r]) => r.test(t))?.[1] || '다시 살펴보고 있어요'; // 검사한 말은 AI에게 주는 것이라 길다. 화면에는 짧게 줄여 보여 준다
export const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}<i>.${Math.floor(t * 10 % 10)}</i>`;

export class Show {
  constructor(grid, over, n) {
    grid.replaceChildren(); over.replaceChildren();
    this.grid = grid; this.over = over; this.n = n; this.planText = ''; this.plan = { title: '', theme: 'ember', rows: [] }; this.planning = false;
    this.done = 0; this.total = null; this.t0 = null; this.facts = null; this.seek = []; this.notes = []; this.shown = 0; // seek: 조사 담당들, notes: 찾은 것
    this.tiles = Array.from({ length: n }, (_, i) => new Tile(grid, i + 1));
    this.S = this.tiles.map(() => ({ s: 'wait', txt: '', html: '', okAt: null })); this.turn = 0;
    this.pen = new Arrow(over, '#fff', '목차'); this.pen.e.classList.add('pen');
    this.arrows = this.tiles.map(t => new Arrow(over, t.c, `에이전트 ${t.no}`));
    grid.dataset.n = n; this.fit();
  }
  fit() { for (const t of this.tiles) t.fit(); }
  name(no, title) { const T = this.tiles[no - 1]; T.ti.textContent = title; T.box.classList.add('named'); }
  model(no, html) { const r = this.plan.rows[no - 1]; return { html, no, kind: r.kind, tone: toneOf(r, this.n), theme: this.plan.theme, title: this.plan.title, src: r.use.map(i => this.facts[i - 1]) }; }
  apply([t, k, no, d]) {
    const T = this.tiles[no - 1], s = this.S[no - 1];
    if (k === 'go') { this.t0 = t; this.planning = true; }
    if (k === 'seek') { this.planning = false; this.seek[no - 1] = { at: t, on: true, spot: null }; T.write('ask', d.name + ' 검색 중', d.q, T.c); }
    if (k === 'fact') this.notes.push({ who: no - 1, ...d });
    if (k === 'found') { this.seek[no - 1].on = false; T.box.classList.remove('ask'); }
    if (k === 'facts') { this.facts = d; this.planning = true; }
    if (k === 'p') {
      this.planText += d; this.plan = parsePlan(this.planText, this.n, false, this.facts);
      for (const r of this.plan.rows) this.name(r.no, r.title);
      const x = partTitle(this.planText); this.pt = x && x.no <= this.n ? x.no : this.pt;
      if (x && this.tiles[x.no - 1]) this.name(x.no, x.title);
    }
    if (k === 'plan') { this.planning = false; this.plan = parsePlan(this.planText, this.n, true, this.facts); for (const r of this.plan.rows) this.name(r.no, r.title); }
    if (k === 'open') { s.s = 'think'; s.txt = ''; s.at = t; }
    if (k === 'w') { s.txt += d; s.html = strip(s.txt); s.s = s.fix ? 'fix' : 'write'; s.dirty = !!s.html.trim(); }
    if (k === 'check') { s.bad = d; if (d.length) { s.s = 'bad'; T.say.textContent = brief(d[0]); } }
    if (k === 'fix') { s.fix = (s.fix || 0) + 1; s.txt = ''; s.at = t; }
    if (k === 'ok') { s.s = 'ok'; s.okAt = t; this.done++; if (s.bad?.length) T.warn(); }
    if (k === 'done') this.total = t;
    if (T) T.box.dataset.s = s.s;
  }
  draw(i) { const s = this.S[i]; s.dirty = false; paint(this.tiles[i].fr, this.model(i + 1, s.html)); this.tiles[i].box.classList.add('has'); }
  frame(t, k = .3) { // k: 화살표가 따라가는 세기
    // 글자가 올 때마다 그리면 화면이 밀려서 뒤에 온 글을 몇 초씩 늦게 읽는다. 한 번에 8밀리초까지만 그리고 나머지는 다음 차례에 그린다
    for (let i = 0, end = performance.now() + 8; i < this.n && performance.now() < end; i++) { this.turn = (this.turn + 1) % this.n; if (this.S[this.turn].dirty) this.draw(this.turn); }
    // 먼저 다 재고, 그다음에 다 옮긴다. 재기와 옮기기를 섞으면 브라우저가 장마다 자리를 다시 셈한다
    const O = this.over.getBoundingClientRect(), W = O.width, rel = p => p && { x: p.x - O.left, y: p.y - O.top };
    if (this.notes.length > this.shown && t - (this.last ?? -1) > .11) { // 찾은 것을 하나씩 칸에 붙인다. 칸이 다 차면 처음 칸부터 새것으로 바꾼다
      const x = this.notes[this.shown], T = this.tiles[this.shown++ % this.n]; this.last = t;
      T.write('pin', x.s, x.t, this.tiles[x.who].c); this.seek[x.who].spot = T;
    }
    const at = this.tiles.map((T, i) => {
      const s = this.S[i], f = this.seek[i];
      if (f && (f.on || this.shown < this.notes.length)) { // 조사 담당. 찾는 동안은 제 칸을 훑고, 찾은 것을 붙이면 그 칸으로 간다
        T.ring.style.setProperty('--a', `${(t * 260) % 360}deg`);
        const a = (t - f.at) * 1.6 + i, R = (f.spot || T).box.getBoundingClientRect();
        return rel(f.spot ? { x: R.left + R.width * (.6 + .02 * Math.cos(a * 3)), y: R.top + R.height * (.86 + .02 * Math.sin(a * 3)) } : { x: R.left + R.width * (.42 + .3 * Math.sin(a)), y: R.top + R.height * (.84 + .05 * Math.cos(a * 2)) });
      }
      if (['write', 'fix'].includes(s.s) && s.txt) return rel(T.tip());
      if (!['think', 'bad', 'fix'].includes(s.s)) return null;
      const R = T.box.getBoundingClientRect(), a = (t - (s.at || 0)) * 5, h = !!s.html; // 아직 제목만 있으면 제목을 가리지 않게 위쪽에서 기다린다
      return rel({ x: R.left + R.width * ((h ? .5 : .56) + .05 * Math.cos(a)), y: R.top + R.height * (h ? .52 + .07 * Math.sin(a) : .06 + .03 * Math.sin(a)) });
    });
    let pen = null;
    if (this.planning) {
      const T = this.tiles[(this.pt || 1) - 1], g = document.createRange(); g.selectNodeContents(T.ti);
      const q = T.ti.textContent ? [...g.getClientRects()].pop() : null, R = T.box.getBoundingClientRect();
      pen = rel(q ? { x: q.right + 3, y: (q.top + q.bottom) / 2 } : { x: R.left + R.width * .2, y: R.top + R.height * .7 });
    }
    this.tiles.forEach((T, i) => {
      const s = this.S[i], q = s.okAt === null ? 0 : (t - s.okAt) / .32;
      this.arrows[i].put(at[i], k, W);
      if (s.s === 'think') T.ring.style.setProperty('--a', `${(t * 260) % 360}deg`);
      if (q > 0 && !s.set) { T.ok.style.transform = `scale(${Math.max(0, back(q))})`; T.box.style.transform = q < 1 ? `scale(${1 + .035 * Math.sin(Math.PI * q)})` : ''; s.set = q >= 1; }
    });
    this.pen.put(pen, k, W);
  }
}

// ---------- 만들기 ----------
const sid = crypto.randomUUID(), wires = new Map();
let seq = 0, ai = null, linked = false, pause = 0; // ai: 지금 쓰는 AI의 이름과 맡은 일. 아직 고르지 않았으면 null
async function wire() { // 서버가 흘려보내는 글자를 부탁한 곳으로 나눠 준다
  const r = await fetch('events?sid=' + sid, { headers: { 'x-agent': '1' } }), rd = r.body.getReader(), dec = new TextDecoder();
  let buf = '';
  return new Promise((ok, no) => (async () => {
    const late = setTimeout(() => rd.cancel().catch(() => {}), 10000);
    try {
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const rows = buf.split('\n'); buf = rows.pop();
        for (const x of rows) { const j = JSON.parse(x); if (j.hello) { clearTimeout(late); ai = j.ai; linked = true; ok(); } else wires.get(j.id)?.(j); }
      }
    } catch { /* 서버가 꺼졌다 */ }
    clearTimeout(late); linked = false; no(new Error(GONE)); // 다음에 만들기를 누르면 다시 잇는다
    for (const f of [...wires.values()]) f({ err: GONE });
  })());
}
function ask(role, prompt, max, on) {
  const id = ++seq;
  return new Promise((ok, no) => {
    let txt = '';
    wires.set(id, j => {
      if (j.rest) pause = performance.now() + j.rest * 1000; // 한도가 풀리기를 기다린다
      if (j.x) { txt += j.x; on(j.x, txt); }
      if (j.end) { wires.delete(id); ok({ txt, use: j.use }); }
      if (j.err) { wires.delete(id); no(Object.assign(new Error(j.err), { fatal: j.fatal, late: j.late })); } // fatal: 로그인이 풀렸거나 한도를 다 써서 다시 불러도 소용없는 일. late: 기다릴 만큼 기다린 일
    });
    fetch('ask', { method: 'POST', headers: { 'x-agent': '1' }, body: JSON.stringify({ sid, id, role, prompt, max }) }).then(r => { if (!r.ok) throw new Error('요청을 보내지 못했어요. 다시 시도해 주세요'); }).catch(e => { wires.delete(id); no(e); });
  });
}
const lab = $('#lab').attachShadow({ mode: 'open' }); lab.adoptedStyleSheets = [sheet]; // 다 쓴 장을 실제 크기로 띄워 재는 자리
const labBox = el('div'), outBox = el('div'); lab.append(labBox, outBox); // outBox: 내보낼 장을 다시 그리는 자리. 화면에 붙어 있어야 글자 크기를 맞출 수 있다

const GONE = '연결이 끊어졌어요. insane slide를 다시 실행해 주세요';
const DRAWN = new Set(['cover', 'state', 'end']); // 그림이 가장 크게 나오는 장. 고르는 눈이 좋은 AI에게 맡긴다
const plain = r => { const e = el('i'), f = t => { e.textContent = t; return e.innerHTML; }; return `<div class="head"><h1>${f(r.title)}</h1><p>${f(r.say)}</p></div>`; };
export async function make(topic, n, onEvent, web, own) { // web: 인터넷에서 찾아보고 만든다. own: 발표할 글을 통째로 준 것이다
  if (own) given(topic);
  const t0 = performance.now(), log = [], use = { in: 0, out: 0, calls: 0 };
  const add = (k, no = 0, d = 0) => { const e = [+((performance.now() - t0) / 1000).toFixed(3), k, no, d]; log.push(e); onEvent(e); return e[0]; };
  const count = u => { if (u) { use.in += u.in; use.out += u.out; } use.calls++; };
  const jobs = [];
  let plan = null, facts = null; // facts: 조사 담당들이 찾아 온 사실. 검색을 끄면 null
  const write = async no => {
    add('open', no);
    const row = plan.rows[no - 1], role = DRAWN.has(row.kind) ? 'draw' : 'write', src = row.use.map(i => facts[i - 1]);
    const once = prompt => ask(role, prompt, 3600, x => add('w', no, x)).then(r => { count(r.use); return strip(r.txt); }, e => { if (e.fatal) throw e; late = e.late && e.message; return null; });
    let html = null, best = null, late = 0, told = [];
    for (let k = 0; k < 3 && !html && !late; k++) { if (k) add('fix', no); html = await once(writePrompt(topic, plan, no)); } // 답이 끊기면 다시 부탁한다
    if (!html && !linked) throw new Error(GONE);
    if (!html) { // 세 번 다 답이 없으면 제목만 넣고 넘어간다. 한 장 때문에 나머지를 버리지 않는다
      const bad = ['AI가 응답하지 않아 제목만 넣었어요']; html = plain(row); add('fix', no); add('w', no, html); add('check', no, bad); add('ok', no);
      return { no, html, bad, late };
    }
    for (let k = 0; ; k++) {
      const s = paint(labBox, { html, no, kind: row.kind, tone: toneOf(row, n), theme: plan.theme, title: plan.title, src });
      const bad = inspect(s, row.kind);
      if (facts || long(topic)) bad.unshift(...strangers(s, facts || [], `${topic} ${day()}`));
      if (foreign(topic) && [...s.children].some(e => !e.matches('.hd,.src') && /[가-힣]/.test(e.textContent))) bad.unshift('한글이 섞였다. 발표 주제와 같은 언어로만 쓴다');
      const flat = !k && !bad.length ? dull(s, row.kind) : []; // 틀리지는 않았지만 아쉬운 것. 한 번만 다시 부탁한다
      labBox.replaceChildren();
      add('check', no, told = [...bad, ...flat]);
      if (!best || (best.flat && !bad.length) || bad.length < best.bad.length) best = { html, bad, flat: flat.length };
      if (!told.length || k === 2 || (k && !best.bad.length)) break;
      add('fix', no);
      html = await once(fixPrompt(topic, plan, no, html, told));
      if (!html) break; // 고쳐 쓰기가 실패하면 앞에 쓴 것 가운데 나은 쪽을 쓴다
    }
    if (best.html !== html) { add('fix', no); add('w', no, best.html); }
    if (told.length && !best.bad.length) add('check', no, []);
    add('ok', no);
    return { no, ...best };
  };
  const search = async stop => { // stop: 더 해도 소용없으면 부른다
    const k = seekers(n, ai.seekers), hunts = [], gots = [], hunt = q => { // 조사 담당 하나. 찾은 사실을 줄마다 내놓는다
      if (hunts.length >= k) return;
      const no = hunts.length + 1, got = []; gots.push(got); add('seek', no, q);
      const take = text => { for (const f of parseFacts(text).slice(got.length)) { got.push(f); add('fact', no, f); } };
      hunts.push(ask('find', findPrompt(topic, q.q, no === 1, n > 10 || k < 8), 2600, (x, all) => take(all.slice(0, all.lastIndexOf('\n') + 1))).then(r => { count(r.use); take(r.txt); }, e => { if (e.fatal) stop(e); }).then(() => { add('found', no); return got; }));
    };
    const whole = t => t.slice(0, t.lastIndexOf('\n') + 1);
    hunt({ name: foreign(topic) ? 'Main' : '전체', q: topic.slice(0, 300) }); // 주제를 그대로 찾는 담당은 기다리지 않고 바로 떠난다
    const r = await ask('plan', seekPrompt(topic, k - 1), 900, (x, all) => parseFind(whole(all)).slice(hunts.length - 1).forEach(hunt)); count(r.use);
    parseFind(r.txt).slice(hunts.length - 1).forEach(hunt);
    const from = performance.now(); let back = 0, over = false;
    await Promise.race([Promise.all(hunts.map(h => h.then(l => { if (l.length) back++; }))), new Promise(ok => { // 열에 여덟이 돌아왔으면 나머지는 3초만 더 기다린다. 40초가 지났으면 찾은 것으로 만들고, 100초가 지나면 그만 찾는다
      const look = () => { if (over) return; const t = performance.now() - from; if (back >= Math.max(2, Math.ceil(hunts.length * .8))) setTimeout(ok, 3000); else if (t > 100000 || (t > 40000 && gots.flat().length > 7)) ok(); else setTimeout(look, 200); }; look();
    })]);
    over = true;
    if (wires.size) { await post('ask', { sid, stop: 1 }).catch(() => {}); for (const f of [...wires.values()]) f({ err: '그만둠' }); await Promise.all(hunts); } // 아직 찾고 있는 담당은 그만두게 한다. 자리를 비워야 글쓰기가 밀리지 않는다
    const all = mergeFacts(gots);
    if (all.length < 3) throw new Error('검색 결과가 부족해요. 주제를 바꾸거나 검색을 끄고 다시 시도해 주세요');
    add('facts', 0, all);
    return all;
  };
  add('go'); // 이 순간이 0초다
  const go = text => { plan = parsePlan(text, n, plan?.end, facts); while (jobs.length < plan.rows.length) { const j = write(jobs.length + 1); j.catch(() => {}); jobs.push(j); } };
  if (web) facts = await new Promise((ok, no) => search(no).then(ok, no));
  const p = await ask('plan', planPrompt(topic, n, facts), 3000, (x, all) => { add('p', 0, x); go(all); }); count(p.use);
  plan.end = true; add('plan'); go(p.txt);
  if (plan.rows.length < n) throw new Error('목차를 끝까지 만들지 못했어요. 다시 시도해 주세요');
  const slides = await Promise.all(jobs), short = slides.filter(s => s.late); if (short.length > n / 2) throw new Error(short[0].late); // 한도 때문에 거의 비었으면 빈 발표자료를 내놓지 않고 까닭을 말한다
  add('done');
  return { topic, n, facts, model: ai.model, at: new Date().toISOString(), t0: (performance.timeOrigin + t0) / 1000, title: plan.title, theme: plan.theme, use, left: slides.filter(s => s.bad.length).map(s => [s.no, s.bad]), log };
}

// ---------- 내보내기 ----------
async function dataUrl(u) { const b = await (await fetch(u)).blob(); return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
export async function deckHtml(show) {
  const css = await (await fetch('deck.css')).text(), extra = { pink: ['BF', 'BagelFatOne.ttf'], cocoa: ['HM', 'Hahmlet-Black.ttf'] }[show.plan.theme] || ['PL', 'Paperlogy-Black.ttf'];
  let font = `@font-face{font-family:P;src:url(${await dataUrl('fonts/PretendardVariable.woff2')}) format('woff2');font-weight:45 930}`;
  font += `@font-face{font-family:${extra[0]};src:url(${await dataUrl('fonts/' + extra[1])})}`;
  let all = show.S.map((s, i) => { paint(outBox, show.model(i + 1, s.html)); return `<div class="pg">${outBox.innerHTML}</div>`; }).join('\n'); outBox.replaceChildren();
  const pics = [...new Set(all.match(/obj\/[\w-]+\.webp/g))], data = Object.fromEntries(await Promise.all(pics.map(async u => [u, await dataUrl(u)]))); all = all.replace(/obj\/[\w-]+\.webp/g, u => data[u]); // 그림도 파일 안에 넣는다. 인터넷이 없어도 열린다
  const t = el('i'); t.textContent = show.plan.title;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';font-src data:;img-src data:"><title>${t.innerHTML}</title><style>${font}
${css}
html{background:#0b0c10}.pg{position:relative;width:min(96vw,1920px);aspect-ratio:16/9;margin:2vw auto;overflow:hidden;border-radius:12px}.pg>.slide{transform-origin:0 0}.src a{pointer-events:auto}
@media print{@page{size:1920px 1080px;margin:0}html{background:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{width:1920px;height:1080px;margin:0;border-radius:0;break-after:page}.pg:last-of-type{break-after:auto}.pg>.slide{transform:none!important}}
</style></head><body>
${all}
<script>(onresize=()=>{for(const p of document.querySelectorAll('.pg'))p.firstChild.style.transform='scale('+p.clientWidth/1920+')'})()</script>
</body></html>`;
}

export const deckText = show => { // 장마다 글만. 사람이 훑어보거나 AI가 내용을 확인할 때 쓴다
  const list = show.S.map((s, i) => { const d = paint(outBox, show.model(i + 1, s.html)); d.querySelectorAll('.hd').forEach(e => e.remove()); const t = [...d.querySelectorAll('svg text')].map(e => e.textContent).join('\n'); d.querySelectorAll('svg').forEach(e => e.remove()); return `[${i + 1}] ${[d.innerText, t].join('\n').split('\n').map(x => x.trim()).filter(Boolean).join('\n')}`; });
  outBox.replaceChildren(); return `${show.plan.title}\n\n${list.join('\n\n')}\n`;
};
export async function deckPptx(show) { // 파워포인트 파일. 글과 도형을 하나씩 옮기므로 받은 뒤에 고칠 수 있다
  const list = show.S.map((s, i) => collect(paint(outBox, show.model(i + 1, s.html)))); outBox.replaceChildren();
  return build(list, show.plan.title, async n => { const r = await fetch('fonts/' + n); if (!r.ok) throw new Error('글꼴 파일을 찾을 수 없어요'); return r.arrayBuffer(); });
}

// ---------- 화면 조작 ----------
const ui = { grid: $('#grid'), over: $('#over'), form: $('#form'), topic: $('#topic'), n: $('#n'), go: $('#go'), clock: $('#clock'), stat: $('#stat'), after: $('#after'), now: $('#now'), web: $('#web input') };
let show = null, busy = false, saving = false, next = null, last = null, t0 = 0, oops = '', job = null; // saving: 다 만들고 파일로 옮기는 중. next: 그사이에 고른 다음 주제. job: slide.mjs가 맡긴 일의 번호
const post = (to, body) => fetch(to, { method: 'POST', headers: { 'x-agent': '1' }, body: JSON.stringify(body) });
const tell = now => { if (job) post('job', { id: job, now }).catch(() => {}); };
const status = m => { ui.stat.textContent = m; };
function paintTop(t) {
  ui.clock.innerHTML = mmss(show?.total ?? t); document.body.classList.toggle('done', show?.total != null);
  if (oops) status(oops); else if (show) status(show.total != null ? `${show.n}장 완성` : performance.now() < pause ? '사용 한도에 도달해 잠시 대기 중' : show.seek.length && !show.facts ? `자료 검색 중${show.shown ? ` ${show.shown}건` : ''}` : show.planning && !show.plan.rows.length ? '목차 만드는 중' : `${show.done} / ${show.n}장`);
}
function loop() { if (!show) return; const t = (performance.now() - t0) / 1000; if (busy || show.S.some(s => s.dirty) || t < (show.total ?? -9) + 1.5) requestAnimationFrame(loop); show.frame(t); paintTop(t); } // 다음 차례를 먼저 잡아 둔다. 한 번 그리다 틀려도 화면이 멈추지 않는다. 다 끝났어도 아직 못 그린 장이 있으면 계속 그린다(탭을 가려 두면 그리기가 밀린다)
async function start(topic, n, web = ui.web.checked, own = false) {
  if (!topic.trim()) return;
  if (busy) { if (saving && !show) { next = [topic, n, web, own]; ui.go.textContent = '저장 중'; } return; } // '새로 만들기'를 누르고 바로 고른 주제는, 앞의 것을 저장하는 대로 이어서 만든다
  busy = true; // 잇는 동안 한 번 더 눌러도 두 벌을 만들지 않게 먼저 적어 둔다
  if (!linked) await wire().catch(() => {});
  if (linked && !ai) await look().catch(() => {}); // 다른 창에서 이미 골랐을 수 있다
  if (linked && !ai) { busy = false; return pick({ topic, n, web, own }); } // 쓸 AI를 고르면 이어서 만든다
  oops = ''; pause = 0; document.body.classList.add('on'); document.body.classList.remove('done', 'err'); ui.go.textContent = '중지'; ui.go.classList.add('stop');
  ui.now.textContent = topic.trim().length > 80 ? topic.trim().slice(0, 78) + '…' : topic.trim();
  const mine = show = new Show(ui.grid, ui.over, n); t0 = performance.now(); requestAnimationFrame(loop);
  try {
    if (!linked) throw new Error(GONE);
    last = await make(topic.trim(), n, e => { mine.apply(e); if (['plan', 'ok', 'facts'].includes(e[1])) tell({ step: 'make', done: mine.done, title: mine.plan.title, facts: mine.facts?.length }); }, web, own); saving = true;
    if (last.left.length) oops = `${last.left.map(x => x[0]).join(', ')}번 슬라이드를 확인해 주세요`; // 스스로 고치지 못한 장
    await new Promise(ok => setTimeout(ok, 600)); // 마지막 장의 완성 표시가 매끄럽게 나온 뒤에 파일로 옮긴다
    const ppt = await deckPptx(mine).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(b); })).catch(e => console.error(e));
    const r = await fetch('save', { method: 'POST', headers: { 'x-agent': '1' }, body: JSON.stringify({ name: last.title, log: last, html: await deckHtml(mine), text: deckText(mine), ppt }) }).catch(() => null);
    const kept = r?.ok ? await r.json() : {}; last.dir = kept.dir || null;
    if (!last.dir) oops ||= '완성했지만 저장하지 못했어요'; else if (!kept.ppt) oops ||= '완성했지만 PPT로 바꾸지 못했어요';
    tell({ step: 'done', done: n, title: last.title, dir: last.dir, ppt: kept.ppt, left: last.left, secs: Math.round(mine.total) });
  } catch (e) { document.body.classList.add('err'); status(oops = e.message); tell({ step: 'fail', msg: e.message }); for (const f of [...wires.values()]) f({ err: '그만둠', fatal: 1 }); await post('ask', { sid, stop: 1 }).catch(() => {}); } // 이미 시작한 다른 장도 멈춘다
  job = null; busy = saving = false; ui.go.textContent = '만들기'; ui.go.classList.remove('stop');
  const x = next; next = null; if (x) start(...x);
}
let at = 0;
const stageBox = $('#stage'), stageRoot = $('#screen').attachShadow({ mode: 'open' }); const reach = new CSSStyleSheet(); reach.replaceSync('.reach .src a{pointer-events:auto;cursor:pointer;text-decoration:underline;text-underline-offset:.2em}'); stageRoot.adoptedStyleSheets = [sheet, reach];
const stageFr = el('div'); stageRoot.append(stageFr);
function present(i) {
  at = clamp(i, 0, show.n - 1); stageBox.hidden = false;
  paint(stageFr, show.model(at + 1, show.S[at].html)); stageFr.className = document.fullscreenElement ? '' : 'reach'; // 크게 띄워 발표할 때는 어디를 눌러도 넘어가고, 그냥 볼 때는 출처를 눌러 볼 수 있다
  const k = Math.min(innerWidth / 1920, innerHeight / 1080); stageFr.style.cssText = `position:absolute;left:${(innerWidth - 1920 * k) / 2}px;top:${(innerHeight - 1080 * k) / 2}px;width:1920px;height:1080px;transform-origin:0 0;transform:scale(${k})`;
}
let touched = false; // 사람이 직접 켜거나 껐으면 그대로 둔다
const guess = () => { if (!touched) ui.web.checked = recent(ui.topic.value); };
ui.web.addEventListener('change', () => { touched = true; });
ui.topic.addEventListener('input', () => { if (!ui.topic.value) touched = false; guess(); });
ui.form.addEventListener('submit', e => { e.preventDefault(); start(ui.topic.value, +ui.n.value); });
ui.go.addEventListener('click', e => { // 만드는 동안에는 멈추는 단추다. 주제 칸에서 엔터를 한 번 더 치거나 두 번 누른 것으로는 멈추지 않는다
  if (!busy || !show) return; e.preventDefault();
  if ((e.detail || document.activeElement === ui.go) && performance.now() - t0 > 1200) for (const f of [...wires.values()]) f({ err: '중지했어요', fatal: 1 });
});
for (const b of document.querySelectorAll('#ideas button')) b.addEventListener('click', () => { ui.topic.value = b.textContent; touched = false; guess(); start(b.textContent, +ui.n.value); });
ui.grid.addEventListener('click', e => { const i = [...ui.grid.children].indexOf(e.target.closest('.tile')); if (i >= 0 && show?.S[i].html) present(i); });
$('#play').addEventListener('click', e => { e.currentTarget.blur(); present(0); document.documentElement.requestFullscreen?.().catch(() => {}); });
const give = (blob, name) => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const got = async (e, make, ext) => { // 받은 파일이 어디 있는지 누른 단추에서 바로 알려 준다
  const b = e.currentTarget, was = b.innerHTML, name = (show.plan.title || '발표자료') + ext; b.disabled = true;
  try { give(await make(), name); b.textContent = innerWidth < Math.max(760, innerHeight) ? '저장했어요' : '다운로드 폴더에 저장했어요'; await new Promise(ok => setTimeout(ok, 4000)); } catch (x) { console.error(x); status(linked ? '파일을 저장하지 못했어요. PDF로 저장해 보세요' : GONE); }
  b.innerHTML = was; b.disabled = false;
};
const printable = async () => (await deckHtml(show)).replace(/<script>.*<\/script>/s, '');
$('#ppt').addEventListener('click', e => got(e, () => deckPptx(show), '.pptx'));
$('#file').addEventListener('click', e => got(e, async () => new Blob([await deckHtml(show)], { type: 'text/html' }), '.html'));
$('#pdf').addEventListener('click', async e => {
  if (seen?.app) return got(e, async () => { const r = await post('pdf', { html: await printable() }); if (!r.ok) throw new Error('PDF를 만들지 못했어요'); return r.blob(); }, '.pdf'); // 앱에서는 인쇄 창 없이 바로 PDF 파일로 받는다
  try {
    const f = el('iframe', 'print', document.body); f.srcdoc = await printable();
    f.onload = async () => { await f.contentDocument.fonts.ready; f.contentWindow.print(); setTimeout(() => f.remove(), 60000); };
  } catch (x) { console.error(x); status(linked ? 'PDF를 저장하지 못했어요. PPT로 다운로드해 보세요' : GONE); }
});
$('#again').addEventListener('click', () => { document.body.classList.remove('on', 'done', 'err'); show = null; ui.go.textContent = '만들기'; ui.go.classList.remove('stop'); ui.topic.value = ''; ui.web.checked = touched = false; ui.topic.focus(); });
addEventListener('keydown', e => {
  if (stageBox.hidden) return;
  if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); present(at + 1); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) present(at - 1);
  if (e.key === 'Escape') stageBox.hidden = true;
});
stageBox.addEventListener('click', e => { if (!e.composedPath().some(x => x.matches?.('.src a'))) present(at + 1); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) stageBox.hidden = true; else setTimeout(() => stageBox.hidden || present(at), 80); });
addEventListener('resize', () => { show?.fit(); if (!stageBox.hidden) present(at); });


// ---------- 설정(AI 연결) ----------
const box = $('#pick'), aiLine = $('#ai'), gear = $('#set'), msg = $('#pick .msg'), HOWTO = 'https://code.claude.com/docs/ko/quickstart';
let after = null; // AI를 연결하고 나면 이어서 만들 것
const note = (t, calm) => { msg.textContent = t; msg.classList.toggle('calm', !!calm); };
const btn = (text, on, c = '') => { const b = el('button', c); b.type = 'button'; b.textContent = text; b.addEventListener('click', async () => { box.classList.add('wait'); note(''); try { await on(); } catch { note(GONE); } box.classList.remove('wait'); }); return b; };
const change = async body => { // 서버에 알리고 화면을 고친다
  if (busy) return note('발표자료를 만드는 중이에요. 끝난 뒤에 바꿔 주세요.');
  const j = await (await post('ai', body)).json();
  if (j.wait) { note('브라우저에서 로그인을 마치면 이 창으로 돌아와요.', 1); return new Promise(ok => setTimeout(ok, 2500)); } // 앱에서는 이 창을 그대로 두고 브라우저에서 로그인한다. 마치면 back이 온다. 브라우저가 뜨는 동안은 단추를 잠가 두 번 눌러도 탭이 하나만 열린다
  if (j.go) { sessionStorage.want = JSON.stringify(after ? { ...after, run: 1 } : { topic: ui.topic.value, n: ui.n.value, web: ui.web.checked }); location.href = j.go; return; } // 로그인하고 돌아와서 이어 가게 적어 둔다
  if (j.err) return note(j.err);
  ai = j.ai; paintAi(j);
  if (j.sure === false) note('이 컴퓨터에서는 로그아웃했지만 ChatGPT의 연결이 남아 있을 수 있어요. ChatGPT 설정에서도 연결을 해제해 주세요.');
  else if (ai && body.do !== 'drop') { box.close(); const w = after; after = null; if (w) start(w.topic, w.n, w.web, w.own); }
};
let seen = null; // 서버가 알려 준 지금 모습
function paintAi(s) {
  seen = s; aiLine.hidden = !['chatgpt', 'codex'].includes(s.use); $('i', gear).hidden = !!s.use; // ChatGPT 요금제로 만들 때는 주제 칸 아래에 늘 알린다(OpenAI가 정한 규칙이다). 연결된 AI가 없으면 설정에 점을 찍는다
  const put = (id, text, list) => { $(id).hidden = !text; $(`${id} small`).textContent = text; $(`${id} .do`).replaceChildren(...list); };
  const useMe = id => { if (s.use !== id) return btn('사용하기', () => change({ do: 'use', id }), 'big'); const e = el('i'); e.textContent = '사용 중'; return e; };
  const gpt = btn('Continue with ChatGPT', () => change({ do: 'login' }), 'gpt'); gpt.dataset.oaiSiwcButton = '';
  $('#k-mine b').textContent = s.mine || ''; put('#k-mine', s.mine ? '이 컴퓨터에만 있는 연결이에요.' : '', [useMe('mine')]);
  if (s.chatgpt === 'ready') put('#k-gpt', 'ChatGPT에 로그인했어요.', [btn('로그아웃', () => change({ do: 'drop', id: 'chatgpt' })), useMe('chatgpt')]);
  else put('#k-gpt', 'ChatGPT Plus나 Pro를 쓰고 있다면 로그인만 하면 돼요.', [gpt]);
  put('#k-codex', s.codex === 'ready' ? '이 컴퓨터의 Codex에 로그인한 ChatGPT 계정으로 만들어요.' : '', [useMe('codex')]);
  const how = el('a'); how.href = HOWTO; how.target = '_blank'; how.rel = 'noreferrer'; how.textContent = '설치 방법';
  if (s.claude === 'ready') put('#k-claude', '이 컴퓨터의 Claude Code에 로그인한 계정으로 만들어요.', [useMe('claude')]);
  else if (s.claude === 'key') put('#k-claude', '이 컴퓨터의 Claude Code에 설정된 API 키로 만들어요. 사용한 만큼 요금이 나와요.', [useMe('claude')]);
  else if (s.claude === 'out') put('#k-claude', '터미널에서 claude를 실행해 로그인하면 쓸 수 있어요.', [btn('다시 확인', look)]);
  else put('#k-claude', 'Claude Code를 설치하고 로그인하면 쓸 수 있어요.', [how, btn('다시 확인', look)]);
  put('#k-key', s.key ? `${s.key} 키를 등록했어요. 사용한 만큼 요금이 나와요.` : 'OpenAI, Anthropic, OpenRouter 키를 등록할 수 있어요. 사용한 만큼 요금이 나와요.', s.key ? [btn('삭제', () => change({ do: 'drop', id: 'key' })), useMe('key')] : []);
  $('#k-key form').hidden = !!s.key;
}
const look = async () => { const j = await (await fetch('ai', { headers: { 'x-agent': '1' } })).json(); ai = j.ai; paintAi(j); };
const pick = next => { after = next || null; note(next ? 'AI를 연결하면 바로 이어서 만들어요.' : '', 1); if (!box.open) box.showModal(); return look().catch(() => note(GONE)); };
gear.addEventListener('click', () => pick()); addEventListener('settings', () => pick()); // settings: 앱의 메뉴에서 설정을 골랐다
addEventListener('newer', () => { $('#new').hidden = false; }); // newer: 앱이 새 버전을 찾았다
addEventListener('back', async e => { // back: 앱에서 로그인을 마치고 돌아왔다(linked, oops)
  const m = e.detail, w = after;
  if (m.oops) { await pick(w); return note(m.oops); }
  await look().catch(() => {}); after = null; box.close();
  const go = () => { if (w && ai) start(w.topic, w.n, w.web, w.own); };
  if (m.linked === 'first') { $('#hi').showModal(); $('#hi').addEventListener('close', go, { once: true }); } else go();
});
$('#old').addEventListener('click', () => post('runs', {}).catch(() => note(GONE)));
$('.x', box).addEventListener('click', () => box.close());
$('form', box).addEventListener('submit', async e => { e.preventDefault(); const i = $('input', e.target); if (!i.value.trim()) return; box.classList.add('wait'); note(''); try { await change({ do: 'key', key: i.value }); i.value = ''; } catch { note(GONE); } box.classList.remove('wait'); });
$('#hi button').addEventListener('click', () => $('#hi').close());

const whole = await Promise.all([loadObjects(), fetch('deck.css').then(r => r.text()).then(t => sheet.replace(t))]).then(() => true, () => false);
await Promise.all([wire(), look(), ...['500 40px P', '850 40px P', '40px PL', '40px BF', '40px HM'].map(f => document.fonts.load(f, '가나다 Ab1'))].map(p => p.catch(() => {}))); // 하나가 안 와도 화면은 띄운다. 연결은 만들기를 누를 때 다시 잇는다
if (!whole) { $('#tip').textContent = '화면을 불러오지 못했어요. insane slide를 다시 실행해 주세요'; ui.go.disabled = true; }
window.agent = { start, make, present, deckHtml, deckPptx, Show, get show() { return show; }, get last() { return last; }, get busy() { return busy; }, paint, inspect, lab: labBox };
document.body.classList.add('ready');
{ // 주소에 붙어 온 말: 로그인을 마치고 돌아왔거나(linked, oops), slide.mjs가 일을 맡겼다(job)
  const q = new URLSearchParams(location.search), id = q.get('job'); history.replaceState(null, '', location.pathname);
  const fill = w => { ui.topic.value = w.topic; ui.n.value = w.n; guess(); if (w.web !== null) { ui.web.checked = w.web; touched = true; } };
  let was = null; try { was = JSON.parse(sessionStorage.want || 'null'); } catch { /* 없다 */ } sessionStorage.removeItem('want'); if (was) fill(was);
  const go = () => { if (was?.run && (ai || !linked)) start(was.topic, +was.n, was.web, was.own); };
  if (q.get('linked') === 'first') { $('#hi').showModal(); $('#hi').addEventListener('close', go, { once: true }); } else if (q.get('linked')) go();
  if (q.get('oops')) { await pick(was?.run ? was : null); note(q.get('oops')); }
  const w = id && await fetch(`job?take=1&id=${id}`, { headers: { 'x-agent': '1' } }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (w) { job = id; fill(w); start(w.topic, w.n, undefined, w.own); }
}
