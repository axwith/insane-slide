// 어떤 AI를 골랐는지와 로그인 정보를 적어 두는 곳. 이 컴퓨터의 본인만 읽을 수 있는 파일 하나다.
import { readFileSync, writeFileSync, renameSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const HOME = process.env.INSANE_SLIDE_HOME || path.join(os.homedir(), '.insane-slide');
const FILE = path.join(HOME, 'ai.json');
export const load = () => { try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return {}; } };
export function save(change) { // 값이 null이면 지운다
  const all = Object.fromEntries(Object.entries({ ...load(), ...change }).filter(([, v]) => v !== null)), tmp = `${FILE}.${process.pid}`;
  mkdirSync(HOME, { recursive: true, mode: 0o700 });
  try { writeFileSync(tmp, JSON.stringify(all, null, 1), { mode: 0o600 }); renameSync(tmp, FILE); } catch (e) { rmSync(tmp, { force: true }); throw e; }
  return all;
}
export class Stop extends Error {} // 다시 불러도 소용없는 일. 사람이 무엇을 하면 되는지 적는다
