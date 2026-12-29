// insane slide 앱. 이 컴퓨터 안에서만 도는 서버(server.mjs)를 켜고, 그 화면을 창 하나로 보여 준다.
// 서버가 못 하는 일만 여기서 한다: 브라우저 열기, 다운로드 폴더에 넣고 보여 주기, PDF 만들기, 메뉴
import { app, BrowserWindow, Menu, dialog, nativeTheme, net, screen, session, shell } from 'electron';
import { randomBytes, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile, rm } from 'node:fs/promises';
import { format } from 'node:util';
import path from 'node:path';

const MAC = process.platform === 'darwin', KEY = randomBytes(24).toString('hex');
if (process.env.INSANE_SLIDE_DATA) app.setPath('userData', process.env.INSANE_SLIDE_DATA); // 시험할 때만 쓴다
if (!app.requestSingleInstanceLock()) app.exit(0); // 이미 켜져 있으면 그 창을 앞으로 부르고 이것은 끝낸다
const NEWEST = process.env.INSANE_SLIDE_NEWEST || 'https://github.com/axwith/insane-slide/releases/latest'; // 가장 최근 판의 주소(…/tag/v1.2.3)로 넘겨 준다
const DATA = app.getPath('userData'), RUNS = path.join(DATA, 'runs'), LOG = path.join(DATA, 'log.txt');
mkdirSync(DATA, { recursive: true }); rmSync(LOG, { force: true });
console.log = console.error = (...a) => { try { appendFileSync(LOG, `${new Date().toLocaleString('sv-SE')} ${format(...a)}\n`); } catch { /* 적지 못해도 일은 한다 */ } };
process.on('uncaughtException', e => console.log(e)); process.on('unhandledRejection', e => console.log(e));

let win = null, home = '', leaving = false;
function front() { // 창을 맨 앞으로 부른다. 윈도우는 뒤에 있던 앱이 스스로 앞에 나오는 것을 막고 작업 표시줄만 깜빡이게 하므로, 잠깐 맨 위에 올렸다가 내린다
  if (!win) return; if (win.isMinimized()) win.restore(); win.show();
  if (MAC) app.focus({ steal: true }); else { win.setAlwaysOnTop(true); win.focus(); win.setAlwaysOnTop(false); win.flashFrame(false); }
}
const web = url => { if (/^https?:\/\//.test(url)) shell.openExternal(url).catch(e => console.log(e)); };

async function pdf(html) { // 보이지 않는 창에 열어 한 장에 한 쪽씩 PDF로 옮긴다
  const f = path.join(app.getPath('temp'), `insane-slide-${randomUUID()}.html`), w = new BrowserWindow({ show: false, width: 1920, height: 1080, webPreferences: { sandbox: true, partition: 'pdf' } });
  try {
    await writeFile(f, html); w.webContents.on('will-navigate', e => e.preventDefault()); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    await w.loadFile(f); await w.webContents.executeJavaScript('document.fonts.ready.then(() => 1)');
    return await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true });
  } finally { w.destroy(); rm(f, { force: true }).catch(() => {}); }
}

function menu() { // 맥과 윈도우가 쓰는 말이 조금씩 다르다
  const line = { type: 'separator' }, say = (mac, win) => MAC ? mac : win;
  const old = { label: '발표자료 폴더 열기', click: () => { mkdirSync(RUNS, { recursive: true }); shell.openPath(RUNS); } };
  const set = { label: say('설정…', '설정'), accelerator: 'CmdOrCtrl+,', click: () => { front(); win?.webContents.executeJavaScript("dispatchEvent(new Event('settings'))").catch(() => {}); } };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(MAC ? [{ label: app.name, submenu: [{ role: 'about', label: 'insane slide에 관하여' }, line, set, line, { role: 'hide', label: 'insane slide 가리기' }, { role: 'hideOthers', label: '기타 가리기' }, { role: 'unhide', label: '모두 보기' }, line, { role: 'quit', label: 'insane slide 종료' }] }] : []),
    { label: '파일', submenu: MAC ? [old, line, { role: 'close', label: '윈도우 닫기' }] : [old, set, line, { role: 'quit', label: '종료' }] },
    { label: '편집', submenu: [{ role: 'undo', label: '실행 취소' }, { role: 'redo', label: say('실행 복귀', '다시 실행') }, line, { role: 'cut', label: say('오려두기', '잘라내기') }, { role: 'copy', label: say('복사하기', '복사') }, { role: 'paste', label: '붙여넣기' }, { role: 'selectAll', label: say('전체 선택', '모두 선택') }] },
    { label: '보기', submenu: [{ role: 'zoomIn', label: '확대' }, { role: 'zoomOut', label: '축소' }, { role: 'resetZoom', label: '실제 크기' }, line, { role: 'togglefullscreen', label: '전체 화면' }] },
  ]));
  app.setAboutPanelOptions({ applicationName: 'insane slide', applicationVersion: app.getVersion(), version: '', copyright: '그림 Microsoft Fluent Emoji (MIT). 글꼴 Pretendard, Paperlogy, Bagel Fat One, Hahmlet (OFL). 아이콘 Lucide (ISC).' });
}

