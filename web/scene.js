// 슬라이드의 그림. AI는 이모지로 무엇을 놓을지만 고르고, 어디에 얼마나 크게 놓을지는 여기서 정한다.
// 이모지마다 같은 뜻의 입체 그림이 있다(obj 폴더, 마이크로소프트가 MIT로 공개한 Fluent Emoji를 키운 것).
export const OBJ = { at: 'obj/', list: {} };
export async function loadObjects() { OBJ.list = await (await fetch(OBJ.at + 'index.json')).json(); } // 이름: [폭, 높이, 낱말, 윤곽]. 윤곽은 가로세로 16칸 가운데 그림이 있는 칸을 한 줄에 16진수 네 글자로 적은 것이다

const SAME = { '1f32b': '2601', '1f464': '1f9d1', '1f465': '1f9d1', '1fac2': '1f917', '1f5e3': '1f4e2', '1f445': '1f60b', // 그림자처럼 까만 사람 그림은 어두운 바탕에서 안 보이고, 혀만 있는 그림은 무엇인지 알기 어렵다
  '1f9d1-200d-1f91d-200d-1f9d1': '1f917', '1f46b': '1f917', '1f46c': '1f917', '1f46d': '1f917', '1f46a': '1f3e1', '1f491': '1f49e', '1f48f': '1f49e', '1f501': '1f504', '1f503': '1f504', '1f500': '1f504', '1f502': '1f504', '1f6b0': '1f4a7', '1f6a9': '1f3c1', '1f6ae': '1f5d1', '1f505': '1f506', '1f53a': '1f4c8', '1f53c': '1f4c8', '1f53b': '1f4c9', '1f53d': '1f4c9', '1f51d': '1f3c6', '1f4db': '1faaa', '1f4f4': '1f4f1', '1f4f3': '1f4f1', '1f522': '1f9ee' }; // 여기부터는 입체 그림이 없어서 가까운 뜻으로 잇는 것(손잡은 사람, 되풀이, 수돗물, 깃발 같은 것)
