// AI가 쓴 HTML 조각을 안전하게 걸러 장으로 그리고, 그린 장을 재서 문제를 찾는다.
import { loadObjects, fill, apart, sizes, stage, ground } from './scene.js';
export { loadObjects };

const OK = new Set('DIV P H1 H2 H3 UL OL LI B STRONG EM SMALL SPAN BR I U SUP SUB'.split(' '));
const BAD_VAL = /javascript:|expression\(|@import|position\s*:\s*(fixed|sticky)|url\(|\/\/|\\/i; // 바깥 주소와, 글자를 숨겨 쓰는 역슬래시도 막는다

const COUNT = /(^|[^\d.,])(\d{4,})(?=(?:만|억|조)(?:\s?(?:원|명|개|곳|건|회|달러|톤|가구)|(?![가-힣]))|원|(?:명|개|곳|건|회|잔|시간|가구|채|병|그릇|권|마리|톤|달러|km|kg|kWh)(?![a-z]))/g;
const SURE = /^(?:[만억조원]|(?:명|개|곳|건|회|잔|시간|가구|채|병|그릇|권|마리|톤|달러|km|kg|kWh)(?:$|[\s.,!?)]|은|는|이|가|을|를|의|에|로|만|도|씩|까|보|입|예|였|짜|쯤|정))/;
const comma = t => t.replace(COUNT, (m, a, b, i) => /^(19|20)\d\d$/.test(b) && !SURE.test(t.slice(i + m.length)) ? m : a + (+b).toLocaleString('en-US')); // 5299만원은 5,299만원으로. 2026개봉작처럼 해일 수 있는 수는 그대로 둔다
const tie = t => t.replace(/(?<![^\s“‘"'(])(수|옆|더|안|못|잘|꼭|다|또|왜|첫|한|두|세|네|몇|각|새|온|옛|큰|긴|빈|먼|이|그|저|내|제|할|쓸|볼|살|될|쓴|본) (?=[가-힣])/g, '$1\u00a0'); // 한 글자 낱말이 줄 끝에 혼자 남지 않게 뒷말과 붙인다
export function clean(html) { // 허락한 태그와 속성만 남긴다
  const t = document.createElement('template');
  t.innerHTML = html.replace(/<\/?$/, '');
  for (const e of [...t.content.querySelectorAll('*')]) {
    if (!OK.has(e.tagName.toUpperCase())) { e.remove(); continue; }
    for (const a of [...e.attributes]) if (!/^(class|style|data-(e|s|m|n|on))$/.test(a.name) || BAD_VAL.test(a.value)) e.removeAttribute(a.name);
  }
  for (const e of t.content.querySelectorAll('.ppl')) {
    const n = Math.min(12, Math.max(1, +e.dataset.n || 10)), on = Math.min(n, +e.dataset.on || 0), who = String(e.dataset.e || '🧑').replace(/["<>&]/g, '');
    e.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}" data-e="${who}"></i>`).join(''); e.style.setProperty('--c', n > 5 ? Math.ceil(n / 2) : n);
    const b = document.createElement('b'); b.innerHTML = `${on}<small>/ ${n}</small>`; e.parentElement?.querySelector('.key')?.prepend(b); // 큰 숫자는 프로그램이 붙인다
  }
  const w = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = comma(n.data); n.data = n.parentElement?.closest('h1') ? t : tie(t); }
  for (const e of t.content.querySelectorAll('.bx b,.bar em')) { const a = e.firstChild; if (a?.nodeType === 3 && /^\s*\d{4,}\s*$/.test(a.data) && !/^\s*년/.test(a.nextSibling?.textContent || '')) a.data = (+a.data).toLocaleString('en-US'); } // 단위를 <small>로 따로 쓴 숫자
  apart(t.content); for (const e of t.content.querySelectorAll('i[data-e]')) if (!e.closest('.stage')) fill(e);
  return t.content;
}

function fit(s) { // 조금 넘치는 글은 AI를 다시 부르지 않고 글자 크기를 줄여 맞춘다
  const h = s.querySelector('h1'), b = [...s.querySelectorAll('.bx b')];
  if (h && h.offsetHeight) {
    const want = h.querySelectorAll('br').length + 1, f0 = parseFloat(getComputedStyle(h).fontSize);
    const g = document.createRange(), lim = { 'k-cover': 1085, 'k-end': 1075 }[[...s.classList].find(c => /^k-/.test(c))]; g.selectNodeContents(h);
    const k = s.getBoundingClientRect(), right = () => Math.max(...[...g.getClientRects()].map(q => (q.right - k.left) / (k.width / 1920 || 1)));
    if (lim && right() > lim) h.style.fontSize = `${Math.max(f0 * .72, f0 * (lim - 110) / (right() - 110))}px`;
    else for (let f = f0; f > f0 * .74 && Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) > want; f -= f0 * .04) h.style.fontSize = f - f0 * .04 + 'px';
  }
  if (b.length) {
    const k = Math.min(1, ...b.map(e => (e.parentElement.clientWidth - (e.closest('.nums') ? 110 : 84)) / e.scrollWidth));
    const f = parseFloat(getComputedStyle(b[0]).fontSize); if (k < 1) for (const e of b) e.style.fontSize = `${Math.max(.45, k) * f}px`;
  }
  const w = [...s.querySelectorAll('.bx span')], tall = Math.max(0, ...w.map(e => e.offsetHeight)); for (const e of w) e.style.minHeight = tall + 'px'; // 두 줄이 된 이름이 있어도 숫자 높이는 나란히
  const q = s.querySelector('.chips'); if (q) for (let f = 40; f > 31 && q.offsetWidth > 1010; f -= 2) for (const e of q.children) e.style.fontSize = f + 'px';
  const r = [...s.querySelectorAll('.bar em')]; // 막대 옆 숫자가 길면 모두 함께 줄인다
  for (let f = 72; f >= 44 && r.some(e => e.parentElement.scrollWidth > e.parentElement.clientWidth + 1); f -= 4) for (const e of r) e.style.fontSize = f + 'px';
  const c = s.querySelector('.chat'); // 말풍선이 많거나 길면 조금 작게
  if (c) for (let f = 44; f >= 37 && c.scrollHeight > c.clientHeight + 2; f--) { c.style.gap = '16px'; for (const e of c.querySelectorAll('p')) { e.style.fontSize = f + 'px'; e.style.paddingBlock = '20px 24px'; } }
  for (const e of s.querySelectorAll('.card p,.step p,.pt p,.vs li,.chk,.card h3,.step h3,.bar b')) {
    const p = e.closest('.card,.step,.pt,.vs,.chk,.bar'), f0 = parseFloat(getComputedStyle(e).fontSize);
    for (let f = f0; f > f0 * .84 && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2); f -= f0 * .05) e.style.fontSize = f - f0 * .05 + 'px';
  }
}
const BIG = { cover: [984, 1884, 1080, 1050], state: [950, 1866, 930, 830], end: [1100, 1884, 1070, 1000] }; // [왼쪽, 오른쪽, 제목이 이 선을 넘으면 그림은 제목 아래로 내려간다, 무대의 가장 큰 높이]
function place(s, kind, no) { // 글이 앉은 자리를 보고 무대를 펼친다. 바탕의 큰 무늬를 둘 자리를 돌려준다
  const st = s.querySelector('.stage'), hd = s.querySelector('.head'), h1 = s.querySelector('h1'); if (!st) return null;
  let [l, r, line, high] = BIG[kind] || [70, 730, 0, 520], top = 30;
  if (kind === 'chat') top = hd ? hd.offsetTop + hd.offsetHeight + 26 : 500;
  else if (h1) {
    const g = document.createRange(); g.selectNodeContents(h1);
    const k = s.getBoundingClientRect(), z = k.width / 1920 || 1, wide = [...g.getClientRects()].map(q => [(q.right - k.left) / z, (q.bottom - k.top) / z]).filter(q => q[0] > line);
    if (wide.length) top = Math.max(...wide.map(q => q[1])) + (kind === 'cover' ? -20 : 4);
    const c = s.querySelector('.chips'); if (c) l = Math.max(l, Math.min(c.offsetLeft + c.offsetWidth + 24, 1300));
  }
  top = Math.max(top, 1080 - high); if (1080 - top < 250) { st.remove(); s.dataset.cut = 1; return null; }
  st.style.cssText = `left:${l}px;top:${top}px;width:${r - l}px;height:${1080 - top}px`;
  const o = s.getBoundingClientRect(), z = o.width / 1920 || 1, g = document.createRange(), keep = [...s.querySelectorAll('.head h1,.head p,.chips>span')].flatMap(e => { g.selectNodeContents(e); return [...g.getClientRects()]; }).map(q => [(q.left - o.left) / z - l, (q.top - o.top) / z - top, (q.right - o.left) / z - l, (q.bottom - o.top) / z - top]);
  stage(st, no, keep);
  const H = 1080 - top, W = r - l; return [l + W / 2, top + H * (H > W * .8 ? .46 : .54), Math.min(W * .45, H * .47)];
}
const foreignSrc = t => !/[가-힣]/.test(t);
export function paint(box, m) { // m: {html, no, kind, tone, theme, title, src}. src: 이 장에 쓴 자료의 출처
  const s = document.createElement('section'), h = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b');
  s.className = `slide th-${m.theme} t-${m.tone} k-${m.kind}`;
  h.className = 'hd';
  a.textContent = m.kind === 'cover' ? '' : comma(m.title);
  b.textContent = String(m.no).padStart(2, '0');
  h.append(b, a);
  s.append(clean(m.html), h);
  if (m.src?.length) { // 출처는 AI가 쓰지 않고 프로그램이 붙인다
    const c = document.createElement('div'); c.className = 'src'; c.append(foreignSrc(m.title) ? 'Source: ' : '출처: ');
    m.src.filter((x, i, a) => a.findIndex(y => y.s === x.s && y.d === x.d) === i).slice(0, 4).forEach((x, i) => { const l = document.createElement('a'); l.textContent = x.s + (x.d ? ` ${x.d}` : ''); if (/^https?:/.test(x.u)) { l.href = x.u; l.target = '_blank'; l.rel = 'noopener noreferrer'; } c.append(i ? ', ' : '', l); });
    s.append(c);
  }
  box.replaceChildren(s);
  fit(s);
  const big = place(s, m.kind, m.no); if (m.kind !== 'chat') s.prepend(ground(m.theme, big));
  sizes(s);
  return s;
}
export const strip = t => t.replace(/^\s*```\w*\s*/, '').replace(/```\s*$/, '').replace(/<\/?section[^>]*>/g, '').trimStart();

const NEED = { cover: ['.stage i', 1, '장면(stage)의 그림'], state: ['.stage i', 1, '장면(stage)의 그림'], chat: ['.chat p', 3, '말풍선'], cards: ['.card', 2, '카드'], steps: ['.step', 3, '칸'], versus: ['.vs', 2, '견줄 두 칸'], sum: ['.bx', 3, '상자'], nums: ['.bx', 2, '상자'], bars: ['.bar', 2, '막대'], line: ['.pt', 3, '칸'], people: ['.ppl i', 2, '사람 그림'], draw: ['.flow .nd i', 2, '물건 그림'], check: ['.chk', 3, '줄'], end: ['.chips span', 2, '짧은 말'] };
const UNIT = { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3 }, PART = /(\d+(?:\.\d+)?)\s*(억|천만|백만|십만|만|천)?/g;
const num = t => { // "1억 5000만"은 1억 5000만으로, "3%"는 0.03으로 읽는다
  const m = [...t.replace(/,/g, '').matchAll(PART)], last = m.findIndex(x => !UNIT[x[2]]), use = last < 0 ? m : m.slice(0, last + 1);
  return m.length ? use.reduce((v, x) => v + x[1] * (UNIT[x[2]] || 1), 0) * (/%|퍼센트/.test(t) ? .01 : 1) * (/[-−–]\s*\d/.test(t) ? -1 : 1) : NaN;
};
const many = t => { const m = [...t.replace(/,/g, '').matchAll(PART)]; return m.length > 1 && m.slice(0, -1).some(x => !UNIT[x[2]]); };
export const unsaid = (title, boxes) => { // 제목에는 '20분'이라 써 놓고 셈에는 20분이 없는 것. 단위가 같은 숫자만 견준다
  const have = boxes.map(b => [num(b), b.replace(/[\d.,\s약억만천+−–-]/g, '')]), t = title.replace(/\d+\s*시간\s*\d+\s*분/g, ' '); // 2시간 30분은 150분과 같은 말이라 견주지 않는다
  for (const m of t.matchAll(/((?:\d[\d,.]*\s?[억만천]*\s?)+)([가-힣%A-Za-z]+)(?=(.{0,6}))/g)) {
    const v = num(m[1] + m[2]) + (/^\s*반/.test(m[3]) ? .5 : 0);
    if (have.some(([, u]) => u && m[2].startsWith(u)) && !have.some(([x]) => Math.abs(x - v) < 1e-6) && !/넘|이상|가까|남짓|거의/.test(m[2] + m[3])) return (m[1] + have.find(([, u]) => u && m[2].startsWith(u))[1]).trim();
  }
  return '';
};
export function inspect(s, kind) { // 1920×1080 그대로 띄운 장을 잰다. 고칠 수 있게 사람 말로 적어 돌려준다
  const out = [], R = e => e.getBoundingClientRect(), O = R(s), cut = t => t.replace(/\s+/g, ' ').trim().slice(0, 22);
  const need = NEED[kind];
  if (s.dataset.cut) out.push('글이 길어 그림을 놓을 자리가 없다. 글을 줄인다');
  else if (need && s.querySelectorAll(need[0]).length < need[1]) out.push(`쓰는 법대로 쓰지 않았다. ${need[2]}이 모자라다`);
  const boxes = [], w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, p = n.parentElement;
    if (!n.textContent.trim()) continue;
    if (p.closest('.stage')) continue; // 무대의 글자(VS)는 프로그램이 놓는다
    const r = document.createRange(); r.selectNodeContents(n);
    for (const q of r.getClientRects()) {
      if (q.width < 2 || q.height < 2) continue;
      const pad = q.height * .17;
      boxes.push({ n, p, t: cut(n.textContent), x: q.left - O.left, y: q.top - O.top + pad, r: q.right - O.left, b: q.bottom - O.top - pad });
    }
  }
  for (const b of boxes) if (b.x < 70 || b.r > 1856 || b.y < 40 || b.b > 1046) out.push(`글자가 화면 끝에 닿거나 넘친다: "${b.t}"`);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const A = boxes[i], B = boxes[j];
    if (A.n !== B.n && Math.min(A.r, B.r) - Math.max(A.x, B.x) > 6 && Math.min(A.b, B.b) - Math.max(A.y, B.y) > 6) out.push(`글자끼리 겹친다: "${A.t}"와 "${B.t}"`);
  }
  const head = s.querySelector('.head'), viz = s.querySelector('.viz'), h1 = s.querySelector('h1');
  if (!h1) out.push('제목(h1)이 없다');
  else {
    const lines = Math.round(R(h1).height / parseFloat(getComputedStyle(h1).lineHeight)), br = h1.querySelectorAll('br').length + 1;
    const lim = { cover: 3, state: 3, chat: 3, end: 3 }[kind] || 2;
    if (br > lim) out.push(`제목이 ${br}줄이다. ${lim}줄까지`);
    else if (lines > br) out.push(`제목 한 줄이 너무 길어 엉뚱한 데서 줄이 바뀐다(${br}줄로 썼는데 ${lines}줄). 줄마다 짧게`);
  }
  if (head && viz && kind !== 'chat' && R(head).bottom > R(viz).top - 6) out.push('제목과 설명이 길어 아래 내용과 겹친다. 줄 수를 줄인다');
  if (kind === 'chat' && head && R(head).bottom - O.top > 1000) out.push('왼쪽 글이 너무 길다');
  if (viz) {
    const v = R(viz);
    for (const e of viz.querySelectorAll('*')) {
      if (e.closest('i')) continue; // 그림은 일부러 칸 밖으로 조금 나온다
      const q = R(e), o = Math.max(v.left - q.left, q.right - v.right, v.top - q.top, q.bottom - v.bottom);
      if ((q.width > 1 || q.height > 1) && o > 16) { out.push(`내용이 자리를 ${Math.round(o)}만큼 넘친다: "${cut(e.textContent) || e.tagName.toLowerCase()}". 글을 줄인다`); break; }
    }
  }
  for (const e of s.querySelectorAll('.card,.step,.vs,.pt,.chk,.chips,.key,.nd,.flow>u')) if (e.scrollWidth > e.clientWidth + 3 || e.scrollHeight > e.clientHeight + 3) out.push(`칸 안 글이 넘친다: "${cut(e.textContent)}". 글을 줄인다`);
  for (const e of s.querySelectorAll('.bx')) { const b = e.querySelector('b'); if (b && R(b).width > R(e).width - 24) out.push(`계산 상자의 숫자가 상자보다 넓다: "${cut(b.textContent)}". 더 짧은 숫자나 단위로`); const t = e.querySelector('span'); if (t && t.scrollWidth > e.clientWidth - 16) out.push(`계산 상자의 이름이 상자보다 길다: "${cut(t.textContent)}". 짧게 줄인다`); }
  const pics = [...s.querySelectorAll('i[data-e]>img')].map(e => ({ e, q: R(e) })); // 그림이 글자를 가리는지. 그림 둘레의 빈 곳은 빼고 잰다
  for (const b of boxes) for (const { e, q } of pics) {
    const x = Math.min(b.r + O.left, q.right - q.width * .14) - Math.max(b.x + O.left, q.left + q.width * .14), y = Math.min(b.b + O.top, q.bottom - q.height * .14) - Math.max(b.y + O.top, q.top + q.height * .14);
    if (x > 8 && y > 6) { out.push(`글이 길어 그림과 겹친다: "${b.t}". ${e.closest('.stage') ? '제목 줄을 더 짧게 나눈다' : '글을 줄인다'}`); break; }
  }
  const same = [...s.querySelectorAll('.viz:not(.chat,.people) i[data-e],.chips i[data-e]')].map(e => e.querySelector('img')?.src).filter(Boolean);
  if (new Set(same).size < same.length) out.push('같은 그림을 두 번 썼다. 칸마다 다른 이모지로 바꾼다');
  if (!s.dataset.cut) for (const [box, n] of [['.card', 0], ['.step', 0], ['.vs', 0], ['.pt', 0], ['.nd', 0]]) if ([...s.querySelectorAll(box)].filter(e => !e.querySelector('i[data-e]')).length > n) { out.push('그림이 빠진 칸이 있다. 칸마다 data-e에 다른 이모지를 하나씩 적는다'); break; }
  if (kind === 'sum') { // 셈이 맞는지. 분과 시간처럼 단위를 바꾼 것은 봐준다
    const v = [], op = [];
    for (const e of s.querySelectorAll('.sum>*')) if (e.matches('.bx')) v.push(num(e.querySelector('b')?.textContent || '')); else op.push(e.textContent.trim());
    if (v.length > 2 && !v.some(isNaN) && op.length === v.length - 1) {
      const terms = [v[0]]; // 곱셈과 나눗셈을 먼저 한다
      for (let i = 1; i < v.length - 1; i++) {
        const o = op[i - 1];
        if (/[×xX*]/.test(o)) terms.push(terms.pop() * v[i]); else if (/[÷/]/.test(o)) terms.push(terms.pop() / v[i]); else terms.push(/[−–-]/.test(o) ? -v[i] : v[i]);
      }
      const a = terms.reduce((x, y) => x + y, 0), r = a / v.at(-1), unit = [...s.querySelectorAll('.bx b')].map(e => e.textContent.replace(/[\d.,\s약억만천+−–-]/g, ''));
      const plain = op.every(o => /[+＋−–-]/.test(o)) && unit.every(u => u === unit[0]); // 같은 단위끼리 더하고 뺀 것은 바꿔 셀 단위가 없다
      if (v.at(-1) === 0 ? Math.abs(a) > .5 : !(plain ? [1] : [1, 60, 1 / 60, 3600, 1 / 3600, 24, 1 / 24, 8, 1 / 8, 480, 1440, 7, 12, 1000, 1e4, 1e-4, 100, .01]).some(k => Math.abs(r / k - 1) < .012) && !(op.some(o => /[÷/]/.test(o)) && v.at(-1) > 4 && v.at(-1) % 1 === 0 && Math.abs(a - v.at(-1)) < 1)) out.push(`셈이 맞지 않는다. 왼쪽을 셈하면 ${Math.round(a * 100) / 100}인데 답은 ${v.at(-1)}이다`);
    } else out.push('계산 상자마다 숫자가 하나씩 있어야 한다');
    if ([...s.querySelectorAll('.bx b')].some(e => many(e.textContent))) out.push('계산 상자 하나에 숫자가 여러 개다. 하나만 쓴다');
    const miss = unsaid(h1?.textContent || '', [...s.querySelectorAll('.bx b')].map(e => e.textContent));
    if (miss) out.push(`제목의 '${miss}'에 맞는 계산 상자가 없다. 제목에는 답이나 계산 상자에 있는 숫자를 쓴다`);
  }
  if (kind === 'bars') {
    const v = [...s.querySelectorAll('.bar')].map(e => ({ n: num(e.querySelector('em')?.textContent || ''), u: (e.querySelector('em')?.textContent || '').replace(/[\d.,\s약억만천]/g, ''), v: parseFloat(e.querySelector('u')?.style.getPropertyValue('--v')) }));
    const units = [...new Set(v.map(x => x.u).filter(Boolean))];
    if (units.length > 1 && !units.every(u => /^(초|분|시간|시간분|일|주|주일|개월|달|년)$/.test(u))) out.push(`막대마다 단위가 다르다(${units.slice(0, 3).join(', ')}). 단위가 같은 숫자끼리만 막대로 견주고 나머지는 뺀다`);
    else if (v.length && !v.some(x => isNaN(x.n) || isNaN(x.v)) && v.every(x => x.u === v[0].u)) {
      const mn = Math.max(...v.map(x => x.n)), mv = Math.max(...v.map(x => x.v));
      if (v.some(x => Math.abs(x.v / mv - x.n / mn) > .07)) out.push('막대 길이(--v)가 숫자 비율과 다르다');
    }
  }
  return [...new Set(out)].slice(0, 6);
}

