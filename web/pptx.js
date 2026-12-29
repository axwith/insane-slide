// 다 된 장을 파워포인트 파일(.pptx)로 옮긴다. 글은 고칠 수 있는 글 상자로, 칸과 무늬는 파워포인트 도형으로, 입체 그림은 하나씩 따로 옮길 수 있는 그림으로 만든다. 장을 사진처럼 통째로 붙이는 것은 없다.
// collect는 화면에 띄운 장을 재서 도형 목록으로 바꾸고, build는 그 목록을 파일로 묶는다.
const E = v => Math.round((isFinite(v) ? v : 0) * 6350); // 화면 1칸. 1920칸이 파워포인트 와이드 화면의 폭과 같다. 글자는 1칸이 0.5포인트다
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 화면 글꼴과 파워포인트 글꼴의 짝. up과 down은 글자 크기를 1로 볼 때 밑줄 위아래로 차지하는 높이
export const FACES = {
  P5: { name: 'Pretendard Medium', file: 'Pretendard-Medium.ttf', up: .9521, down: .2412, gap: 0 },
  P7: { name: 'Pretendard', bold: 1, file: 'Pretendard-Bold.ttf', up: .9521, down: .2412, gap: 0 },
  P8: { name: 'Pretendard ExtraBold', file: 'Pretendard-ExtraBold.ttf', up: .9521, down: .2412, gap: 0 },
  PL: { name: 'Paperlogy 9 Black', file: 'Paperlogy-Black.ttf', up: .9778, down: .2, gap: 0, pts: 1 },
  BF: { name: 'Bagel Fat One', file: 'BagelFatOne.ttf', up: 1.16, down: .288, gap: 0, pts: 1 },
  HM: { name: 'Hahmlet Black', file: 'Hahmlet-Black.ttf', up: 1.16, down: .288, gap: 0, pts: 1 },
};

// ---------- 재기 ----------
const rgba = c => { const m = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number), k = /^color\(/.test(c) ? 1 : 255; return m.length < 3 ? null : [m[0] / k, m[1] / k, m[2] / k, m[3] ?? 1]; };
const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
const fade = (c, o) => [c[0], c[1], c[2], c[3] * o];
const px = v => parseFloat(v) || 0;
const COLOR = /(?:rgba?|color)\([^)]*\)/;
function shade(v, o) { // box-shadow와 drop-shadow에서 색, 거리, 번짐을 읽는다
  const c = rgba(v.match(COLOR)?.[0] || ''), n = (v.replace(COLOR, '').match(/-?[\d.]+(?=px)/g) || []).map(Number);
  return c && c[3] * o > .01 && n.length > 2 ? { c: fade(c, o), x: n[0], y: n[1], b: n[2], s: n[3] || 0 } : null;
}

function segs(d) { // SVG 길을 M, L, C, Z만으로 고쳐 쓴다
  const out = [], N = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/iy;
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, c = '', was = '';
  const skip = () => { while (/[\s,]/.test(d[i] || '')) i++; };
  const num = () => { skip(); N.lastIndex = i; const m = N.exec(d); if (!m) return NaN; i = N.lastIndex; return +m[0]; };
  const flag = () => { skip(); return d[i++] === '1'; };
  const C = (a, b, e, f, g, h) => { out.push(['C', a, b, e, f, g, h]); cx = e; cy = f; x = g; y = h; };
  for (;;) {
    skip();
    if (i >= d.length) break;
    if (/[a-z]/i.test(d[i])) c = d[i++]; else if (!c || /z/i.test(c)) break;
    const r = c >= 'a', K = c.toUpperCase(), X = () => num() + (r ? x : 0), Y = () => num() + (r ? y : 0);
    if (K === 'Z') { out.push(['Z']); x = sx; y = sy; was = K; continue; }
    if (was === 'Z' && K !== 'M') out.push(['M', x, y]); // 닫은 뒤 이어 그리면 파워포인트는 도형을 통째로 버린다
    if (K === 'M') { const a = X(), b = Y(); if (isNaN(a + b)) break; out.push(['M', x = sx = a, y = sy = b]); c = r ? 'l' : 'L'; }
    else if (K === 'L') { const a = X(), b = Y(); if (isNaN(a + b)) break; out.push(['L', x = a, y = b]); }
    else if (K === 'H') { const a = X(); if (isNaN(a)) break; out.push(['L', x = a, y]); }
    else if (K === 'V') { const b = Y(); if (isNaN(b)) break; out.push(['L', x, y = b]); }
    else if (K === 'C') { const v = [X(), Y(), X(), Y(), X(), Y()]; if (v.some(isNaN)) break; C(...v); }
    else if (K === 'S') { const s = /[CS]/.test(was), a = s ? 2 * x - cx : x, b = s ? 2 * y - cy : y, v = [X(), Y(), X(), Y()]; if (v.some(isNaN)) break; C(a, b, ...v); }
    else if (K === 'Q' || K === 'T') {
      let a, b;
      if (K === 'Q') { a = X(); b = Y(); } else { const s = /[QT]/.test(was); a = s ? 2 * x - cx : x; b = s ? 2 * y - cy : y; }
      const e = X(), f = Y();
      if (isNaN(a + b + e + f)) break;
      C(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); cx = a; cy = b;
    } else if (K === 'A') {
      let a = Math.abs(num()), b = Math.abs(num()); const q = num() * Math.PI / 180, big = flag(), way = flag(), e = X(), f = Y();
      if (isNaN(a + b + q + e + f)) break;
      if (!a || !b) out.push(['L', x = e, y = f]); else if (e !== x || f !== y) {
        const co = Math.cos(q), si = Math.sin(q), u = (co * (x - e) + si * (y - f)) / 2, v = (co * (y - f) - si * (x - e)) / 2, l = u * u / a / a + v * v / b / b;
        if (l > 1) { a *= Math.sqrt(l); b *= Math.sqrt(l); }
        const k = (big === way ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - a * a * v * v - b * b * u * u) / (a * a * v * v + b * b * u * u))), m = k * a * v / b, n = -k * b * u / a;
        const ox = co * m - si * n + (x + e) / 2, oy = si * m + co * n + (y + f) / 2, t0 = Math.atan2((v - n) / b, (u - m) / a);
        let dt = Math.atan2((-v - n) / b, (-u - m) / a) - t0;
        if (way && dt < 0) dt += 2 * Math.PI; if (!way && dt > 0) dt -= 2 * Math.PI;
        const s = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6) || 1, h = dt / s, z = 4 / 3 * Math.tan(h / 4), P = (p, w) => [ox + co * a * p - si * b * w, oy + si * a * p + co * b * w];
        for (let j = 0; j < s; j++) { const p = t0 + h * j, w = p + h; C(...P(Math.cos(p) - z * Math.sin(p), Math.sin(p) + z * Math.cos(p)), ...P(Math.cos(w) + z * Math.sin(w), Math.sin(w) - z * Math.cos(w)), ...P(Math.cos(w), Math.sin(w))); }
        x = e; y = f;
      }
    } else break;
    was = K;
  }
  return out;
}
const KAPPA = .5522848;
const ring = (x, y, a, b) => [['M', x + a, y], ['C', x + a, y + b * KAPPA, x + a * KAPPA, y + b, x, y + b], ['C', x - a * KAPPA, y + b, x - a, y + b * KAPPA, x - a, y], ['C', x - a, y - b * KAPPA, x - a * KAPPA, y - b, x, y - b], ['C', x + a * KAPPA, y - b, x + a, y - b * KAPPA, x + a, y], ['Z']];
const poly = p => [...p.map(([x, y], i) => [i ? 'L' : 'M', x, y]), ['Z']];
function round(x, y, w, h, r) { // 모서리마다 둥근 정도가 다른 네모
  const [a, b, c, d] = r, k = 1 - KAPPA;
  return [['M', x + a, y], ['L', x + w - b, y], ['C', x + w - b * k, y, x + w, y + b * k, x + w, y + b], ['L', x + w, y + h - c], ['C', x + w, y + h - c * k, x + w - c * k, y + h, x + w - c, y + h], ['L', x + d, y + h], ['C', x + d * k, y + h, x, y + h - d * k, x, y + h - d], ['L', x, y + a], ['C', x, y + a * k, x + a * k, y, x + a, y], ['Z']];
}
const move = (s, f) => s.map(([k, ...v]) => { const o = [k]; for (let i = 0; i < v.length; i += 2) o.push(...f(v[i], v[i + 1])); return o; });
function hull(paths) { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const s of paths) for (const [, ...v] of s) for (let i = 0; i < v.length; i += 2) { l = Math.min(l, v[i]); r = Math.max(r, v[i]); t = Math.min(t, v[i + 1]); b = Math.max(b, v[i + 1]); } return { x: l, y: t, w: r - l, h: b - t }; }
const free = (paths, more) => ({ t: 'path', ...hull(paths), paths, ...more });

