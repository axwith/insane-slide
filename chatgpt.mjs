// ChatGPT로 로그인해서 본인 요금제로 만든다. OpenAI가 공개한 방식을 그대로 따랐다.
// https://developers.openai.com/siwc/token-sharing-open-source  (공개 소스이고 자기 컴퓨터에서 켜는 프로그램에만 허락된 방식이다. 파는 제품에 넣으려면 OpenAI에 따로 신청해야 한다)
import { createHash, createPublicKey, randomBytes, randomUUID, verify } from 'node:crypto';
import { load, save, Stop } from './store.mjs';

const AUTH = process.env.INSANE_SLIDE_AUTH || 'https://auth.openai.com'; // 시험할 때만 바꾼다
export const API = process.env.INSANE_SLIDE_OPENAI || 'https://api.openai.com/v1';
const RESOURCE = 'https://api.openai.com/v1', PLAN = 'chatgpt.tokens.use.direct', SCOPE = `openid profile email offline_access resource.invoke ${PLAN}`;
const NEW = 'dynamic_agent_client', b64 = b => Buffer.from(b).toString('base64url'), AGAIN = 'ChatGPT 로그인이 만료됐어요. 설정에서 다시 로그인해 주세요';
const post = async (to, body) => { const r = await fetch(AUTH + to, { method: 'POST', body: new URLSearchParams(body), signal: AbortSignal.timeout(20000) }); return [r, await r.json().catch(() => ({}))]; };
const pending = new Map(), LATE = 900000; // 로그인 화면에 가 있는 동안 기억할 것. 단추를 여러 번 눌러 탭이 여럿 열려도 어느 탭에서든 마칠 수 있다

export function login(port) { // 로그인 화면의 주소를 만든다. 한 번 로그인했던 계정이면 그때 받은 이름표(client_id)를 다시 쓴다. 그 이름표로 갔다가 돌아오지 못했으면 이번에는 새로 등록한다
  for (const [k, p] of pending) if (Date.now() - p.at > LATE) pending.delete(k);
  const s = load(), old = !s.chatgpt || [...pending.values()].some(p => p.client && p.client === s.chatgpt.client_id) ? {} : s.chatgpt, host = s.host || `urn:uuid:${randomUUID()}`, verifier = b64(randomBytes(48));
  if (!s.host) save({ host });
  const state = b64(randomBytes(24)), p = { verifier, nonce: b64(randomBytes(24)), client: old.client_id, sub: old.sub, back: `http://127.0.0.1:${port}/auth/callback`, at: Date.now() };
  pending.set(state, p);
  return `${AUTH}/api/accounts/authorize?` + new URLSearchParams({
    ...(old.client_id ? { client_id: old.client_id } : { client_id: NEW, agent_name_hint: 'insane slide' }),
    ext_agent_host_id: host, response_type: 'code', redirect_uri: p.back, scope: SCOPE, resource: RESOURCE,
    state, nonce: p.nonce, code_challenge_method: 'S256', code_challenge: b64(createHash('sha256').update(verifier).digest()),
  });
}