export const dull = (s, kind) => { // 틀리지는 않았지만 아쉬운 것. 1+1=2처럼 듣지 않아도 아는 셈, 큰 숫자 자리에 들어간 낱말
  const b = [...s.querySelectorAll('.bx b')].map(e => e.textContent);
  if (kind === 'nums') return b.some(t => !/\d/.test(t)) ? ['큰 숫자 자리에 낱말이 들어갔다. 자료에 적힌 숫자로 바꾼다'] : [];
  if (kind !== 'sum') return [];
  return b.length > 2 && b.every(t => num(t) < 10 && !/[만억천조%]/.test(t)) ? ['셈이 뻔하다. 답을 듣고 놀랄 만한 셈으로 바꾼다. 하루치를 1년치로, 한 사람 몫을 여러 사람 몫으로 불린다'] : [];
};

const MIX = /\d[\d,.]*\s?[억만](?:\s?\d[\d,]*만?)+/g; // 95만3,040처럼 끊어 쓴 숫자. 953,040과 같은 것으로 본다
export function strangers(s, facts, more) { // 찾은 자료나 붙여 넣은 글(more)에 없는 숫자. 지어낸 것이거나 잘못 옮긴 것이다
  const digits = t => [...t.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map(m => [m[0], m.input.slice(m.index + m[0].length, m.index + m[0].length + 3)]);
  const src = facts.map(f => `${f.d} ${f.t} ${f.s}`).join(' ') + ' ' + more, have = new Set([...digits(src).map(x => x[0]), ...(src.match(MIX) || []).map(x => String(num(x)))]);
  const mix = []; // 끊어 쓴 숫자는 통째로 견준다. 95만과 5,000이 따로 있다고 95만 5,000이 있는 것은 아니다
  const text = [...s.querySelectorAll('h1,h2,h3,p,li,b,strong,span,small,em,u,.chk')].filter(e => !e.closest('.hd,.src')).map(e => [...e.childNodes].filter(n => n.nodeType === 3 || /^(EM|SMALL|STRONG|U|I)$/i.test(n.nodeName)).map(n => n.textContent).join('')).join(' \n').replace(MIX, x => { if (!have.has(String(num(x)))) mix.push(x.trim()); return ' '; });
  const bad = [...mix, ...digits(text).filter(([v, next]) => !have.has(v) && (+v >= 10 || /^\s?(%|명|원|조|억|만|배|곳|건|개|년|월|일|퍼|p)/.test(next)) && !/^\s?(가지|번째|단계|장|줄|번)/.test(next)).map(x => x[0])];
  return [...new Set(bad)].slice(0, 3).map(v => `자료에 없는 숫자다: ${v}. 자료에 적힌 숫자만 그대로 쓴다`);
}
