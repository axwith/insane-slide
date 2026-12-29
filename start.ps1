# 윈도우에서 켜는 일. "윈도우에서 켜기.bat"이 부른다
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Set-Location -LiteralPath $PSScriptRoot
function Good($exe) { if (-not (Test-Path -LiteralPath $exe)) { return $false }; $ErrorActionPreference = 'Continue'; try { & $exe --input-type=module -e 'process.exit(import.meta.dirname ? 0 : 1)' 2>$null | Out-Null } catch { return $false }; return $LASTEXITCODE -eq 0 } # 옛 PowerShell은 Stop일 때 바깥 프로그램이 오류 글을 한 줄만 내도 여기서 꺼진다

$found = Get-Command node -ErrorAction SilentlyContinue
$own = Join-Path $PSScriptRoot '.node/node.exe'
$node = if ($found -and (Good $found.Source)) { $found.Source } else { $own }
if (-not (Good $node)) {
  Write-Host 'insane slide를 실행하려면 Node.js 최신 버전이 필요해요.'
  $yes = Read-Host '지금 이 폴더에 다운로드할까요? 약 40MB이고 처음 한 번만 받아요. (엔터: 예, n: 아니오)'
  if ($yes -like 'n*') { Write-Host 'https://nodejs.org 에서 설치한 뒤 다시 실행해 주세요.'; exit 1 }
  $tmp = Join-Path $PSScriptRoot ('.node/' + [Guid]::NewGuid().ToString('N')) # 받는 동안 한 번 더 눌러도 섞이지 않게 저마다 다른 자리에 받는다
  try {
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null
    $from = 'https://nodejs.org/dist/latest-v24.x'
    $cpu = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
    $list = Join-Path $tmp 'list.txt'
    $web = New-Object Net.WebClient # Invoke-WebRequest는 폴더 이름에 대괄호가 있으면 받지 못한다
    $web.DownloadFile("$from/SHASUMS256.txt", $list)
    $line = Get-Content -LiteralPath $list | Where-Object { $_ -match "win-$cpu\.zip$" } | Select-Object -First 1
    $hash, $file = $line.Trim() -split '\s+'
    $zip = Join-Path $tmp $file
    Write-Host '다운로드하는 중...'
    $web.DownloadFile("$from/$file", $zip)
    if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $hash) { throw '다운로드한 파일이 손상됐어요' }
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $box = [IO.Compression.ZipFile]::OpenRead($zip) # node.exe 하나만 꺼낸다. 다 풀면 폴더 이름이 길어 윈도우가 멈출 수 있다
    try { [IO.Compression.ZipFileExtensions]::ExtractToFile(($box.Entries | Where-Object { $_.Name -eq 'node.exe' } | Select-Object -First 1), (Join-Path $tmp 'node.exe'), $true) } finally { $box.Dispose() }
    if (-not (Good $own)) { Move-Item -LiteralPath (Join-Path $tmp 'node.exe') -Destination $own -Force }
  } catch { Write-Host "다운로드하지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요. ($_)" }
  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  if (-not (Test-Path -LiteralPath $own)) { exit 1 }
  if (-not (Good $own)) { Write-Host '이 컴퓨터에서는 Node.js를 실행할 수 없어요. 64비트 Windows 10 이상이 필요해요.'; exit 1 }
}
& $node server.mjs --open
exit $LASTEXITCODE
