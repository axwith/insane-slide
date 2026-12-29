// 한 줄로 시키기. Claude Code나 Codex 같은 AI가 부르거나, 터미널에서 직접 쓴다.
// 브라우저가 열려 만드는 과정이 보이고, 완성되면 PPT 파일의 위치를 알려 준다.
//   node slide.mjs "주제"                    열 장. 검색은 주제를 보고 알아서 켠다
//   node slide.mjs "주제" --n 6 --search     장 수(6, 10, 15, 20)와 검색(--search, --no-search)
//   node slide.mjs --file 원고.txt           주제 대신 발표할 글(3,000자까지)
//   node slide.mjs                           주제를 쓰는 화면만 연다
//   node slide.mjs --last                    마지막에 만든 것이 어디 있는지 본다
//   node slide.mjs --check                   쓸 준비가 됐는지 본다
//   node slide.mjs --stop                    프로그램을 끈다
// 끝난 값: 0 완성, 1 실패, 2 사람이 해야 할 일이 있음
import { spawn } from 'node:child_process';
import { openSync, mkdirSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { browse } from './open.mjs';
import { HOME as KEEP } from './store.mjs';

const bye = (code, ...m) => { if (m.length) console.log(...m); process.exit(code); };
if (!import.meta.dirname) bye(2, 'Node.js 버전이 낮아요. https://nodejs.org 에서 최신 버전을 설치해 주세요');
const E = process.env, PORT = Number(E.PORT || 4210), URL0 = `http://127.0.0.1:${PORT}`, H = { headers: { 'x-agent': '1' } }, rest = ms => new Promise(ok => setTimeout(ok, ms));
const a = process.argv.slice(2), has = f => a.includes(f), val = f => a[a.indexOf(f) + 1];
if (E.CODEX_SANDBOX_NETWORK_DISABLED) bye(2, '샌드박스 안에서는 인터넷과 브라우저를 쓸 수 없어요. 샌드박스 밖에서 실행할 권한을 받아 같은 명령을 다시 실행해 주세요. 그럴 수 없다면 이 폴더의 "맥에서 켜기"(윈도우는 "윈도우에서 켜기")를 더블클릭하고 화면에 주제를 입력하면 돼요');
const up = () => fetch(URL0 + '/ai', { ...H, signal: AbortSignal.timeout(15000) }).then(r => r.ok ? r.json() : null).catch(() => null);

if (has('--stop')) { const r = await fetch(URL0 + '/stop', { method: 'POST', ...H }).catch(() => null); bye(0, r?.ok ? '종료했어요' : '실행 중이 아니에요'); }
if (has('--check')) {
  const s = await up(), on = !!s, t = s || await (await import('./ai.mjs')).state(), say = { ready: '사용할 수 있음', key: '설정된 API 키로 사용할 수 있음', out: '로그인 필요', none: '설치되지 않음' };
  console.log(`Node.js ${process.version}`); console.log(on ? `실행 중: ${URL0}` : '실행 중이 아니에요. 주제를 입력하면 자동으로 실행돼요');
  console.log(`Claude Code: ${say[t.claude]}`); console.log(`Codex: ${say[t.codex]}`); console.log(`ChatGPT: ${t.chatgpt === 'ready' ? '사용할 수 있음' : '로그인 필요'}`); console.log(`API 키: ${t.key || '없음'}`);
  bye(0, `사용 중인 AI: ${{ claude: 'Claude Code', codex: 'Codex', chatgpt: 'ChatGPT', key: `${t.key} API 키`, mine: t.mine }[t.use] || '없음. 화면의 설정에서 연결하거나, 지금 명령을 실행한 AI를 그대로 써요'}`);
}

if (has('--last')) {
  const R = path.join(import.meta.dirname, 'runs'), d = existsSync(R) && readdirSync(R).filter(x => /^\d{4}-/.test(x)).sort().pop(); if (!d) bye(1, '아직 만든 발표자료가 없어요');
  const ppt = readdirSync(path.join(R, d)).find(x => x.endsWith('.pptx')); console.log(ppt ? `PPT: ${path.join(R, d, ppt)}` : 'PPT 파일이 없어요'); bye(ppt ? 0 : 1, `텍스트: ${path.join(R, d, '내용.txt')}`);
}

let topic = a.find((x, i) => !x.startsWith('--') && !['--n', '--file'].includes(a[i - 1])) || '';
if (has('--file')) { try { topic = readFileSync(val('--file'), 'utf8'); } catch { bye(1, `원고 파일을 열지 못했어요: ${val('--file')}`); } if (topic.trim().length > 3000) bye(1, `원고가 ${topic.trim().length}자예요. 3,000자까지 넣을 수 있으니 줄여서 다시 실행해 주세요`); }
const n = has('--n') ? Number(val('--n')) : 10;
if (![6, 10, 15, 20].includes(n)) bye(1, '슬라이드 수는 6, 10, 15, 20 중에서 골라 주세요');

if (!await up()) { // 꺼져 있으면 켠다. 이 명령이 끝나도 남아 있다가, 화면을 모두 닫으면 15분 뒤에 저절로 꺼진다
  mkdirSync(KEEP, { recursive: true, mode: 0o700 }); const log = openSync(path.join(KEEP, 'server.log'), 'w', 0o600);
  spawn(process.execPath, [path.join(import.meta.dirname, 'server.mjs')], { detached: true, stdio: ['ignore', log, log], env: { ...E, INSANE_SLIDE_IDLE: '1' }, windowsHide: true }).unref();
  let ok = false; for (let k = 0; k < 60 && !ok; k++) { await rest(250); ok = !!await up(); }
  if (!ok) bye(1, `실행하지 못했어요. 자세한 내용은 ${path.join(KEEP, 'server.log')} 에 있어요\n${readFileSync(path.join(KEEP, 'server.log'), 'utf8').slice(0, 600)}`);
}
if (!topic.trim()) bye(...await browse(URL0) ? [0, `화면을 열었어요: ${URL0}`] : [2]);
const from = E.CLAUDECODE ? 'claude' : Object.keys(E).some(k => /^CODEX_(THREAD|SANDBOX|CI)/.test(k)) ? 'codex' : null; // 어느 AI가 불렀나
const r = await fetch(URL0 + '/job', { method: 'POST', ...H, body: JSON.stringify({ topic, n, web: has('--search') ? true : has('--no-search') ? false : null, own: has('--file'), ai: from }) });
if (!r.ok) bye(1, `요청을 보내지 못했어요: ${await r.text()}`);
const { id, ai } = await r.json(), page = `${URL0}/?job=${id}`;
await browse(page);
if (!ai) bye(2, `연결된 AI가 없어요. 브라우저에 열린 설정에서 AI를 연결하면 바로 이어서 만들어요: ${page}\n완성된 파일은 node slide.mjs --last 로 찾을 수 있어요`);
console.log(`브라우저에서 만드는 과정을 볼 수 있어요: ${page}`);
let was = '', miss = 0; const t0 = Date.now();
for (;;) {
  await rest(500);
  const w = await fetch(`${URL0}/job?id=${id}`, H).then(r => r.ok ? r.json() : null).catch(() => null), secs = (Date.now() - t0) / 1000;
  if (!w) { if (++miss > 5) bye(1, 'insane slide가 종료됐어요. 다시 실행해 주세요'); continue; }
  miss = 0;
  const now = w.step === 'make' ? w.title ? `"${w.title}" ${w.done}/${w.n}장` : `자료 ${w.facts}건을 찾았어요` : '';
  if (now && now !== was && (w.done % 5 === 0 || !was.includes('장'))) console.log(was = now);
  if (w.step === 'done') {
    console.log(`완성했어요. ${w.n}장, ${w.secs}초`);
    if (!w.dir) bye(1, '파일을 저장하지 못했어요. 브라우저에서 PPT 다운로드를 눌러 주세요');
    console.log(w.ppt ? `PPT: ${w.ppt}` : 'PPT로 바꾸지 못했어요. 브라우저에서 PDF 저장을 눌러 주세요'); console.log(`텍스트: ${path.join(w.dir, '내용.txt')}`);
    for (const [no, why] of w.left || []) console.log(`확인이 필요한 슬라이드 ${no}번: ${String(why[0]).slice(0, 80)}`);
    bye(w.ppt ? 0 : 1);
  }
  if (w.step === 'fail') bye(1, `만들지 못했어요: ${w.msg}`);
  if (w.step === 'wait' && secs > 25) bye(2, `브라우저가 열리지 않았어요. 이 주소를 직접 열어 주세요: ${page}`);
  if (secs > 420) bye(1, '7분이 지나도 끝나지 않아 기다리기를 멈췄어요. 브라우저 화면을 확인해 주세요');
}
