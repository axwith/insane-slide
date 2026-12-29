// insane slide 서버. 화면 파일을 내주고, 화면이 부탁한 일을 AI에게 전해 답을 글자 단위로 흘려보낸다.
// API 키와 로그인 정보는 이 프로세스와 본인만 읽는 파일에만 있다. 화면이나 기록 파일로 나가지 않는다.
//   앱은 app/main.mjs가 serve()로 켠다. 폴더째 받아 쓸 때는 node server.mjs --open (--open을 붙이면 브라우저까지 연다. 번호를 바꾸려면 환경변수 PORT)
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { browse } from './open.mjs';
import { Stop } from './store.mjs';

if (!import.meta.dirname) { console.log('Node.js 버전이 낮아요. https://nodejs.org 에서 최신 버전을 설치해 주세요'); process.exit(1); }
const AI = await import('./ai.mjs');
const HERE = import.meta.dirname, WEB = path.join(HERE, 'web');
let PORT, HOME, HOST, RUNS = path.join(HERE, 'runs'), desk = null; // desk: 앱이 켰을 때 앱이 대신해 주는 일(브라우저 열기, PDF 만들기 같은 것). 폴더째 받아 켰으면 null
const sit = port => { PORT = port; HOME = `http://127.0.0.1:${port}`; HOST = new RegExp(`^(127\\.0\\.0\\.1|([a-z0-9-]+\\.)?localhost):${port}$`); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const pages = new Map(); // 열려 있는 화면마다 답을 흘려보낼 통로 하나. 브라우저는 한 서버에 연결을 6개까지만 열기 때문에 하나로 모은다
const link = AI.current;
const now = async () => ({ ...await AI.state(), ai: hello(link()), app: !!desk });
const hello = L => L && { name: L.name, model: Object.fromEntries(Object.entries(L.roles).map(([k, v]) => [k, v.who[0]])), seekers: L.seekers };

// ---------- AI에게 전하기 ----------
// 함께 부를 수 있는 수(seats)를 넘으면 줄을 선다. 1분에 부를 수 있는 수(limit)가 정해진 연결이면 그것도 지킨다
const calls = [], line = []; let busy = 0;
const recent = () => { const t = Date.now() - 60000; while (calls[0] < t) calls.shift(); return calls.length; };
const seat = n => busy < n ? (busy++, Promise.resolve()) : new Promise(ok => line.push(ok));
const leave = () => { const next = line.shift(); if (next) next(); else busy--; };
const sick = new Map(), well = m => Number((sick.get(m) || 0) < Date.now()); // 거절하거나 끊긴 AI는 20초 동안 뒤로 미룬다
const full = new Map(); // 한도에 걸린 AI가 풀리는 때. 막 만든 계정은 1분에 부를 수 있는 횟수가 적다
function ask(send, { id, role, prompt, max }, stop) {
  const L = link(); if (!L) return send({ id, err: '설정에서 AI를 먼저 연결해 주세요', fatal: 1 });
  const R = Object.hasOwn(L.roles, role) ? L.roles[role] : L.roles.write, text = String(prompt).slice(0, 60000), cap = Math.min(max || 4000, 8000);
  const order = () => [...R.who].sort((x, y) => well(y) - well(x)), live = new Map(); // live: 아직 답이 없는 부탁
  const from = Date.now(), rest = m => Math.max(full.get(L.id + m) || 0, full.get(L.id) || 0) - Date.now(); // 0보다 크면 그만큼 더 쉬어야 한다
  let list = order(), won = 0, seq = 0, round = 0, held = 0, timer = null, watch = null, over = false;
  const end = o => { if (over) return; over = true; clearTimeout(timer); clearTimeout(watch); for (const c of live.values()) c.abort(); send({ id, ...o }); };
  const launch = async () => {
    clearTimeout(timer);
    if (over || won || stop.aborted) return;
    if (recent() >= (L.limit ?? Infinity)) { timer = setTimeout(launch, calls[calls.length - L.limit] + 60000 - Date.now() + Math.random() * 400); return; }
    if (!list.length) { // 모두 거절했으면 잠깐 쉬고 처음부터 다시
      if (live.size) return;
      if (++round > 5) return end({ err: 'AI가 응답하지 않아요. 잠시 후 다시 시도해 주세요' });
      list = order(); timer = setTimeout(launch, Math.min(800 * round, 4000));
      return;
    }
    const free = list.findIndex(m => rest(m) <= 0);
    if (free < 0) { // 모두 한도에 걸렸다. 가장 먼저 풀리는 때까지 기다린다
      const ms = Math.min(...list.map(rest));
      if (!live.size && Date.now() + ms - from > 240000) return end({ err: `사용 한도에 도달했어요. 약 ${Math.ceil(ms / 60000)}분 뒤에 다시 시도해 주세요`, late: 1 }); // 4분 안에 풀리지 않으면 알리고 그만둔다
      if (!live.size) send({ id, rest: Math.ceil(ms / 1000) });
      timer = setTimeout(launch, ms + 100 + Math.random() * 900);
      return;
    }
    const n = ++seq, who = list.splice(free, 1)[0], ac = new AbortController();
    live.set(n, ac); calls.push(Date.now());
    await seat(L.seats);
    if (over || won || stop.aborted) { live.delete(n); return leave(); }
    if (rest(who) > 0) { live.delete(n); leave(); list.unshift(who); return launch(); } // 줄 서 있는 사이에 한도에 걸렸다
    const spare = () => { if (recent() > (L.busy ?? Infinity) || line.length) timer = setTimeout(spare, 1000); else launch(); }; // 바쁠 때는 예비 부탁을 보내지 않는다
    if (list.length) timer = setTimeout(spare, R.soon && recent() < 5 ? R.soon : R.late); // 이 시간 안에 답이 없으면 하나 더 부르고, 먼저 답한 쪽만 쓴다
    try {
      const use = await L.call(who, { prompt: text, max: cap, web: R.web, signal: AbortSignal.any([ac.signal, stop, AbortSignal.timeout(R.max || 45000)]), on: x => {
        if (!won) { won = n; clearTimeout(timer); for (const [k, c] of live) if (k !== n) c.abort(); }
        if (won !== n || over) return;
        send({ id, x });
        clearTimeout(watch); watch = setTimeout(() => ac.abort(), R.quiet || 7000); // 쓰다가 조용해지면 끊긴 것으로 본다
      } });
      live.delete(n);
      if (won === n) end({ end: 1, use, who }); else if (!won) launch(); // 한 글자도 쓰지 않고 끝났으면 다음 AI에게
    } catch (e) {
      live.delete(n);
      if (over || stop.aborted || (won && won !== n)) return;
      console.log(new Date().toLocaleTimeString('sv-SE'), role, who, won ? '쓰다가 끊김' : '거절', e.message);
      if (e instanceof Stop) return end({ err: e.message, fatal: 1 }); // 다시 불러도 소용없다
      if (won) { sick.set(who, Date.now() + 20000); return end({ err: 'AI 응답이 중간에 끊겼어요. 다시 시도해 주세요' }); }
      if (e.message === '429') { // 한도에 걸렸다. 언제 풀리는지 알려 주면 그때까지, 아니면 조금씩 더 오래 쉰다
        full.set(L.id + (e.all ? '' : who), Date.now() + Math.min(Math.max(e.wait || 1500 * 1.6 ** held++, 1000), 600000));
        list.push(who);
      } else sick.set(who, Date.now() + 20000);
      launch(); // 다른 AI가 비어 있으면 기다리지 않고 그쪽에 부탁한다
    } finally { leave(); }
  };
  launch();
}

// ---------- 밖에서 맡긴 일(slide.mjs) ----------
// 주제를 받아 두면 브라우저가 열려 가져가고, 되는 만큼 알려 온다. 맡긴 쪽은 look으로 들여다본다
const jobs = new Map(); let seen = Date.now();
if (process.env.INSANE_SLIDE_IDLE) setInterval(() => { if (pages.size || busy) seen = Date.now(); if (Date.now() - seen > 900000) process.exit(0); }, 30000); // slide.mjs가 켠 것이면, 화면이 모두 닫히고 15분 뒤에 저절로 꺼진다

async function readBody(q, limit) {
  const parts = [];
  let n = 0;
  for await (const b of q) { n += b.length; if (n > limit) throw new Error('너무 큼'); parts.push(b); }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

const BACK = (head, text) => `<!doctype html><html lang="ko"><meta charset="utf-8"><title>insane slide</title><style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#0B0C10;color:#fff;font:500 18px/1.6 -apple-system,"Malgun Gothic",sans-serif;word-break:keep-all}h1{font-size:34px;margin:0 0 6px}p{margin:0;color:#A6ABBA}</style><h1>${head}</h1><p>insane slide 앱에서 ${text}<br>이 탭은 닫아도 돼요.</p>`; // 앱에서 로그인하면 브라우저에 남는 화면
const server = http.createServer(async (q, s) => {
  const bad = (c, m) => { s.writeHead(c, { 'content-type': 'text/plain; charset=utf-8' }); s.end(m); };
  const json = o => { s.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); s.end(JSON.stringify(o)); };
  try {
    seen = Date.now();
    if (!URL.canParse(q.url, 'http://x')) return bad(400, '잘못된 주소');
    const u = new URL(q.url, 'http://x'), get = q.method === 'GET', post = q.method === 'POST', at = u.pathname, ours = q.headers['x-agent'] === '1';
    // 다른 웹사이트가 이 서버로 AI를 부르지 못하게 막는다. a.localhost처럼 앞에 이름을 붙인 주소도 늘 이 컴퓨터를 가리킨다(창을 여러 개 열 때 쓴다)
    if (!HOST.test(q.headers.host)) return bad(403, '이 컴퓨터에서만 열 수 있어요');
    if (desk && at !== '/auth/callback' && !String(q.headers.cookie).split('; ').includes('key=' + desk.key)) return bad(403, 'insane slide 앱에서만 열 수 있어요'); // 같은 컴퓨터의 다른 프로그램도 쓰지 못한다
    if ((post || ['/events', '/ai', '/job'].includes(at)) && !ours) return bad(403, 'insane slide 화면에서 보낸 요청이 아니에요');
    if (at === '/events') {
      const id = u.searchParams.get('sid'), me = { stop: new AbortController(), send: o => s.write(JSON.stringify(o) + '\n') };
      s.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' });
      s.flushHeaders();
      pages.set(id, me);
      s.write(JSON.stringify({ hello: 1, ai: hello(link()) }) + '\n');
      s.on('close', () => { me.stop.abort(); if (pages.get(id) === me) pages.delete(id); }); // 화면을 닫으면 AI도 멈춘다
      return;
    }
    if (at === '/ask' && post) {
      const j = await readBody(q, 200000), p = pages.get(j.sid);
      if (!p) return bad(410, '화면 연결이 끊어졌어요');
      if (j.stop) { p.stop.abort(); p.stop = new AbortController(); } // 만들다 실패했다. 아직 쓰고 있는 AI를 모두 멈춘다
      else ask(p.send, j, p.stop.signal);
      s.writeHead(204);
      return s.end();
    }
    if (at === '/stop' && post && !desk) { s.on('finish', () => setTimeout(() => process.exit(0), 50)); return json({}); }
    if (at === '/ai' && get) return json(await now());
    if (at === '/ai' && post) { // 쓸 AI를 고르거나, 키를 넣거나, 로그인 화면으로 가거나, 연결을 끊는다
      const j = await readBody(q, 5000); full.clear(); // 앞서 쓰던 계정의 한도를 새 계정에 물려주지 않는다
      try {
        if (j.do === 'login') { const go = AI.login(PORT); if (!desk) return json({ go }); desk.browse(go); return json({ wait: 1 }); } // 앱에서는 평소 쓰는 브라우저에 로그인 화면을 연다
        if (j.do === 'key') { await AI.addKey(j.key); AI.use('key'); }
        if (j.do === 'use') AI.use(j.id);
        const sure = j.do === 'drop' ? await AI.drop(j.id) : true;
        return json({ ...await now(), sure });
      } catch (e) { return json({ err: e.message }); }
    }
    if (at === '/auth/callback' && get) { // ChatGPT 로그인을 마치고 돌아오는 자리
      const tab = (...a) => { s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); s.end(BACK(...a)); };
      const to = m => { if (desk) { desk.back(m); return tab(...(m.linked ? ['로그인했어요', '이어서 만들어 주세요.'] : ['로그인하지 못했어요', '다시 시도해 주세요.'])); } s.writeHead(302, { location: '/?' + new URLSearchParams(m) }); s.end(); };
      try { const first = await AI.callback(u.searchParams); AI.use('chatgpt'); return to({ linked: first ? 'first' : 'again' }); } catch (e) { return desk && e.stray ? tab('이미 끝난 로그인이에요', '확인해 주세요.') : to({ oops: e.message }); } // 남은 탭을 새로 고침한 것이면 앱은 건드리지 않는다
    }
    if (at === '/job' && post) {
      const j = await readBody(q, 60000);
      if (j.id) { const w = jobs.get(j.id); if (w) Object.assign(w, j.now); return json({}); } // 화면이 알려 온 지금 모습
      const topic = String(j.topic || '').trim().slice(0, 3000); if (!topic) return bad(400, '주제를 입력해 주세요');
      if (!link() && ['claude', 'codex'].includes(j.ai) && ['ready', 'key'].includes((await AI.state())[j.ai])) AI.use(j.ai); // 아직 고른 AI가 없으면, 일을 맡긴 그 AI를 쓴다
      const id = randomUUID(); jobs.set(id, { topic, n: [6, 10, 15, 20].includes(j.n) ? j.n : 10, web: j.web ?? (j.own === true ? false : null), own: j.own === true, step: 'wait', done: 0 });
      return json({ id, ai: hello(link()) });
    }
    if (at === '/job' && get) {
      const w = jobs.get(u.searchParams.get('id')); if (!w) return bad(404, '없는 일');
      if (u.searchParams.has('take')) { if (w.step !== 'wait') return bad(409, '이미 가져간 일'); w.step = 'open'; } // 새로 고침을 해도 두 번 만들지 않는다
      return json(w);
    }
    if (at === '/save' && post) { // 끝난 발표자료와 그 기록을 남긴다
      const j = await readBody(q, 120_000_000), file = String(j?.name).replace(/[^\p{L}\p{N} ,.!()-]+/gu, ' ').trim().replace(/^\.+/, '').replace(/^(?=(con|prn|aux|nul|com\d|lpt\d)(\.|$))/i, '발표 ').slice(0, 60).replace(/[ .]+$/, '') || '발표자료'; // 윈도우는 con, aux 같은 이름의 파일을 만들지 못한다
      if (!j?.log || typeof j.html !== 'string') return bad(400, '저장할 내용이 없어요');
      const base = path.join(RUNS, `${new Date().toLocaleString('sv-SE').replace(/[: ]/g, '-')}-${String(j.name).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}`);
      let d = base; await mkdir(RUNS, { recursive: true });
      for (let k = 2; ; k++) try { await mkdir(d); break; } catch (e) { if (e.code !== 'EEXIST') throw e; d = `${base}-${k}`; } // 같은 초에 같은 제목이 둘 끝나도 섞이지 않게
      await writeFile(path.join(d, 'log.json'), JSON.stringify(j.log));
      await writeFile(path.join(d, 'deck.html'), j.html);
      if (typeof j.text === 'string') await writeFile(path.join(d, '내용.txt'), j.text);
      if (typeof j.ppt === 'string') await writeFile(path.join(d, file + '.pptx'), Buffer.from(j.ppt, 'base64'));
      return json({ dir: d, ppt: typeof j.ppt === 'string' ? path.join(d, file + '.pptx') : null });
    }
    if (at === '/pdf' && post && desk) { const b = await desk.pdf((await readBody(q, 120_000_000)).html); s.writeHead(200, { 'content-type': 'application/pdf' }); return s.end(b); }
    if (at === '/runs' && post) { await mkdir(RUNS, { recursive: true }); (desk?.open || browse)(RUNS); return json({}); }
    if (!get) return bad(405, '없는 기능');
    const f = path.join(WEB, path.normalize(decodeURIComponent(at === '/' ? '/index.html' : at)));
    if (!f.startsWith(WEB + path.sep)) return bad(403, '없는 파일');
    const b = await readFile(f);
    const t = TYPES[path.extname(f)] || 'application/octet-stream';
    s.writeHead(200, { 'content-type': t.startsWith('text') || t.endsWith('json') ? t + '; charset=utf-8' : t, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" }); // 다른 웹사이트가 이 화면을 제 안에 넣고 누르게 하지 못한다
    s.end(b);
  } catch (e) {
    if (!s.headersSent) bad(e.code === 'ENOENT' ? 404 : 500, e.code === 'ENOENT' ? '없는 파일' : '서버 오류');
    else s.end();
  }
});
export async function serve(d) { // 앱이 켤 때. 비어 있는 자리를 아무거나 잡는다
  desk = d; RUNS = d.runs;
  await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
  sit(server.address().port); AI.warm();
  return HOME;
}
export function quit() { for (const p of pages.values()) p.stop.abort(); AI.close(); } // 쓰고 있던 AI를 모두 멈춘다
if (!process.versions.electron) { // 폴더째 받아 켰을 때
  const show = () => { if (process.argv.includes('--open')) browse(HOME); };
  sit(Number(process.env.PORT || 4210));
  server.on('error', async e => {
    if (!['EADDRINUSE', 'EACCES'].includes(e.code)) throw e; // 윈도우는 비어 있는 자리도 다른 기능이 맡아 두면 EACCES로 막는다
    const ours = await fetch(HOME, { signal: AbortSignal.timeout(3000) }).then(r => r.text()).then(t => t.includes('<title>insane slide</title>')).catch(() => false);
    console.log(ours ? `이미 실행 중이에요: ${HOME}` : `다른 프로그램이 ${PORT}번 포트를 쓰고 있어요. 그 프로그램을 종료하거나 환경변수 PORT에 다른 번호를 넣고 실행해 주세요`);
    if (ours) show(); else process.exitCode = 1;
  }).listen(PORT, '127.0.0.1', () => {
    console.log(`insane slide: ${HOME}`);
    show();
    AI.warm();
    const L = link(); console.log(L ? `연결된 AI: ${L.name}` : '연결된 AI가 없어요. 브라우저에 열린 화면에서 연결해 주세요');
  });
}
