// 브라우저를 연다. 맥, 윈도우, 리눅스마다 여는 명령이 다르다. 열었으면 true
import { spawn } from 'node:child_process';
export const browse = url => new Promise(ok => {
  const [cmd, ...list] = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', url] : ['xdg-open', url];
  const p = spawn(cmd, list, { stdio: 'ignore', detached: true });
  p.on('spawn', () => { p.unref(); ok(true); });
  p.on('error', () => { console.log(`브라우저를 열지 못했어요. 이 주소를 브라우저에 직접 붙여 넣어 주세요: ${url}`); ok(false); });
});