const BODY = { '1f431': '1f408', '1f436': '1f415', '1f42d': '1f401', '1f430': '1f407', '1f434': '1f40e', '1f42e': '1f404', '1f437': '1f416', '1f42f': '1f405', '1f435': '1f412', '1f432': '1f409' }; // 크게 세울 때는 얼굴만 있는 동물보다 몸까지 있는 것이 낫다
const HEAD = /^(1f46[6-9]|1f47[13-6]|1f9d[1-4](-200d-1f9b[0-3])?|1f385|1f936|1f9d1-200d-1f384)$/; // 머리만 있는 사람. 바닥에 세우지 않고 동그란 액자에 넣는다
const HALF = /^(1f9d1-200d-(1f3a8|1f680|1f373|1f3ed|1f692|1f33e|2695|2696|1f527|1f4bc|1f37c|2708|1f52c|1f3a4|1f393|1f3eb|1f4bb)|1f931|1f477|1f575|1f482|1f977|1f647|1f9cf|1f9dd|1f64[5-7]|1f64[bde]|1f9de|1f48[167]|1f9d[569b]|1f935|1f939|1f937|1f9b[89]|1fac[345]|1f47[028]|1f9df|1f46e|1f930|1f934|1f9cc)$/; // 허리에서 잘린 사람. 화면이나 칸의 바닥에서 올라오게 하거나 액자에 넣는다
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
export function keyOf(t) { // 이모지 하나를 그림 이름으로 바꾼다. 똑같은 것이 없으면 가까운 것을 찾고, 그것도 없으면 null
  const s = String(t || '').trim(), L = OBJ.list;
  for (const g of seg ? [...seg.segment(s)].map(x => x.segment) : [s]) {
    const c = [...g].map(x => x.codePointAt(0)).filter(x => x !== 0xfe0f && !(x >= 0x1f3fb && x <= 0x1f3ff)).map(x => x.toString(16));
    for (let n = c.length; n > 0; n--) { const k = c.slice(0, n).join('-').replace(/(-200d)+$/, ''), q = SAME[k] || (/^1f5(5.|6[0-7])$/.test(k) ? '23f0' : /-200d-1f46[67]$/.test(k) ? '1f3e1' : k); if (L[q]) return q; } // 1f550~1f567은 시각마다 다른 시계, 아이로 끝나는 것은 가족이다
  }
  const w = s.toLowerCase().split(/[^a-z]+/).filter(x => x.length > 2); let best = null, top = 0; // 이모지 대신 영어 낱말로 적었다
  if (w.length) for (const [k, [, , words]] of Object.entries(L)) { const n = w.filter(x => words.split(' ').includes(x)).length - words.length / 1000; if (n > top) { top = n; best = k; } }
  return best;
}
const TWIN = { '1f9d1': '🧑‍🦱', '1f468': '🧑‍🦱', '1f466': '🧒' }; // 🧑, 👨, 👦는 작게 보면 한 사람 같다
export function apart(root) { // 닮은 얼굴 둘이 한 장에 나오면 뒤에 나온 사람의 머리 모양을 바꾼다
  let first; for (const e of root.querySelectorAll('i[data-e]')) { const k = keyOf(e.dataset.e); if (!Object.hasOwn(TWIN, k) || e.closest('.ppl')) continue; first ??= k; if (k !== first) e.dataset.e = TWIN[k]; }
}
const pic = k => { const m = document.createElement('img'); [m.width, m.height] = OBJ.list[k]; m.src = `${OBJ.at}${k}.webp`; m.alt = ''; m.draggable = false; m.decoding = 'sync'; return m; };
export function fill(e) { // <i data-e="🐈">에 그림을 넣는다
  const k = keyOf(e.dataset.e); if (!k) { e.remove(); return null; }
  e.replaceChildren(pic(k)); if (HEAD.test(k) || HALF.test(k)) e.classList.add('who', HALF.test(k) ? 'half' : 'face'); return k;
}
const BOARD = '1f9d1-200d-1f3eb'; // 칠판 앞에 선 선생님. 네모난 칠판이 액자 밖으로 나오지 않게 동그랗게 오린다
const lid = (w, cx, cy, r, k) => { const [a, b, x, y, R] = [cx - r, cx + r, w + 20, cy, r].map(v => v.toFixed(1)); return k === BOARD ? `path("M${a} ${y}A${R} ${R} 0 0 1 ${b} ${y}A${R} ${R} 0 0 1 ${a} ${y}Z")` : `path("M-20 -400H${x}V${y}L${b} ${y}A${R} ${R} 0 0 1 ${a} ${y}L-20 ${y}Z")`; }; // 액자 아래쪽 반원 밖은 자르고, 머리는 액자 위로 나와도 된다
export function sizes(s) { // 칸에 꽉 차게 크기를 적어 둔다. 그림이 아직 안 왔어도 자리가 정해진다
  for (const m of s.querySelectorAll('i[data-e]>img')) {
    const e = m.parentElement, c = getComputedStyle(e), W = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), H = e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), w = +m.getAttribute('width'), h = +m.getAttribute('height'), k = Math.min(W / w, H / h);
    if (H < 54 && !e.closest('.ppl')) { e.remove(); s.dataset.cut = 1; continue; } // 글이 길어 자리가 거의 안 남았다. 검사할 때 까닭을 바로 말하게 적어 둔다
    if (c.getPropertyValue('--fr').trim()) { // 동그란 액자
      const D = e.clientWidth, half = e.classList.contains('half'), g = half ? Math.min(D * 1.02 / h, D * 1.12 / w) : Math.min(D * .74 / w, D * .74 / h);
      m.style.cssText = `width:${w * g}px;height:${h * g}px;` + (half ? `clip-path:${lid(w * g, w * g / 2, h * g - D / 2, D / 2, keyOf(e.dataset.e))};filter:none` : `margin-bottom:${(D - h * g) / 2}px`); continue;
    }
    if (k > 0) { m.style.width = `${w * k}px`; m.style.height = `${h * k}px`; }
  }
}