function open() {
  const a = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    title: 'insane slide', width: Math.min(1360, a.width), height: Math.min(900, a.height), minWidth: 420, minHeight: 600, show: false, backgroundColor: '#0B0C10', autoHideMenuBar: true, acceptFirstMouse: true, // 맥: 뒤에 있던 창의 단추도 한 번에 눌린다
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false }, // 다른 창에 가려져 있어도 계속 만든다
  });
  win.once('ready-to-show', () => { if (!process.env.INSANE_SLIDE_HIDE) win.show(); });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { web(url); return { action: 'deny' }; }); // 출처나 설명서는 평소 쓰는 브라우저에서 연다
  win.webContents.on('will-navigate', e => { if (new URL(e.url).origin !== home) { e.preventDefault(); web(e.url); } });
  win.loadURL(home + '/').then(newer, e => console.log(e));
}

function newer() { // 켤 때 한 번, 새 버전이 나왔는지 본다. 보내는 것은 없고, 못 보면 그냥 넘어간다
  const q = net.request({ method: 'HEAD', url: NEWEST, redirect: 'manual', credentials: 'omit' });
  q.on('redirect', (code, method, url) => {
    const v = url.match(/\/tag\/v?(\d+\.\d+\.\d+)$/)?.[1];
    if (v && v.localeCompare(app.getVersion(), 'en', { numeric: true }) > 0) win?.webContents.executeJavaScript("dispatchEvent(new Event('newer'))").catch(() => {});
  });
  q.on('error', () => {}); q.on('response', r => r.on('data', () => {})); q.end();
}

app.on('second-instance', front);
app.on('window-all-closed', () => app.quit());
app.whenReady().then(async () => {
  nativeTheme.themeSource = 'dark'; menu();
  globalThis.fetch = (u, o) => net.fetch(u, { ...o, credentials: 'omit', cache: 'no-store' }); // 회사 인터넷처럼 프록시나 보안 인증서를 거쳐야 하는 곳에서도 브라우저처럼 나간다
  const S = session.defaultSession, server = await import('../server.mjs');
  S.setPermissionRequestHandler((w, what, ok) => ok(what === 'fullscreen'));
  S.on('will-download', (e, item) => { // 묻지 않고 다운로드 폴더에 넣고, 끝나면 그 파일을 보여 준다
    const { name, ext } = path.parse(item.getFilename()), dir = app.getPath('downloads'); let f = path.join(dir, name + ext);
    for (let k = 2; existsSync(f); k++) f = path.join(dir, `${name} (${k})${ext}`);
    item.setSavePath(f);
    item.once('done', (_, how) => { if (how === 'completed') shell.showItemInFolder(f); else dialog.showErrorBox('파일을 저장하지 못했어요', `다운로드 폴더에 저장할 수 없어요.\n${dir}`); });
  });
  home = await server.serve({ key: KEY, runs: RUNS, pdf, browse: web, open: d => shell.openPath(d), back: m => { win?.webContents.executeJavaScript(`dispatchEvent(new CustomEvent('back', { detail: ${JSON.stringify(m)} }))`).catch(e => console.log(e)); front(); } }); // back: 브라우저에서 로그인을 마쳤다. 화면을 새로 열지 않고 알리기만 해서, 만들던 것이나 만든 것이 그대로 남는다
  await S.cookies.set({ url: home, name: 'key', value: KEY, httpOnly: true, sameSite: 'strict' });
  app.on('before-quit', e => { if (leaving) return; leaving = true; e.preventDefault(); server.quit(); setTimeout(() => app.exit(0), 300); }); // 쓰고 있던 AI를 멈추고 나서 끝낸다
  open();
}).catch(e => { console.log(e); dialog.showErrorBox('insane slide를 실행하지 못했어요', String(e?.message || e)); app.exit(1); });
writeFileSync(LOG, `insane slide ${app.getVersion()} ${process.platform} ${process.arch}\n`);