const GROUP = { stage: '그림', nd: '그림', card: '카드', step: '순서', vs: '비교', bx: '계산', pt: '시간표', chk: '할 일', bar: '막대', ppl: '사람', key: '설명' };
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
const letters = t => seg ? [...seg.segment(t)].map(x => [x.segment, x.index]) : [...t].reduce((a, c) => { a.push([c, a.at]); a.at += c.length; return a; }, Object.assign([], { at: 0 }));
const inline = e => /^(inline|contents)/.test(getComputedStyle(e).display);
const home = n => { let e = n.parentElement; while (e && inline(e)) e = e.parentElement; return e; };
const face = cs => { const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), w = +cs.fontWeight; return FACES[f] ? f : w > 780 ? 'P8' : w > 560 ? 'P7' : 'P5'; };

export function collect(s) { // 1920×1080 그대로 띄운 장 하나를 도형 목록으로
  const O = s.getBoundingClientRect(), S = getComputedStyle(s), paper = rgba(S.backgroundColor), items = [], ground = s.querySelector(':scope>.bgd');
  const at = (x, y) => [x - O.left, y - O.top], rel = r => ({ x: r.left - O.left, y: r.top - O.top, w: r.width, h: r.height });
  const under = e => { const a = []; for (; e && e !== s.parentNode; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c?.[3]) { a.push(c); if (c[3] > .995) break; } } return a.reduceRight((q, c) => over(c, q), paper); };

  function plate(b, cs, o) { // 바탕색과 테두리가 있는 네모
    const c = rgba(cs.backgroundColor), bw = px(cs.borderTopWidth), out = [];
    const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => { const v = cs[`border${k}Radius`].split(' ')[0]; return Math.min(v.endsWith('%') ? parseFloat(v) / 100 * Math.min(b.w, b.h) : px(v), Math.min(b.w, b.h) / 2); });
    if (!c?.[3] && !bw) return out;
    const g = { x: b.x + bw / 2, y: b.y + bw / 2, w: b.w - bw, h: b.h - bw }, look = { fill: c?.[3] ? fade(c, o) : null, line: bw ? { c: fade(rgba(cs.borderTopColor), o), w: bw } : null, shadow: cs.boxShadow === 'none' ? null : shade(cs.boxShadow, o) };
    const same = rad.every(r => Math.abs(r - rad[0]) < 1), m = Math.min(g.w, g.h);
    if (cs.borderTopLeftRadius.startsWith('50%')) out.push({ t: 'ellipse', ...g, ...look });
    else if (!same) out.push(free([round(g.x, g.y, g.w, g.h, rad)], look));
    else if (rad[0] >= m / 2 - 1 && Math.abs(g.w - g.h) < 1) out.push({ t: 'ellipse', ...g, ...look });
    else out.push({ t: rad[0] > .5 ? 'round' : 'rect', ...g, r: rad[0], ...look });
    return out;
  }
  function ghost(e, which, o) { // ::before와 ::after
    const cs = getComputedStyle(e, which);
    if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') return [];
    o *= +cs.opacity;
    const R = rel(e.getBoundingClientRect()), p = getComputedStyle(e), plus = cs.boxSizing === 'border-box' ? 0 : px(cs.borderTopWidth) * 2;
    const b = { x: R.x + px(p.borderLeftWidth) + px(cs.left) + px(cs.marginLeft), y: R.y + px(p.borderTopWidth) + px(cs.top) + px(cs.marginTop), w: px(cs.width) + plus, h: px(cs.height) + plus };
    if (cs.position !== 'absolute') { b.x = R.x; b.y = R.y + (R.h - b.h) / 2; }
    const k = cs.clipPath.match(/^polygon\((.*)\)$/), m = cs.transform.match(/^matrix\(([^)]+)\)$/)?.[1].split(',').map(Number);
    if (cs.content.includes('counter(')) { // 동그란 번호
      const z = px(cs.fontSize), n = String([...e.parentElement.children].indexOf(e) + 1);
      return [...plate(b, cs, o), { t: 'text', x: b.x, w: b.w, wrap: true, line: z * 1.2, base: b.y + b.h / 2 + (FACES.P8.up - FACES.P8.down) / 2 * z, align: 'ctr', lines: [{ runs: [{ x: n, f: 'P8', z, c: fade(rgba(cs.color), o), sp: 0 }] }] }];
    }
    if (k) return [free([poly(k[1].split(',').map(q => { const [x, y] = q.trim().split(/\s+/).map(v => v.endsWith('%') ? parseFloat(v) / 100 : null); return [b.x + x * b.w, b.y + y * b.h]; }))], { fill: fade(rgba(cs.backgroundColor), o) })];
    return plate(b, cs, o).map(q => m && Math.abs(m[1]) > 1e-3 ? { ...q, rot: Math.atan2(m[1], m[0]) * 180 / Math.PI } : q);
  }
  function mark(e, o) { // 제목의 형광펜
    const g = getComputedStyle(e).backgroundImage.match(/((?:rgba?|color)\([^)]*\)) (\d+)%, \1 (\d+)%/);
    if (!g) return [];
    return [...e.getClientRects()].filter(r => r.width > 2).map(r => { const b = rel(r); return { t: 'rect', x: b.x, w: b.w, y: b.y + b.h * g[2] / 100, h: b.h * (g[3] - g[2]) / 100, fill: fade(rgba(g[1]), o) }; });
  }
  function words(e, o) { // 이 칸에 바로 든 글을 줄로 묶는다
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), g = document.createRange(), lines = [];
    let cur = null, hard = false, gap = false, blank = 0;
    for (let n; (n = w.nextNode());) {
      if (n.nodeType === 1) { if (n.tagName === 'BR' && home(n) === e) { hard = true; gap = false; } continue; }
      if (!n.data.trim() && !cur || home(n) !== e) continue;
      const p = n.parentElement, cs = getComputedStyle(p), z = px(cs.fontSize), f = face(cs);
      let a = +cs.opacity; for (let q = p.parentElement; q && q !== e.parentElement && p !== e; q = q.parentElement) a *= +getComputedStyle(q).opacity;
      const c = over(fade(rgba(cs.color), p === e ? o : o * a / +getComputedStyle(e).opacity), under(e));
      for (const [ch, i] of letters(n.data)) {
        g.setStart(n, i); g.setEnd(n, i + ch.length);
        const r = [...g.getClientRects()].at(-1);
        if (!r || r.width < .01 || /^\s+$/.test(ch)) { if (/\s/.test(ch)) { gap = true; if (r?.width) blank = r.width; if (cur) cur.one ??= cur.r - cur.l; } continue; }
        if (!cur || hard || r.top > cur.b - r.height * .3) { cur = { runs: [], l: r.left, r: r.right, t: r.top, b: r.bottom, hard, base: 0 }; lines.push(cur); cur.soft = gap && !hard; gap = hard = false; }
        cur.l = Math.min(cur.l, r.left); cur.r = Math.max(cur.r, r.right); cur.b = Math.max(cur.b, r.bottom);
        cur.base = Math.max(cur.base, r.top - O.top + FACES[f].up * z);
        let u = cur.runs.at(-1);
        if (u && u.p !== p && !gap && r.left - cur.end > 1.5) { const a = [...u.x], z1 = a.pop(), wide = { ...u, x: z1, sp: u.sp + r.left - cur.end }; if (a.length) { u.x = a.join(''); cur.runs.push(wide); } else Object.assign(u, wide); u = cur.runs.at(-1); }
        if (!u || u.p !== p) { if (gap && u) u.x += ' '; cur.runs.push(u = { x: '', p, f, z, c, sp: px(cs.letterSpacing), ...(p.tagName === 'A' && p.href ? { to: p.href } : {}) }); } else if (gap) u.x += ' ';
        gap = false; u.x += ch; cur.end = r.right;
      }
    }
    if (!lines.length) return [];
    const cs = getComputedStyle(e), R = rel(e.getBoundingClientRect()), wrap = lines.some((l, i) => i && !l.hard), L = Math.min(...lines.map(l => l.l)) - O.left, W = Math.max(...lines.map(l => l.r)) - O.left - L;
    const inner = { x: R.x + px(cs.paddingLeft) + px(cs.borderLeftWidth), w: R.w - px(cs.paddingLeft) - px(cs.paddingRight) }, mid = cs.textAlign === 'center', wide = l => l.r - l.l;
    // 파워포인트의 글 폭은 화면과 1~2% 다르다. 상자 폭을 '가장 긴 줄'과 '다음 낱말이 올라붙는 폭' 사이로 잡아야 줄이 같은 데서 바뀐다. 그 사이가 너무 좁으면 줄 바꿈을 직접 넣는다
    let room = mid ? Math.max(inner.w, wrap ? 0 : W * 1.08 + 12) : inner.x + inner.w - L, fits = wrap || (W < room * .97 && !/flex|grid/.test(cs.display));
    if (wrap) {
      const lo = W * 1.02 + 3, top = l => (wide(l) + (blank || px(cs.fontSize) * .24) + (l.next.one ?? wide(l.next))) * .985 - 3;
      lines.forEach((l, i) => { l.next = lines[i + 1]; });
      for (const l of lines) if (l.next && !l.next.hard && top(l) < lo) l.next.hard = true;
      room = Math.max(lo, Math.min(room, ...lines.filter(l => l.next && !l.next.hard).map(top)));
    }
    const box = mid ? { x: inner.x + (inner.w - room) / 2, w: room } : { x: L, w: fits ? room : W };
    for (const l of lines) for (const u of l.runs) delete u.p;
    return [{ t: 'text', ...box, wrap: fits || mid, align: mid ? 'ctr' : 'l', line: px(cs.lineHeight), base: lines[0].base, title: e.tagName === 'H1', lines: lines.map(l => ({ runs: l.runs, hard: l.hard })) }];
  }
  function paintSvg(v, o) { // 받침대, 말풍선, 바탕 무늬
    const out = [], root = e => { let a = 1; for (let q = e; q && q !== v.parentElement; q = q.parentElement) a *= +getComputedStyle(q).opacity; return a * o; };
    const ink = (c, e, key) => { if (c === 'none') return null; const u = c.match(/url\(["']?#([^"')]+)/), st = u && [...v.querySelectorAll('stop')].filter(q => q.parentElement.id === u[1]); const k = st?.length ? rgba(getComputedStyle(st[Math.floor(st.length / 2)]).stopColor) : u ? null : rgba(c); return k && fade(k, root(e) * +getComputedStyle(e)[key]); };
    const dye = (c, e) => { // 그러데이션이면 색이 바뀌는 자리를 모두 읽는다
      const u = c.match(/url\(["']?#([^"')]+)/), g = u && [...v.querySelectorAll('linearGradient,radialGradient')].find(q => q.id === u[1]); if (!g) return null;
      const n = a => parseFloat(g.getAttribute(a)) || 0, f = root(e) * +getComputedStyle(e).fillOpacity;
      return { round: g.tagName === 'radialGradient', deg: Math.atan2(n('y2') - n('y1'), n('x2') - n('x1')) * 180 / Math.PI, stops: [...g.querySelectorAll('stop')].map(q => { const cs = getComputedStyle(q); return [parseFloat(q.getAttribute('offset')) || 0, fade(rgba(cs.stopColor), f * +cs.stopOpacity)]; }) };
    };
    for (const e of v.querySelectorAll('rect,circle,ellipse,line,polyline,polygon,path,text')) {
      if (e.closest('defs,clipPath')) continue;
      const cs = getComputedStyle(e), M = e.getScreenCTM();
      if (!M || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const T = (x, y) => at(M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f), k = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)), n = a => e[a]?.baseVal?.value ?? 0;
      if (e.tagName === 'text') { out.push(...label(e, root(e), k)); continue; }
      const sw = px(cs.strokeWidth) * k, sc = sw > .05 ? ink(cs.stroke, e, 'strokeOpacity') : null, dash = cs.strokeDasharray === 'none' ? null : cs.strokeDasharray.split(/[ ,]+/).map(x => px(x) * k);
      const look = { fill: /^(line)$/.test(e.tagName) ? null : ink(cs.fill, e, 'fillOpacity'), line: sc?.[3] ? { c: sc, w: sw, cap: cs.strokeLinecap === 'round', dash } : null }, flat = Math.abs(M.b) + Math.abs(M.c) < 1e-4;
      if (!look.fill?.[3]) look.fill = null;
      look.grad = dye(cs.fill, e); if (look.grad) look.fill ||= look.grad.stops[0][1];
      if (!look.fill && !look.line) continue;
      let q = null;
      if (e.tagName === 'rect') {
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n); let r = e.hasAttribute('rx') ? n('rx') : n('ry'); r = Math.min(r, w / 2, h / 2);
        if (!w || !h) continue;
        if (flat) { const [a, b] = T(x, y), [c, d] = T(x + w, y + h); out.push({ t: r ? 'round' : 'rect', x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b), r: r * k, ...look }); continue; }
        q = round(x, y, w, h, [r, r, r, r]);
      } else if (e.tagName === 'circle' || e.tagName === 'ellipse') {
        const x = n('cx'), y = n('cy'), a = e.tagName === 'circle' ? n('r') : n('rx'), b = e.tagName === 'circle' ? a : n('ry');
        if (!a || !b) continue;
        if (flat) { const [c, d] = T(x - a, y - b), [f, g] = T(x + a, y + b); out.push({ t: 'ellipse', x: Math.min(c, f), y: Math.min(d, g), w: Math.abs(f - c), h: Math.abs(g - d), ...look }); continue; }
        q = ring(x, y, a, b);
      } else if (e.tagName === 'line') q = [['M', n('x1'), n('y1')], ['L', n('x2'), n('y2')]];
      else if (e.tagName === 'path') q = segs(e.getAttribute('d') || '');
      else { const p = [...e.points].map(a => [a.x, a.y]); if (p.length < 2) continue; q = poly(p); if (e.tagName === 'polyline') q.pop(); }
      if (q.length > 1 && !q.flat().some(a => typeof a === 'number' && !isFinite(a))) out.push(free([move(q, T)], look));
    }
    return out;
  }
  function label(e, o, k) { // 그림 속 글
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = [];
    for (let n; (n = w.nextNode());) {
      if (!n.data.trim()) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      const r = g.getBoundingClientRect(), cs = getComputedStyle(n.parentElement), z = px(cs.fontSize) * k, b = rel(r), c = rgba(cs.fill);
      if (!r.width || !c) continue;
      const last = out.at(-1), base = b.y + b.h / 2 + (FACES.P7.up - FACES.P7.down) / 2 * z, run = { x: n.data.replace(/\s+/g, ' ').trim(), f: face(cs), z, c: fade(c, o * +cs.fillOpacity), sp: px(cs.letterSpacing) * k };
      if (last && Math.abs(last.base - base) < 2) { last.lines[0].runs.push({ ...run, x: ' ' + run.x }); last.w = b.x + b.w - last.x; continue; }
      out.push({ t: 'text', x: b.x, w: b.w, align: 'ctr', tag: true, line: z * 1.2, base, lines: [{ runs: [run] }] });
    }
    return out;
  }
  function picture(e, o) { // 입체 그림. 기울여 놓은 것은 기울인 채로 굽는다. 각도를 파워포인트에 맡기면 PDF로 내보낼 때 가장자리가 거칠어진다
    const R = rel(e.getBoundingClientRect()), cs = getComputedStyle(e), m = getComputedStyle(e.parentElement).transform.match(/^matrix\(([^)]+)\)$/)?.[1].split(',').map(Number), pw = e.offsetWidth, ph = e.offsetHeight;
    if (!pw || !ph) return [];
    const turn = m ? +Math.atan2(m[1], m[0]).toFixed(3) : 0, c = Math.abs(Math.cos(turn)), z = Math.abs(Math.sin(turn)), w = pw * c + ph * z, h = pw * z + ph * c;
    return [{ t: 'pic', name: '그림', alt: e.parentElement.dataset.e || '', src: e.src, x: R.x + (R.w - w) / 2, y: R.y + (R.h - h) / 2, w, h, pw, ph, turn, o: +o.toFixed(2), gray: cs.filter.includes('grayscale'), cut: cs.clipPath.match(/^path\(["']?([^"')]+)/)?.[1] || '', shadow: cs.filter.includes('drop-shadow') ? shade(cs.filter, 1) : null }];
  }
  function visit(e, o, sink) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    o *= +cs.opacity;
    if (o < .004) return; // 안 보이는 것은 옮기지 않는다
    if (e instanceof SVGElement) { sink.push(...paintSvg(e, o / +cs.opacity)); return; }
    if (e.tagName === 'IMG') { sink.push(...picture(e, o)); return; }
    const name = e.closest('.chat') === e.parentElement && e.tagName === 'P' ? '말풍선' : e.parentElement?.matches('.chips') ? '짧은 말' : GROUP[[...e.classList].find(c => GROUP[c])], own = name ? [] : sink;
    own.push(...plate(rel(e.getBoundingClientRect()), cs, o), ...ghost(e, '::before', o));
    if (inline(e)) return;
    const kids = [...e.children], blocks = kids.filter(k => k instanceof SVGElement || !inline(k));
    for (const m of e.querySelectorAll('em')) if (home(m) === e) own.push(...mark(m, o));
    if ([...e.childNodes].some(n => n.nodeType === 3 ? n.data.trim() : n.nodeType === 1 && inline(n) && n.textContent.trim())) own.push(...words(e, o));
    for (const k of blocks) visit(k, o, own);
    own.push(...ghost(e, '::after', o));
    if (name && own.length) sink.push(own.length > 1 ? { t: 'group', name, items: own } : { ...own[0], name });
  }
  const deco = ground ? paintSvg(ground, 1) : [];
  for (const k of [...s.children].filter(e => e !== ground).sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0))) visit(k, 1, items);
  const v = n => rgba(getComputedStyle(Object.assign(s.appendChild(document.createElement('i')), { style: `color:var(${n})` })).color), pal = Object.fromEntries(['hot', 'deep', 'bg', 'tx', 'mut', 'tint', 'hair'].map(n => [n, v('--' + n)]));
  for (const i of s.querySelectorAll(':scope>i')) i.remove();
  return { paper, deco, items, pal, head: face(getComputedStyle(s.querySelector('h1') || s)) };
}

// ---------- 묶기 ----------
const hex = c => c.slice(0, 3).map(v => Math.round(clamp(v || 0, 0, 1) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', TOP = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const TREE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

const HAN = /([\u2e80-\u2fdf\u3005-\u3007\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+)/; // 문서에 넣는 글꼴에는 한자가 없다. 이름을 적어 주지 않으면 파워포인트가 한자만 가느다란 글꼴로 바꾼다
function writer(scheme, han, rel, from = 1) { // rel: 바깥 주소나 그림을 파일 목록에 적고 그 번호를 돌려준다
  // 도형 목록을 파워포인트 말로 옮긴다. 테마에 있는 색은 테마 색으로 적어, 테마를 바꾸면 함께 바뀌게 한다
  let id = from;
  const color = c => { const h = hex(c), k = scheme[h], a = c[3] < .995 ? `<a:alpha val="${Math.round(clamp(c[3], 0, 1) * 1e5)}"/>` : ''; return k ? `<a:schemeClr val="${k}">${a}</a:schemeClr>` : `<a:srgbClr val="${h}">${a}</a:srgbClr>`; };
  const solid = c => c ? `<a:solidFill>${color(c)}</a:solidFill>` : '<a:noFill/>';
  const line = l => !l ? '<a:ln><a:noFill/></a:ln>' : `<a:ln w="${E(l.w)}"${l.cap ? ' cap="rnd"' : ''}>${solid(l.c)}${l.dash ? `<a:custDash>${(l.dash.length % 2 ? [...l.dash, ...l.dash] : l.dash).reduce((s, d, i, a) => i % 2 ? s : s + `<a:ds d="${Math.max(1, Math.round(d / l.w * 1e5))}" sp="${Math.max(1, Math.round(a[i + 1] / l.w * 1e5))}"/>`, '')}</a:custDash>` : ''}<a:round/></a:ln>`;
  const frame = (o, more = '') => `<a:xfrm${o.rot ? ` rot="${Math.round(o.rot * 60000)}"` : ''}><a:off x="${E(o.x)}" y="${E(o.y)}"/><a:ext cx="${Math.max(0, E(o.w))}" cy="${Math.max(0, E(o.h))}"/>${more}</a:xfrm>`;
  const geom = o => {
    if (o.t !== 'path') return `<a:prstGeom prst="${{ rect: 'rect', round: 'roundRect', ellipse: 'ellipse' }[o.t]}"><a:avLst>${o.t === 'round' ? `<a:gd name="adj" fmla="val ${Math.round(clamp(o.r / Math.min(o.w, o.h), 0, .5) * 1e5)}"/>` : ''}</a:avLst></a:prstGeom>`;
    const P = (x, y) => `<a:pt x="${E(x - o.x)}" y="${E(y - o.y)}"/>`;
    const one = s => s.map(([k, ...v]) => k === 'M' ? `<a:moveTo>${P(...v)}</a:moveTo>` : k === 'L' ? `<a:lnTo>${P(...v)}</a:lnTo>` : k === 'C' ? `<a:cubicBezTo>${P(v[0], v[1])}${P(v[2], v[3])}${P(v[4], v[5])}</a:cubicBezTo>` : '<a:close/>').join('');
    return `<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${Math.max(1, E(o.w))}" h="${Math.max(1, E(o.h))}"${o.fill ? '' : ' fill="none"'}>${o.paths.map(one).join('')}</a:path></a:pathLst></a:custGeom>`;
  };
  const blend = g => { const l = g.stops.map(([k, c]) => [g.round ? k * .7 : k, c]); if (g.round) l.push([1, l.at(-1)[1]]); // 둥근 그러데이션은 네모 귀퉁이까지를 1로 센다
    return `<a:gradFill rotWithShape="1"><a:gsLst>${l.map(([k, c]) => `<a:gs pos="${Math.round(k * 1e5)}">${color(c)}</a:gs>`).join('')}</a:gsLst>${g.round ? '<a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path>' : `<a:lin ang="${Math.round((g.deg + 360) % 360 * 60000)}" scaled="0"/>`}</a:gradFill>`; };
  const effect = ({ shadow: s, w, h }) => !s ? '' : `<a:effectLst><a:outerShdw blurRad="${E(s.b)}" dist="${E(Math.hypot(s.x, s.y))}" dir="${Math.round((Math.atan2(s.y, s.x) * 180 / Math.PI + 360) % 360 * 60000)}"${s.s ? ` sx="${Math.round((1 + 2 * s.s / w) * 1e5)}" sy="${Math.round((1 + 2 * s.s / h) * 1e5)}"` : ''} algn="ctr" rotWithShape="0">${color(s.c)}</a:outerShdw></a:effectLst>`;
  const run = u => { const to = u.to && rel('hyperlink', u.to, 1); return u.x.split(HAN).map((x, i) => x && piece(u, x, i % 2, to)).join(''); }; // 홀수 번째 조각이 한자다
  const piece = (u, x, h, to) => `<a:r><a:rPr lang="ko-KR" altLang="en-US" sz="${Math.max(100, Math.round(u.z * 50))}" b="${(h ? u.f !== 'P5' : FACES[u.f].bold) ? 1 : 0}" i="0" spc="${Math.round(u.sp * 50)}" dirty="0">${solid(u.c)}${['latin', 'ea', 'cs'].map(k => `<a:${k} typeface="${h ? han : FACES[u.f].name}"/>`).join('')}${to ? `<a:hlinkClick r:id="${to}"><a:extLst><a:ext uri="{A12FA001-AC4F-418D-AE19-62706E023703}"><ahyp:hlinkClr xmlns:ahyp="http://schemas.microsoft.com/office/drawing/2018/hyperlinkcolor" val="tx"/></a:ext></a:extLst></a:hlinkClick>` : ''}</a:rPr><a:t>${esc(x)}</a:t></a:r>`;
  function text(o) {
    const big = o.lines[0].runs.reduce((a, b) => a.z > b.z ? a : b), F = FACES[big.f], tall = (F.up + F.down + F.gap) * big.z, pct = o.line / tall, y = o.base - first(big.f, big.z, o.line);
    const sp = F.pts || o.lines.some(l => l.runs.some(u => HAN.test(u.x))) ? `<a:spcPts val="${Math.round(o.line * 50)}"/>` : `<a:spcPct val="${Math.round(pct * 1e5)}"/>`;
    const h = o.line * o.lines.length;
    const body = o.lines.map((l, i) => (i ? l.hard ? '<a:br><a:rPr lang="ko-KR" sz="' + Math.max(100, Math.round(big.z * 50)) + '"/></a:br>' : run({ ...l.runs[0], x: ' ' }) : '') + l.runs.map(run).join('')).join('');
    const nv = o.title ? '<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr>' : '<p:cNvSpPr txBox="1"/><p:nvPr/>';
    return `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="${o.title ? '제목' : '글'} ${id}"/>${nv}</p:nvSpPr><p:spPr>${frame({ x: o.x, y, w: o.w, h })}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="${o.wrap ? 'square' : 'none'}" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr marL="0" indent="0" algn="${o.align}" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc>${sp}</a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/></a:pPr>${body}</a:p></p:txBody></p:sp>`;
  }
  const box = o => o.t === 'group' ? hull(o.items.map(q => { const b = box(q); return [['M', b.x, b.y], ['L', b.x + b.w, b.y + b.h]]; })) : o.t === 'text' ? { x: o.x, y: o.base - o.lines[0].runs[0].z, w: o.w, h: o.line * o.lines.length } : o;
  return function draw(o) {
    if (o.t === 'text') return text(o);
    if (o.t === 'pic') return `<p:pic><p:nvPicPr><p:cNvPr id="${++id}" name="${esc(o.name)} ${id}" descr="${esc(o.alt)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rel('image', o.file)}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${frame(o)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${effect(o)}</p:spPr></p:pic>`;
    if (o.t === 'group') { const b = box(o), me = ++id; return `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${me}" name="${esc(o.name)} ${me}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr>${frame(b, `<a:chOff x="${E(b.x)}" y="${E(b.y)}"/><a:chExt cx="${E(b.w)}" cy="${E(b.h)}"/>`)}</p:grpSpPr>${o.items.map(draw).join('')}</p:grpSp>`; }
    return `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="${esc(o.name || '도형')} ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${frame(o)}${geom(o)}${o.grad ? blend(o.grad) : solid(o.fill)}${line(o.line)}${effect(o)}</p:spPr></p:sp>`;
  };
}
// 글 상자 맨 위에서 첫 줄 글자 밑줄까지의 거리. [줄 간격, 거리] 둘 다 글자 크기를 1로 본 값이고, 맥용 파워포인트 16.118에서 재어 얻었다. 글꼴이 달라도 거의 같았다
const DROP_G = [[.9, .68], [1, .762], [1.06, .811], [1.1, .858], [1.14, .891], [1.2, .908], [1.32, .985], [1.36, 1.022], [1.42, 1.07]], DROP_P = DROP_G.map(([k, v]) => [k, v + ({ 1.06: .015, 1.14: .02 }[k] || 0)]);
let first = (f, z, line) => { const k = line / z, DROP = FACES[f].pts ? DROP_G : DROP_P; let i = DROP.findIndex(d => d[0] >= k); i = i < 0 ? DROP.length - 1 : Math.max(1, i); const [a, b] = DROP[i - 1], [c, d] = DROP[i]; return z * (b + (d - b) * (k - a) / (c - a)); };
export const setFirst = f => { first = f; };

function eot(b) { // 글꼴 파일 앞에 이름표를 붙인다. 파워포인트가 글꼴을 문서 안에 넣을 때 쓰는 꼴이다
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), T = {}, name = {};
  for (let i = 0; i < d.getUint16(4); i++) { const p = 12 + i * 16; T[String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3])] = d.getUint32(p + 8); }
  const o = T['OS/2'], n = T.name, s = n + d.getUint16(n + 4);
  for (let i = 0; i < d.getUint16(n + 2); i++) { const p = n + 6 + i * 12; if (d.getUint16(p) === 3 && d.getUint16(p + 4) === 0x409) { const a = s + d.getUint16(p + 10), v = b.slice(a, a + d.getUint16(p + 8)); for (let k = 0; k < v.length; k += 2) [v[k], v[k + 1]] = [v[k + 1], v[k]]; name[d.getUint16(p + 6)] = v; } }
  const tail = [1, 2, 5, 4].map(k => name[k] || new Uint8Array(0)), size = 82 + tail.reduce((a, v) => a + 4 + v.length, 0) + 2, h = new Uint8Array(size), w = new DataView(h.buffer);
  w.setUint32(0, size + b.length, true); w.setUint32(4, b.length, true); w.setUint32(8, 0x20001, true);
  h.set(b.slice(o + 32, o + 42), 16); h[26] = 1; h[27] = d.getUint16(o + 62) & 1; w.setUint32(28, d.getUint16(o + 4), true); w.setUint16(32, d.getUint16(o + 8), true); w.setUint16(34, 0x504C, true);
  for (let k = 0; k < 4; k++) w.setUint32(36 + k * 4, d.getUint32(o + 42 + k * 4), true);
  for (let k = 0; k < 2; k++) w.setUint32(52 + k * 4, d.getUint32(o + 78 + k * 4), true);
  w.setUint32(60, d.getUint32(T.head + 8), true);
  let p = 82;
  for (const v of tail) { w.setUint16(p, v.length, true); h.set(v, p + 2); p += v.length + 4; }
  const out = new Uint8Array(size + b.length); out.set(h); out.set(b, size);
  return out;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
const pack = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
async function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let at = 0;
  const all = await Promise.all(files.map(async ([n, v]) => { const b = typeof v === 'string' ? enc.encode(v) : v; let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return [enc.encode(n), b.length, (c ^ -1) >>> 0, await pack(b)]; }));
  for (const [n, size, crc, z] of all) {
    const h = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x02014B50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x800, true); h.setUint16(10, 8, true); h.setUint16(14, 0x5C21, true);
    h.setUint32(16, crc, true); h.setUint32(20, z.length, true); h.setUint32(24, size, true); h.setUint16(28, n.length, true); h.setUint32(42, at, true);
    const l = new Uint8Array(30), lv = new DataView(l.buffer); lv.setUint32(0, 0x04034B50, true); l.set(new Uint8Array(h.buffer, 6, 26), 4);
    parts.push(l, n, z); dir.push(new Uint8Array(h.buffer), n); at += 30 + n.length + z.length;
  }
  const len = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054B50, true); e.setUint16(8, all.length, true); e.setUint16(10, all.length, true); e.setUint32(12, len, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

async function png({ src, w, h, near, pw, ph, turn, o, gray, cut }) { // 놓인 크기에 맞춰 줄이고 PNG로 바꾼다. 몇 해 전 파워포인트는 webp를 읽지 못한다
  const m = new Image(); m.src = src; await m.decode();
  const u = Math.min(m.naturalWidth / pw, near / w * 1.4), c = document.createElement('canvas'), W = c.width = Math.max(1, Math.round(w * u)), H = c.height = Math.max(1, Math.round(h * u)), g = c.getContext('2d'); // u: 화면 1칸에 점 몇 개
  g.imageSmoothingQuality = 'high'; g.globalAlpha = o;
  if (cut) { g.scale(u, u); g.clip(new Path2D(cut)); g.setTransform(1, 0, 0, 1, 0, 0); } // 액자 밖을 잘라 낸 사람
  if (turn) { g.translate(W / 2, H / 2); g.rotate(turn); g.drawImage(m, -pw * u / 2, -ph * u / 2, pw * u, ph * u); g.setTransform(1, 0, 0, 1, 0, 0); } else g.drawImage(m, 0, 0, W, H);
  if (gray) { const d = g.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = .2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2]; g.putImageData(d, 0, 0); }
  return new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer());
}
export async function build(slides, title, loadFont) { // slides: collect가 돌려준 것들. loadFont: 파일 이름을 받아 글꼴 바이트를 돌려준다
  const p = slides[0].pal, head = FACES[slides[0].head].name, scheme = {};
  for (const [k, n] of [['hair', 'accent5'], ['mut', 'accent4'], ['tint', 'accent3'], ['deep', 'accent2'], ['hot', 'accent1'], ['tx', 'tx1'], ['bg', 'bg1']]) scheme[hex(p[k])] = n;
  let all = ''; const used = new Set(), look = o => { if (o.t === 'group') o.items.forEach(look); else if (o.t === 'text') for (const l of o.lines) for (const u of l.runs) { used.add(u.f); all += u.x; } };
  slides.forEach(s => s.items.forEach(look));
  const pics = new Map(), draws = [], each = o => { if (o.t === 'group') o.items.forEach(each); else if (o.t === 'pic') { const near = Math.ceil(o.w / 40) * 40, k = [o.src, near, o.turn, o.o, o.gray, o.cut].join(); if (!pics.has(k)) { pics.set(k, `image${pics.size + 1}.png`); draws.push(png({ ...o, near })); } o.file = '../media/' + pics.get(k); } }; // 같은 그림은 파일 하나로 함께 쓴다
  slides.forEach(s => s.items.forEach(each)); const shots = await Promise.all(draws);
  const han = /[\u3041-\u30ff]/.test(all) ? 'Yu Gothic' : /[가-힣]/.test(all) ? 'Malgun Gothic' : 'Microsoft YaHei'; // 일본어, 한국어, 중국어. 윈도우와 맥의 오피스에 모두 들어 있는 글꼴이다
  const fonts = [...used], kinds = [], which = slides.map(s => { const k = JSON.stringify([s.paper, s.deco]); let i = kinds.findIndex(q => q.k === k); if (i < 0) i = kinds.push({ k, s }) - 1; return i; });
  const xml = (n, v) => [n, TOP + v], rels = (n, list) => xml(n, `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([i, t, to, out]) => `<Relationship Id="${i}" Type="${/^http/.test(t) ? t : REL + '/' + t}" Target="${esc(to)}"${out ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`);
  const hold = `<p:sp><p:nvSpPr><p:cNvPr id="2" name="제목"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="${E(110)}" y="${E(134)}"/><a:ext cx="${E(1700)}" cy="${E(250)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:normAutofit/></a:bodyPr><a:lstStyle/><a:p><a:r><a:rPr lang="ko-KR"/><a:t>제목</a:t></a:r></a:p></p:txBody></p:sp>`;
  const lvl = (f, z) => `<a:lvl1pPr marL="0" indent="0" algn="l" defTabSz="914400" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/><a:defRPr sz="${z}" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+${f}-lt"/><a:ea typeface="+${f}-ea"/><a:cs typeface="+${f}-cs"/></a:defRPr></a:lvl1pPr>`;
  const bg = (c, d) => `<p:bg><p:bgPr>${`<a:solidFill>${scheme[hex(c)] ? `<a:schemeClr val="${scheme[hex(c)]}"/>` : `<a:srgbClr val="${hex(c)}"/>`}</a:solidFill>`}<a:effectLst/></p:bgPr></p:bg>${d}`;
  const font = n => `<a:latin typeface="${n}"/><a:ea typeface="${n}"/><a:cs typeface=""/>`, fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', now = new Date().toISOString().replace(/\.\d+/, '');
  const files = [
    xml('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="fntdata" ContentType="application/x-fontdata"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>${kinds.map((_, i) => `<Override PartName="/ppt/slideLayouts/slideLayout${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>`).join('')}${slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`),
    rels('_rels/.rels', [['rId1', 'officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']]),
    xml('docProps/core.xml', `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`),
    xml('docProps/app.xml', '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>insane slide</Application></Properties>'),
    xml('ppt/presentation.xml', `<p:presentation ${NS} embedTrueTypeFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${100 + i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/>${fonts.length ? `<p:embeddedFontLst>${fonts.map((f, i) => `<p:embeddedFont><p:font typeface="${FACES[f].name}"/><p:${FACES[f].bold ? 'bold' : 'regular'} r:id="rId${50 + i}"/></p:embeddedFont>`).join('')}</p:embeddedFontLst>` : ''}</p:presentation>`),
    rels('ppt/_rels/presentation.xml.rels', [['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'theme', 'theme/theme1.xml'], ...fonts.map((_, i) => [`rId${50 + i}`, 'font', `fonts/font${i + 1}.fntdata`]), ...slides.map((_, i) => [`rId${100 + i}`, 'slide', `slides/slide${i + 1}.xml`])]),
    xml('ppt/theme/theme1.xml', `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="insane slide"><a:themeElements><a:clrScheme name="insane slide">${[['dk1', p.tx], ['lt1', p.bg], ['dk2', p.deep], ['lt2', p.tint], ['accent1', p.hot], ['accent2', p.deep], ['accent3', p.tint], ['accent4', p.mut], ['accent5', p.hair], ['accent6', [1, 1, 1, 1]], ['hlink', p.hot], ['folHlink', p.mut]].map(([k, c]) => `<a:${k}><a:srgbClr val="${hex(c)}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="insane slide"><a:majorFont>${font(head)}</a:majorFont><a:minorFont>${font('Pretendard Medium')}</a:minorFont></a:fontScheme><a:fmtScheme name="insane slide"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${fill}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`),
    xml('ppt/slideMasters/slideMaster1.xml', `<p:sldMaster ${NS}><p:cSld>${bg(p.bg, '')}<p:spTree>${TREE}${hold}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst>${kinds.map((_, i) => `<p:sldLayoutId id="${2147483649 + i}" r:id="rId${i + 1}"/>`).join('')}</p:sldLayoutIdLst><p:txStyles><p:titleStyle>${lvl('mj', 5300)}</p:titleStyle><p:bodyStyle>${lvl('mn', 2200)}</p:bodyStyle><p:otherStyle>${lvl('mn', 1800)}</p:otherStyle></p:txStyles></p:sldMaster>`),
    rels('ppt/slideMasters/_rels/slideMaster1.xml.rels', [...kinds.map((_, i) => [`rId${i + 1}`, 'slideLayout', `../slideLayouts/slideLayout${i + 1}.xml`]), ['rId90', 'theme', '../theme/theme1.xml']]),
    ...kinds.flatMap(({ s }, i) => { const draw = writer(scheme, han, null, 100); return [xml(`ppt/slideLayouts/slideLayout${i + 1}.xml`, `<p:sldLayout ${NS} type="titleOnly" preserve="1"><p:cSld name="바탕 ${i + 1}">${bg(s.paper, '')}<p:spTree>${TREE}${s.deco.map(draw).join('')}${hold}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`), rels(`ppt/slideLayouts/_rels/slideLayout${i + 1}.xml.rels`, [['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']])]; }),
    ...slides.flatMap((s, i) => { const list = [['rId1', 'slideLayout', `../slideLayouts/slideLayout${which[i] + 1}.xml`]], draw = writer(scheme, han, (kind, to, out) => { const had = list.find(x => x[1] === kind && x[2] === to); if (had) return had[0]; list.push([`rId${list.length + 1}`, kind, to, out]); return list.at(-1)[0]; }); return [xml(`ppt/slides/slide${i + 1}.xml`, `<p:sld ${NS}><p:cSld><p:spTree>${TREE}${s.items.map(draw).join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`), rels(`ppt/slides/_rels/slide${i + 1}.xml.rels`, list)]; }),
    ...[...pics.values()].map((n, i) => ['ppt/media/' + n, shots[i]]),
    ...await Promise.all(fonts.map(async (f, i) => [`ppt/fonts/font${i + 1}.fntdata`, eot(new Uint8Array(await loadFont(FACES[f].file)))])),
  ];
  return zip(files);
}