// ---------- 무대 ----------
const N = 'http://www.w3.org/2000/svg';
const svg = (W, H, inner) => { const v = document.createElementNS(N, 'svg'); v.setAttribute('viewBox', `0 0 ${W} ${H}`); v.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`; v.innerHTML = inner; return v; };
const rnd = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
let uid = 0;
const C = (x, y, r, f = 'var(--deco)') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const floor = (x, y, rx, ry = rx * .2) => { const i = `f${++uid}`; return `<defs><radialGradient id="${i}"><stop offset="0" stop-color="var(--dim)"/><stop offset=".55" stop-color="var(--dim)" stop-opacity=".55"/><stop offset="1" stop-color="var(--dim)" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${i})"/>`; };
const pillar = (x, y, rx, bottom, ry = rx * .21) => { const i = `p${++uid}`; return `<defs><linearGradient id="${i}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--pod2)"/><stop offset=".34" stop-color="var(--pod)"/><stop offset="1" stop-color="var(--pod3)"/></linearGradient></defs><path d="M${x - rx} ${y}L${x - rx} ${bottom}L${x + rx} ${bottom}L${x + rx} ${y}Z" fill="url(#${i})"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="var(--podt)"/><ellipse cx="${x}" cy="${y + ry * .04}" rx="${rx * .86}" ry="${ry * .84}" fill="var(--podi)"/>`; };

const fits = (k, w, h) => { const [a, b] = OBJ.list[k], g = Math.min(w / a, h / b); return [a * g, b * g]; };
const MASK = new Map();
const mask = k => { if (!MASK.has(k)) MASK.set(k, Array.from({ length: 256 }, (_, i) => OBJ.list[k][3] ? parseInt(OBJ.list[k][3].substr((i >> 4) * 4, 4), 16) >> (15 - i % 16) & 1 : 1)); return MASK.get(k); };
const on = (o, x, y) => { const c = Math.floor((x - o.x) / o.w * 16), r = Math.floor((y - o.y) / o.h * 16); return c >= 0 && c < 16 && r >= 0 && r < 16 && mask(o.k)[r * 16 + c]; }; // (x, y)에 그림 o가 있나
function room(k, x, y, S, rot, { W, H, big, near, keep }) { // 작은 그림을 (x, y) 가까이에 놓되 큰 그림, 먼저 놓은 그림, 글자를 가리지 않는 자리와 크기를 찾는다
  const m = mask(k), a = rot * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a); let best = null, top = 1e9;
  for (const f of [1, .9, .8, .7, .6]) {
    const [w, h] = fits(k, S * f, S * f), bw = (w * Math.abs(cos) + h * Math.abs(sin)) / 2, bh = (h * Math.abs(cos) + w * Math.abs(sin)) / 2, pts = [];
    for (let i = 0; i < 256; i++) if (m[i] && (i >> 4) % 2 === i % 2) { const u = (i % 16 + .5) / 16 * w - w / 2, v = ((i >> 4) + .5) / 16 * h - h / 2; pts.push([u * cos - v * sin, u * sin + v * cos]); }
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const cx = x + i * S * .2, cy = y - h / 2 + j * S * .2; if (cx - bw < -4 || cx + bw > W + 24 || cy - bh < 2 || cy + bh > H - 12) continue;
      let cost = Math.hypot(i, j) * .2 + (1 - f) * 1.6; if (cost >= top) continue;
      if (keep.some(([l, t, r, b]) => cx + bw > l - 14 && cx - bw < r + 14 && cy + bh > t - 10 && cy - bh < b + 10)) cost += 6;
      for (const o of [big, ...near]) { if (cost >= top) break; let n = 0; for (const [u, v] of pts) if (on(o, cx + u - 14, cy + v - 14) || on(o, cx + u + 14, cy + v - 14) || on(o, cx + u - 14, cy + v + 14) || on(o, cx + u + 14, cy + v + 14)) n++; cost += Math.max(0, n / pts.length - .015) * 14; }
      if (cost < top) { top = cost; best = [cx, cy + h / 2, S * f, { k, x: cx - w / 2, y: cy - h / 2, w, h }]; }
    }
  }
  return best;
}