const fresh = m => { if (!load().chatgpt?.refresh_token) save({ chatgpt: null }); return new Error(m); }; // 옛 이름표로는 로그인할 수 없다. 버려 두면 다음에는 새로 등록한다
export async function callback(q) { // 로그인을 마치고 돌아왔다. q: 주소에 붙어 온 값
  const p = pending.get(q.get('state'));
  pending.delete(q.get('state'));
  if (!p || Date.now() - p.at > LATE) throw Object.assign(new Error('로그인 시간이 지났어요. 다시 로그인해 주세요.'), { stray: !p }); // stray: 모르는 로그인이다. 끝난 로그인의 탭을 새로 고침했거나, 그사이 앱을 다시 켰다
  if (q.get('error')) throw q.get('error') === 'access_denied' ? new Error('ChatGPT 로그인을 취소했어요.') : fresh(`ChatGPT에 로그인하지 못했어요. 다시 시도해 주세요. (${q.get('error').slice(0, 60)})`);
  const id = q.get('client_id') || p.client;
  if (!id || id === NEW || !q.get('code')) throw new Error('ChatGPT에 로그인하지 못했어요. 다시 시도해 주세요.');
  if (p.client && id !== p.client) throw fresh('이전과 다른 ChatGPT 계정이에요. 한 번 더 로그인하면 이 계정으로 연결돼요.');
  const [r, t] = await post('/api/accounts/oauth/token', { grant_type: 'authorization_code', client_id: id, code: q.get('code'), code_verifier: p.verifier, redirect_uri: p.back, resource: RESOURCE });
  if (!r.ok || !t.id_token || !t.access_token) throw fresh('ChatGPT에 로그인하지 못했어요. 다시 시도해 주세요.');
  const me = await check(t.id_token, id, p.nonce);
  if (p.sub && me.sub !== p.sub) throw fresh('이전과 다른 ChatGPT 계정이에요. 한 번 더 로그인하면 이 계정으로 연결돼요.');
  if (!String(t.scope).split(' ').includes(PLAN)) throw new Error('ChatGPT 요금제 사용을 허용해야 만들 수 있어요. 다시 로그인해서 허용해 주세요.');
  const first = !load().chatgpt;
  keep({ client_id: id, sub: me.sub }, t);
  pending.clear(); // 다른 탭에 남은 로그인은 이제 필요 없다
  return first;
}
const keep = (who, t) => save({ chatgpt: { ...who, access_token: t.access_token, refresh_token: t.refresh_token || who.refresh_token, scope: t.scope || who.scope, until: Date.now() + (t.expires_in || 3600) * 1000 } });

async function check(jwt, aud, nonce) { // 받은 신분증이 진짜 OpenAI가 이 로그인에 내준 것인지 확인한다
  const [h, b, s] = jwt.split('.'), read = x => JSON.parse(Buffer.from(x, 'base64url').toString()), head = read(h), me = read(b);
  const { keys } = await (await fetch(`${AUTH}/.well-known/jwks.json`, { signal: AbortSignal.timeout(20000) })).json(), key = keys.find(k => k.kid === head.kid);
  const ok = head.alg === 'RS256' && key && verify('RSA-SHA256', Buffer.from(`${h}.${b}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(s, 'base64url'))
    && me.iss === AUTH && [].concat(me.aud).includes(aud) && me.exp * 1000 > Date.now() && me.nonce === nonce && me.sub;
  if (!ok) throw new Error('ChatGPT 로그인 정보를 확인하지 못했어요. 다시 시도해 주세요.');
  return me;
}

let renewing = null; // 여러 AI가 함께 불러도 새 표는 한 번만 받는다. 표를 받을 때마다 옛것이 못 쓰게 되기 때문이다
export async function token(stale) { // 지금 쓸 수 있는 표. stale: 방금 거절당한 표
  if (renewing) return renewing;
  const c = load().chatgpt;
  if (!c?.refresh_token) throw new Stop(AGAIN);
  if (c.access_token !== stale && c.until - Date.now() > 120000) return c.access_token;
  return renewing = (async () => {
    const [r, t] = await post('/api/accounts/oauth/token', { grant_type: 'refresh_token', client_id: c.client_id, refresh_token: c.refresh_token, resource: RESOURCE });
    const now = load().chatgpt; // 기다리는 사이에 연결을 끊었거나 다른 창이 새 표를 받았으면 그쪽을 따른다
    if (now?.refresh_token !== c.refresh_token) { if (now?.refresh_token) return now.access_token; throw new Stop(AGAIN); }
    if (r.ok && t.access_token) return keep(c, t).chatgpt.access_token;
    if (!/invalid_grant|invalid_client|token_expired|invalid_refresh_token|refresh_token_(expired|invalidated|reused)/.test(JSON.stringify(t))) throw new Error(String(r.status)); // 잠깐 막힌 것이면 표를 버리지 않고 다시 해 본다
    save({ chatgpt: { client_id: c.client_id, sub: c.sub } }); // 못 쓰게 된 표만 버린다
    throw new Stop(AGAIN);
  })().finally(() => { renewing = null; });
}

export async function logout() { // OpenAI 쪽에서도 끊는다. 끊겼는지 확인하지 못하면 false
  const c = load().chatgpt;
  save({ chatgpt: null });
  if (!c?.refresh_token) return true;
  return post('/api/accounts/oauth/revoke', { token: c.refresh_token, token_type_hint: 'refresh_token', client_id: c.client_id }).then(([r]) => r.ok, () => false);
}
