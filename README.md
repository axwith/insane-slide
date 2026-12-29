# insane slide

주제 한 줄을 입력하면 AI 여러 명이 함께 발표자료를 만들고, 완성되면 PPT로 다운로드하는 앱입니다. 목차를 짜는 AI가 한 줄을 쓸 때마다 다른 AI가 그 슬라이드를 맡아 바로 만들기 시작하고, 그 과정이 화면에 그대로 보입니다.

**[slide.insane.co.kr](https://slide.insane.co.kr)** 에서 만드는 모습을 보고 바로 다운로드할 수 있습니다. 그림으로 된 안내는 [사용법.pdf](사용법.pdf)에 있습니다.

## 설치

- Windows 10과 11(64비트): [insane-slide-windows.exe](https://github.com/axwith/insane-slide/releases/latest/download/insane-slide-windows.exe)를 실행합니다.
- macOS 13 이상: [insane-slide-mac.dmg](https://github.com/axwith/insane-slide/releases/latest/download/insane-slide-mac.dmg)를 열어 앱을 Applications 폴더로 옮깁니다.

Apple과 Microsoft의 확인을 받지 않은 앱이라 처음 열 때 경고 창이 뜹니다.

- **Windows**: "Windows의 PC 보호" 창에서 `추가 정보`와 `실행`을 차례로 누릅니다. Edge로 받았다면 그 전에 파일을 한 번 막습니다. 다운로드 목록의 파일 옆 `…`에서 `유지`를 고르고, 다음 창에서 `삭제` 옆 화살표를 눌러 `그래도 계속`을 고릅니다. Windows 11의 "스마트 앱 컨트롤"이 켜져 있으면 열리지 않을 수 있고, 이 앱만 따로 허용하는 방법은 없습니다([Microsoft 설명](https://support.microsoft.com/ko-kr/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions)).
- **Mac**: 경고 창에서 `완료`를 누른 뒤 시스템 설정의 "개인정보 보호 및 보안"에서 `그래도 열기`를 누릅니다. 한 번 더 물으면 다시 `그래도 열기`를 누르고 Mac 암호를 입력합니다.

## AI 연결

이 앱에는 AI가 들어 있지 않습니다. 오른쪽 위 `설정`에서 쓰고 있는 AI를 하나 연결합니다.

| 연결하는 것 | 필요한 것 | 비용 |
|---|---|---|
| ChatGPT | Plus나 Pro 요금제. `Continue with ChatGPT`를 누르면 브라우저에서 로그인하고 앱으로 돌아옵니다. 이 컴퓨터의 Codex에 로그인해 두었다면 그것도 쓸 수 있습니다 | 요금제 사용량에서 차감 |
| Claude | 이 컴퓨터에 설치하고 로그인한 Claude Code | 요금제 사용량에서 차감 |
| API 키 | OpenAI, Anthropic, OpenRouter 중 한 곳의 키 | 사용한 만큼 |

키와 로그인 정보는 이 컴퓨터의 `~/.insane-slide/`에만 저장하고, 연결한 AI 회사가 아닌 곳에는 보내지 않습니다. 앱이 여는 화면은 앱 안에서만 열리며, 다른 브라우저나 프로그램에서는 쓸 수 없습니다.

앱을 켤 때 새 버전이 나왔는지 GitHub에 한 번 물어봅니다. 이때 주제나 로그인 정보는 보내지 않고, 새 버전이 있으면 화면에 알려 주기만 합니다. 사용 기록을 모으는 기능은 없습니다.

## 만들기

1. 주제를 입력하고 슬라이드 수(6, 10, 15, 20장)를 고른 뒤 `만들기`를 누릅니다. 만드는 동안에는 `중지`로 바뀝니다. 원고를 3,000자까지 붙여 넣어도 됩니다. 200자가 넘으면 원고에 있는 내용과 숫자만 씁니다.
   - **검색을 켜면** 에이전트들이 인터넷에서 찾은 사실로만 만들고 슬라이드마다 출처를 답니다. 원고를 붙여 넣었다면 원고와 찾은 사실을 함께 씁니다.
   - **검색을 끄면** AI가 아는 내용으로 더 빨리 만듭니다. "이번 주", "뉴스", "얼마" 같은 말이 있으면 자동으로 켜지고, 직접 바꾸면 그대로 둡니다.
2. 완성되면 `PPT 다운로드`를 누릅니다. 글자와 도형, 그림이 따로따로 들어 있어 파워포인트에서 바로 고칠 수 있습니다. `발표하기`, `PDF 저장`, `웹페이지 저장`도 있습니다.

만든 발표자료는 PPT까지 자동으로 저장됩니다. `설정`의 "내 발표자료"에서 `폴더 열기`를 누르면 볼 수 있습니다. 주제를 영어나 일본어 문장으로 쓰면 그 언어로 만듭니다.

## 걸리는 시간과 비용

2026년 12월 29일에 10장을 만들며 잰 값입니다. Claude Code와 Codex는 두 번씩, 나머지는 한 번씩 쟀습니다. AI 서버가 붐비면 더 걸립니다.

| | 검색 끔 | 검색 켬 |
|---|---|---|
| Claude Code | 9초 | 28초 |
| Codex | 10초 | 21초, 26초 |
| OpenRouter 키 | 14초, 51원 | 28초, 142원 |
| OpenAI 키 | 16초, 29원 | 33초, 364원 |

비용은 사용한 양에 그날 공개된 가격을 곱한 값입니다(1달러 1,335원). ChatGPT 로그인은 이전 버전에서 18초(검색 끔)와 23초(검색 켬)였고, 지금 버전으로는 다시 재지 않았습니다. Anthropic 키는 재지 않았습니다.

막 가입한 OpenRouter 계정은 며칠 동안 [1분에 부를 수 있는 횟수가 적어서](https://openrouter.ai/docs/api_reference/limits) 더 걸립니다. 한도에 걸리면 4분까지 기다렸다가 이어서 만들고, 더 걸리면 몇 분 뒤에 다시 시도하라고 알려 줍니다.

## 발표하기 전에 확인할 것

- **숫자와 사실.** 검색을 켜도 틀린 자료가 섞일 수 있습니다. 슬라이드를 눌러 크게 본 뒤 아래 출처를 누르면 원문이 열립니다.
- **예시와 가정.** 검색을 끄면 AI가 이해를 돕는 대화나 숫자를 넣기도 합니다. 실제로 있었던 일처럼 말하지 마세요.
- **노란색 느낌표.** AI가 끝까지 고치지 못한 슬라이드입니다. 파워포인트에서 직접 고치세요.

## 아직 확인하지 못한 것

- 무료 ChatGPT 계정. OpenAI [도움말](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)에는 소스를 공개한 도구를 모든 ChatGPT 사용자가 쓸 수 있다고 적혀 있지만, 이 앱으로 만들어 보지는 못했습니다.
- 인텔·AMD Windows 컴퓨터. 설치, 로그인, 만들기, 저장, 발표, 지우기는 ARM용 Windows 11 가상 컴퓨터에서 확인했습니다.
- Windows용 파워포인트, 키노트, 구글 슬라이드. PPT 파일은 Mac용 파워포인트에서 확인했습니다.
- 실제 OpenAI·Anthropic·OpenRouter 키. 각 회사 형식 그대로 중계 서버를 거쳐 시험했습니다.

## 지우기

- **Windows**: 설정의 "설치된 앱"에서 insane slide를 제거합니다. 로그인 정보도 함께 지워집니다.
- **Mac**: 앱의 `설정`에서 로그아웃한 뒤 Applications 폴더의 앱을 휴지통으로 옮깁니다.

만든 발표자료는 지워지지 않습니다. Windows는 `%APPDATA%\insane slide\runs`, Mac은 `~/Library/Application Support/insane slide/runs`에 있습니다.

## 다른 사람에게 나눠 줄 때

- 다운로드 페이지 주소를 알려 주면 됩니다. 쓰던 폴더를 통째로 주면 만든 발표자료까지 함께 갑니다.
- 로그인과 키는 각자 본인 것을 씁니다. 한 사람의 계정을 여럿이 나눠 쓰지 않습니다.
- ChatGPT 로그인은 OpenAI가 소스를 공개하고 자기 컴퓨터에서 실행하는 프로그램에 열어 둔 방식입니다([설명서](https://developers.openai.com/siwc/token-sharing-open-source)). 돈을 받는 제품이나 서버에 올려 두고 쓰는 서비스에 넣으려면 [OpenAI에 신청](https://openai.com/form/sign-in-with-chatgpt-interest/)해야 합니다.
- Claude 요금제는 본인이 자기 컴퓨터의 Claude Code에 로그인해서 쓸 때만 됩니다([설명서](https://code.claude.com/docs/en/legal-and-compliance)).

## 소스로 실행하기

Node.js 20.11 이상이 필요합니다.

```
npm install && npm start      앱으로 실행
npm run mac                   Mac 설치 파일 만들기
npm run win                   Windows 설치 파일 만들기
node server.mjs --open        앱 없이 브라우저에서 실행 (`맥에서 켜기`, `윈도우에서 켜기`를 더블클릭해도 됩니다)
```

Claude Code나 Codex에서 이 폴더를 열고 "회의록.txt로 발표자료 만들어 줘"처럼 말해도 됩니다. AI가 읽는 안내는 `AGENTS.md`에 있습니다.

| 파일 | 하는 일 |
|---|---|
| `app/main.mjs` | 앱 창, 메뉴, 다운로드, PDF |
| `server.mjs` | 화면을 내주고, 차례를 정해 AI를 부르고, 만든 것을 저장한다 |
| `ai.mjs`, `chatgpt.mjs`, `store.mjs` | Claude Code, Codex, ChatGPT 로그인, API 키로 AI를 부른다. 어떤 모델을 쓸지도 여기서 정한다 |
| `slide.mjs`, `AGENTS.md` | AI에게 말로 시킬 때 쓰는 명령과 안내 |
| `web/agent.js` | 조사, 목차, 슬라이드를 맡은 AI에게 주는 지시문, 슬라이드 종류 14가지, 색 8가지 |
| `web/deck.js`, `web/deck.css` | 슬라이드를 그리고, 글자가 넘치거나 겹치는지와 계산이 맞는지 검사한다 |
| `web/scene.js`, `web/obj/` | AI가 고른 그림을 어디에 얼마나 크게 놓을지 정한다. `obj/`에 그림 1,224개가 있다 |
| `web/pptx.js` | 화면에 그린 슬라이드를 파워포인트 파일로 옮긴다 |
| `web/app.js`, `web/app.css` | 만드는 과정을 보여 주는 화면과 설정 |

## 라이선스

소스 코드는 [MIT License](LICENSE)입니다. 슬라이드에 들어가는 그림은 Microsoft의 [Fluent Emoji](https://github.com/microsoft/fluentui-emoji)(MIT License)를 키운 것이고, 글꼴(Pretendard, Paperlogy, Bagel Fat One, Hahmlet)은 SIL Open Font License, 아이콘(Lucide)은 ISC License입니다. 원문은 `licenses/`에 있습니다. OpenAI 로고는 OpenAI의 것이고, ChatGPT 로그인 버튼과 안내에만 씁니다.

OpenAI, Anthropic, Microsoft, Apple이 만들거나 보증한 프로그램이 아닙니다.