const TALK = /^1f(4a[cd]|5ef|5e8)$/; // 말풍선 그림
const SCENE = {
  hero({ e, W, H, put, back, bust, rise, keep }) { // 주인공 하나를 크게, 나머지는 둘레에
    const me = body(e[0]), more = e.slice(1).filter(q => !HEAD.test(q[1])), tall = H > W * .8, S = tall ? Math.min(W * .8, H * .64) : Math.min(W * .56, H * .84), x = W * (tall ? .5 : .48), y = tall ? H * .8 : H * .9, h0 = tall ? Math.min(W * .94, H * .78) : Math.min(W * .62, H * .98);
    if (HEAD.test(me[1])) bust(me, x, tall ? H * .52 : H * .53, S * .98); else if (HALF.test(me[1])) rise(me, x, h0); else {
      back(tall ? pillar(x, y, S * .56, H + 60) + floor(x, y + 6, S * .4, S * .06) : floor(x, y - 4, S * .62, S * .09));
      put(me, x, y + (tall ? S * .035 : 0), S, S);
    }
    const spots = tall ? [[.89, .3, .29, 12], [.12, .26, .25, -14], [.89, .93, .27, 8]] : [[.86, .5, .4, 12], [.12, .9, .36, -8], [.14, .36, .3, -14]];
    const half = HALF.test(me[1]), [w, h] = fits(me[1], half ? h0 : S, half ? h0 : S), near = [], big = { k: me[1], x: x - w / 2, y: (half ? H + 6 : y + (tall ? S * .035 : 0)) - h, w, h };
    more.forEach((q, i) => { const [a, b, c, r] = spots[i], g = room(q[1], W * a, H * b, S * c * 1.18, r, { W, H, big, near, keep }); if (g) { put(q, g[0], g[1], g[2], g[2], r); near.push(g[3]); } });
  },
  say({ e, W, H, put, back, bust, rise }) { // 첫째가 말하거나 떠올리는 것이 말풍선에 뜬다
    const tall = H > W * .72, y = H - (W < 700 ? 78 : 50), q = e.slice(1, 3).filter(o => !TALK.test(o[1])), bw = tall ? W * .6 : W * .47, bh = tall ? Math.min(H * .32, bw * .62) : Math.min(H * .5, bw * .64);
    const S = tall ? Math.min(W * .74, H * .54, y - 4 - bh * 1.14) : Math.min(W * .5, H * .86, y - 4), x = tall ? W * .42 : W * .27, bx = W - bw - 4, by = tall ? Math.max(4, y - S - bh * 1.14) : Math.max(4, y - S * .98), r = Math.min(bw, bh) * .34, tx = bx + bw * .24, ty = by + bh;
    back(`<path d="M${tx} ${ty - 40}C${tx} ${ty + bh * .1} ${tx - bw * .06} ${ty + bh * .2} ${tx - bw * .13} ${ty + bh * .27}C${tx + bw * .06} ${ty + bh * .24} ${tx + bw * .19} ${ty + bh * .12} ${tx + bw * .24} ${ty - 40}Z" fill="var(--bub)"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}" fill="var(--bub)"/>`);
    if (HEAD.test(e[0][1])) bust(e[0], x, y - S * .5, S * .92); else if (HALF.test(e[0][1])) rise(e[0], x, S * 1.03); else { back(floor(x, y - 4, S * .56, S * .085)); put(e[0], x, y, S, S); }
    if (!q.length) back([-1, 0, 1].map(i => C(bx + bw / 2 + i * bh * .27, by + bh / 2, bh * .085, 'var(--bubt)')).join('')); // 말풍선 안에 말풍선 그림을 또 넣지 않고 점 세 개를 찍는다
    const cw = (bw - r * .8) / q.length; q.forEach((o, i) => put(o, bx + r * .4 + cw * (i + .5), by + bh * .87, cw * .92, bh * .74));
  },
  duo({ e, W, H, put, back, mid, bust }) { // 둘을 나란히 세운다
    const S = Math.min(W * .47, H * .8), R = S * .54, c = Math.min(H * .56, H - R - 40);
    [[e[0], W * .25, '--bub'], [e[1], W * .75, '--pod']].forEach(([q, x, f]) => { const o = body(q); if (HEAD.test(o[1]) || HALF.test(o[1])) bust(o, x, c, R * 2 / 1.08, f); else { back(C(x, c, R, `var(${f})`)); put(o, x, c + S * .39, S * .8, S * .78); } });
    if (mid) back(C(W / 2, c, S * .2, 'var(--sun)') + `<text x="${W / 2}" y="${c + S * .07}" text-anchor="middle" font-size="${Math.round(S * .19)}" font-weight="850" fill="var(--deep)">${mid}</text>`, 1);
  },
  grow({ e, W, H, put, back }) { // 작은 것에서 큰 것으로 계단을 오른다
    const l = e.length > 2 ? e.slice(0, 3) : [e[0], e[0], e[1]], w = W / 3, B = Math.min(w * 1.12, H * .52), y = [.84, .72, .58].map(v => H * v), s = [.56, .76, 1].map(v => B * v);
    back(y.map((v, i) => `<path d="M${w * i + 7} ${H + 60}L${w * i + 7} ${v + 30}A30 30 0 0 1 ${w * i + 37} ${v}L${w * (i + 1) - 37} ${v}A30 30 0 0 1 ${w * (i + 1) - 7} ${v + 30}L${w * (i + 1) - 7} ${H + 60}Z" fill="var(${['--st1', '--st2', '--pod'][i]})"/>`).join(''));
    l.forEach((q, i) => put(q, w * (i + .5), y[i] + 4, Math.min(s[i], w * 1.12), s[i]));
  },
  pile({ e, W, H, put, back, rand, bust, rise }) { // 첫째 것이 산더미처럼 쌓이고 둘째 것이 그 앞에 있다
    const rows = H > W * .8 ? [4, 3, 2, 1] : [4, 3, 2], S = Math.min(W * .245, H / (rows.length * .74 + .4)), x = W * (e[1] ? .58 : .5), y = H * .94;
    back(floor(x, y - 4, S * 2.2, S * .28));
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) put(e[0], x + (i - (n - 1) / 2) * S * .86 + (rand() - .5) * S * .12, y - r * S * .7 + (rand() - .5) * 6, S, S, [-9, -4, 4, 9][Math.floor(rand() * 4)]); });
    if (e[1]) { const q = Math.min(W * .42, H * .6), me = body(e[1]); if (HEAD.test(me[1])) bust(me, W * .19, y - q * .36, q * .74); else if (HALF.test(me[1])) rise(me, W * .18, q * 1.08); else { back(floor(W * .17, y + 6, q * .4, q * .07)); put(me, W * .17, y + 12, q, q); } }
  },
  crowd({ e, W, H, put, back, bust }) { // 여럿 가운데 하나만 다르다. 네 칸씩 줄지어 놓고 가운데를 비워 다른 하나를 크게 넣는다
    const n = H > W * .8 ? 4 : 3, w = W / 4, h = Math.min(H * .97 / n, w * 1.1), y0 = (H - h * n) * .6, S = Math.min(w, h) * .86, a = n / 2 - 1, cy = y0 + h * n / 2, R = Math.min(w * .98, h * (n > 3 ? .98 : .8));
    for (let r = 0; r < n; r++) for (let i = 0; i < 4; i++) if (!((i === 1 || i === 2) && r >= a && r <= n - 1 - a)) put(e[0], w * (i + .5), y0 + h * (r + .5) + S / 2, S, S);
    const o = body(e[1]); if (HEAD.test(o[1]) || HALF.test(o[1])) bust(o, W / 2, cy, R * 2 / 1.08); else { back(C(W / 2, cy, R, 'var(--pod)')); put(o, W / 2, cy + R * .72, R * 1.5, R * 1.44); }
  },
};
const body = q => BODY[q[1]] ? [q[0], BODY[q[1]]] : q;
const EYES = /^1f44[014]$/; // 눈이나 입만 있는 그림은 크게 세우면 무섭다
const LEAST = { hero: 1, pile: 1 }; // 나머지 장면은 그림이 둘은 있어야 한다. 모자라면 하나를 크게 놓는다
export function stage(box, seed, keep = []) { // <div class="stage" data-s="장면"><i data-e="🐈"></i>…</div>를 장면으로 바꾼다. keep: 가리면 안 되는 글자의 자리 [왼쪽, 위, 오른쪽, 아래]
  const e = [...box.querySelectorAll('i[data-e]')].map(q => [q.dataset.e, keyOf(q.dataset.e)]).filter((q, i, a) => q[1] && a.findIndex(o => body(o)[1] === body(q)[1]) === i).slice(0, 4), W = box.clientWidth, H = box.clientHeight; // 같은 그림은 한 번만 세운다
  const under = [], mid = [], over = [];
  const put = (q, x, y, w, h, rot = 0, cut = 0) => { // (x, y)는 그림의 발끝 가운데다. cut: 액자의 반지름. 액자 아래로 나온 데를 자른다
    const [iw, ih] = OBJ.list[q[1]], k = Math.min(w / iw, h / ih), i = document.createElement('i'), m = pic(q[1]);
    i.dataset.e = q[0]; i.style.cssText = `left:${(x - iw * k / 2).toFixed(1)}px;top:${(y - ih * k).toFixed(1)}px;width:${(iw * k).toFixed(1)}px;height:${(ih * k).toFixed(1)}px${rot ? `;transform:rotate(${rot.toFixed(1)}deg)` : ''}`;
    m.style.cssText = `width:${iw * k}px;height:${ih * k}px` + (cut ? `;clip-path:${lid(iw * k, iw * k / 2, ih * k - cut, cut, q[1])};filter:none` : ''); i.append(m); mid.push(i);
  };
  const bust = (q, x, y, S, f = '--pod') => { const R = S * .54; mid.push(svg(W, H, C(x, y, R, `var(${f})`))); if (HALF.test(q[1])) put(q, x, y + R, R * 2.24, R * 2.04, 0, R); else put(q, x, y + S * .41, S * .8, S * .8); }; // (x, y)는 액자의 가운데
  const rise = (q, x, S) => put(q, x, H + 6, S, S); // 화면 맨 아래에서 올라온다
  box.replaceChildren(); if (!e.length || W < 80 || H < 80) return;
  let s = Object.hasOwn(SCENE, box.dataset.s) && e.length >= (LEAST[box.dataset.s] || 2) ? box.dataset.s : 'hero';
  if (s === 'hero' && EYES.test(e[0][1])) { const i = e.findIndex(q => !EYES.test(q[1]) && !HEAD.test(q[1])); if (i > 0) e.unshift(e.splice(i, 1)[0]); }
  if (s === 'hero' && e.length > 1 && HEAD.test(e[0][1])) s = 'say'; // 얼굴만 있는 사람은 크게 세우면 어색하다. 나머지를 떠올리는 장면으로 바꾼다
  SCENE[s]({ e, W, H, put, bust, rise, keep, rand: rnd(seed * 7919 + 17), mid: String(box.dataset.m || '').match(/^\s*(VS|OK|[+=?!])\s*$/i)?.[1].toUpperCase() || '', back: (h, top) => (top ? over : under).push(h) });
  if (under.length) box.append(svg(W, H, under.join('')));
  box.append(...mid);
  if (over.length) box.append(svg(W, H, over.join('')));
}

