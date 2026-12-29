#!/bin/zsh
# 두 번 누르면 프로그램이 켜지고 브라우저가 열린다. 이 창을 닫으면 꺼진다.
cd "${0:A:h}" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
halt() { print -r -- "$1"; [[ -t 0 ]] && read -k1 "?아무 키나 누르면 창이 닫혀요."; exit 1; }
good() { "$1" -e 'process.exit(import.meta.dirname ? 0 : 1)' --input-type=module 2>/dev/null; }   # 너무 오래된 판이 아닌지 본다

node=$(command -v node)
{ [[ -n $node ]] && good "$node"; } || node=$PWD/.node/bin/node
if ! good "$node"; then
  echo "insane slide를 실행하려면 Node.js 최신 버전이 필요해요."
  read "yes?지금 이 폴더에 다운로드할까요? 약 50MB이고 처음 한 번만 받아요. (엔터: 예, n: 아니오) "
  [[ $yes == [nN]* ]] && halt "https://nodejs.org 에서 설치한 뒤 다시 실행해 주세요."
  from=https://nodejs.org/dist/latest-v24.x cpu=${$(uname -m)/x86_64/x64} tmp=$(mktemp -d) || halt "임시 폴더를 만들지 못했어요."
  trap 'rm -rf "$tmp"' EXIT
  line=$(curl -fsSL $from/SHASUMS256.txt | grep "darwin-$cpu.tar.gz$") || halt "다운로드하지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요."
  file=${line##* }
  curl -#fL -o $tmp/$file $from/$file || halt "다운로드하지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요."
  (cd $tmp && print -r -- "$line" | shasum -a 256 -c - >/dev/null) || halt "다운로드한 파일이 손상됐어요. 다시 실행해 주세요."
  mkdir -p .node/bin && tar xzf $tmp/$file -C $tmp --strip-components 1 "${file%.tar.gz}/bin/node" && mv -f $tmp/bin/node $node || halt "압축을 풀지 못했어요."
  rm -rf $tmp
fi
"$node" server.mjs --open || halt ""