// ---------- 바탕 무늬 ----------
// 큰 그림이 있는 장은 그림 뒤에 크게, 나머지 장은 오른쪽 위에 작게 깐다
const ringp = (x, y, n, r1, r2) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + r * Math.cos(a)).toFixed(0)} ${(y + r * Math.sin(a)).toFixed(0)}`; } return d + 'Z'; };
const flower = (x, y, n, r) => { let d = ''; const q = Math.PI * 2 / n, k = r * Math.sin(q / 2); for (let i = 0; i < n; i++) { const p = i => `${(x + r * Math.cos(q * i)).toFixed(1)} ${(y + r * Math.sin(q * i)).toFixed(1)}`; d += `${i ? '' : 'M' + p(0)}A${(k * 1.08).toFixed(1)} ${(k * 1.08).toFixed(1)} 0 0 1 ${p(i + 1)}`; } return d + 'Z'; };
const ray = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(c > 1e-6 ? (1920 - x) / c : c < -1e-6 ? -x / c : 1e9, s > 1e-6 ? (1080 - y) / s : s < -1e-6 ? -y / s : 1e9); return `${(x + c * t).toFixed(0)} ${(y + s * t).toFixed(0)}`; }; // 화면 끝까지 뻗는 빛줄기의 끝
const L = (x, y, r, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--deco)" stroke-width="${w}"/>`;
const BG = {
  ember: { big: (x, y, r) => C(x, y, r * 1.42) + C(x, y, r * 1.08, 'var(--deco2)'), small: () => { const t = 118, g = []; [[0, 0, 'q'], [1, 0, 'c'], [2, 0, 'q2'], [1, 1, 'h'], [2, 1, 'q'], [2, 2, 'c']].forEach(([i, j, k]) => { const a = 1920 - (3 - i) * t, b = j * t; g.push(k === 'q' ? `<path d="M${a} ${b}L${a + t} ${b}A${t} ${t} 0 0 1 ${a} ${b + t}Z" fill="var(--deco2)"/>` : k === 'q2' ? `<path d="M${a} ${b}L${a + t} ${b}L${a + t} ${b + t}A${t} ${t} 0 0 1 ${a} ${b}Z" fill="var(--deco)"/>` : k === 'c' ? C(a + t / 2, b + t / 2, t / 2) : `<path d="M${a} ${b + t / 2}A${t / 2} ${t / 2} 0 0 1 ${a + t} ${b + t / 2}Z" fill="var(--deco2)"/>`); }); return g.join(''); } },
  volt: { big: (x, y, r) => `<path d="M${x - r * .5} 0L1920 0L1920 1080L${x - r * 1.35} 1080Z" fill="var(--deco)"/>`, small: () => { let d = ''; for (let i = 0; i < 7; i++) d += `M${1920 - 74 * i - 14} 0h38l-60 104h-38Z`; return `<path d="${d}" fill="var(--deco2)"/>`; } },
  mint: { big: (x, y, r) => `<path d="M${x - r * 2.1} 1080C${x - r * 1.5} ${y + r * .3} ${x - r * .7} ${y + r * .1} ${x - r * .2} ${y + r * .5}C${x + r * .3} ${y - r * .3} ${x + r} ${y - r * .2} 1920 ${y + r * .1}L1920 1080Z" fill="var(--deco)"/>` + C(x + r * .1, y - r * .1, r * .98, 'var(--deco2)'), small: () => `<path d="M1390 0C1430 150 1570 120 1640 210C1710 300 1830 250 1920 330L1920 0Z" fill="var(--deco)"/><path d="M1620 0C1650 90 1740 70 1790 130C1830 180 1880 160 1920 190L1920 0Z" fill="var(--deco2)"/>` },
  blue: { big: (x, y, r) => C(x, y, r * .98) + L(x, y, r * 1.22, 4) + L(x, y, r * 1.5, 4) + L(x, y, r * 1.8, 4) + C(x - r * 1.22 * .8, y - r * 1.22 * .6, 22, 'var(--sun)') + C(x + r * 1.5 * .28, y - r * 1.5 * .96, 16, 'var(--pod)'), small: () => C(1920, 0, 170, 'var(--deco2)') + L(1920, 0, 270, 4) + L(1920, 0, 380, 4) + L(1920, 0, 500, 4) + C(1920 - 270 * .8, 270 * .6, 16, 'var(--sun)') + C(1920 - 500 * .9, 500 * .436, 12, 'var(--deco2)') },
  pink: { big: (x, y, r) => `<path d="${flower(x, y, 12, r * 1.16)}" fill="var(--deco)"/>` + C(x, y, r * .92, 'var(--deco2)'), small: () => `<path d="${flower(1850, 40, 10, 250)}" fill="var(--deco)"/><path d="${flower(1560, 30, 8, 78)}" fill="var(--deco2)"/>` },
  violet: { big: (x, y, r) => `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" rx="60" fill="var(--deco)" transform="rotate(14 ${x} ${y})"/><rect x="${x - r * .92}" y="${y - r * .92}" width="${r * 1.84}" height="${r * 1.84}" rx="56" fill="var(--deco2)" transform="rotate(-7 ${x} ${y})"/>`, small: () => `<rect x="1610" y="-190" width="430" height="430" rx="44" fill="var(--deco)" transform="rotate(18 1825 25)"/><rect x="1700" y="-160" width="330" height="330" rx="36" fill="var(--deco2)" transform="rotate(-9 1865 5)"/>` },
  cocoa: { big: (x, y, r) => { let d = ''; for (let i = 0; i < 14; i++) { const a = Math.PI * 2 * i / 14, b = a + Math.PI / 14; d += `M${x} ${y}L${ray(x, y, a)}${[[1920, 1080], [0, 1080], [0, 0], [1920, 0]].filter(([p, q]) => { const t = (Math.atan2(q - y, p - x) + Math.PI * 2) % (Math.PI * 2); return t > a && t < b; }).map(p => 'L' + p.join(' ')).join('')}L${ray(x, y, b)}Z`; } return `<path d="${d}" fill="var(--deco)"/>` + C(x, y, r * .98, 'var(--deco2)'); }, small: () => { let d = ''; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) d += `M${1920 - 44 * (i + 1)} ${44 * j}h44v44h-44Z`; return `<path d="${d}" fill="var(--deco2)"/>`; } },
  night: { big: (x, y, r) => { let d = ''; for (let i = -9; i <= 9; i++) d += `M${x + i * 60} ${y + r * .55}L${x + i * 330} 1080`; for (let i = 0; i < 6; i++) { const t = y + r * .55 + (1080 - y - r * .55) * (i / 5) ** 1.8; d += `M0 ${t.toFixed(0)}L1920 ${t.toFixed(0)}`; } return `<path d="${d}" fill="none" stroke="var(--deco)" stroke-width="4"/>` + C(x, y - r * .1, r, 'var(--deco)') + L(x, y - r * .1, r * 1.14, 6); }, small: () => { let d = ''; for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [5, 0], [0, 1], [1, 1], [3, 1], [0, 2], [2, 2], [0, 3]]) d += `M${1920 - 74 * (i + 1)} ${74 * j}h66v66h-66Z`; return `<path d="${d}" fill="var(--deco)"/>`; } },
};
export function ground(theme, big) { // big: [가로, 세로, 반지름]. 큰 그림 뒤에 깔 때의 자리
  const g = BG[theme] || BG.ember, v = document.createElementNS(N, 'svg');
  v.setAttribute('class', 'bgd'); v.setAttribute('viewBox', '0 0 1920 1080'); v.innerHTML = big ? g.big(...big.map(Math.round)) : g.small();
  return v;
}
