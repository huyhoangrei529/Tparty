param([string]$EngineRoot = (Join-Path $PSScriptRoot '../.board-engines'),[switch]$InstallEliteGoModel)
$ErrorActionPreference = 'Stop'
$EngineRoot = [IO.Path]::GetFullPath($EngineRoot)
function Get-VerifiedAsset($url, $path, $hash) {
  if (!(Test-Path -LiteralPath $path)) {
    Invoke-WebRequest -Uri $url -OutFile $path
  }
  if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hash) {
    throw "Checksum mismatch: $path"
  }
}
function Get-VerifiedArchiveModel($name, $path, $archiveHash, $modelHash) {
  if (!(Test-Path -LiteralPath $path)) {
    $archive = Join-Path (Split-Path -Parent $path) "$name.zip"
    Get-VerifiedAsset "https://katagoarchive.org/g170/neuralnets/selfplayhistory/$name.zip" $archive $archiveHash
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($archive)
    try {
      $entry = $zip.GetEntry("$name/model.txt.gz")
      if (!$entry) { throw "Model missing from archive: $name" }
      [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, "$path.tmp", $true)
    } finally { $zip.Dispose() }
    if ((Get-FileHash -LiteralPath "$path.tmp" -Algorithm SHA256).Hash -ne $modelHash) { throw "Checksum mismatch: $path.tmp" }
    Move-Item -LiteralPath "$path.tmp" -Destination $path
  }
  if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $modelHash) { throw "Checksum mismatch: $path" }
}
$kata = Join-Path $EngineRoot 'katago'
$rapfi = Join-Path $EngineRoot 'rapfi'
New-Item -ItemType Directory -Path $kata,$rapfi -Force | Out-Null
if (!(Test-Path (Join-Path $kata 'katago.exe'))) {
  $archive = Join-Path $kata 'katago.zip'
  Get-VerifiedAsset 'https://github.com/lightvector/KataGo/releases/download/v1.19.0/katago-v1.19.0-eigenavx2-windows-x64.zip' $archive '7588BD946392F8D7F6DC84BBF4420BCD03C6176BB31A2CA38E69DB63A23A89ED'
  Expand-Archive -LiteralPath $archive -DestinationPath $kata
}
Get-VerifiedAsset 'https://media.katagotraining.org/uploaded/networks/models/kata1/kata1-b6c96-s175395328-d26788732.txt.gz' (Join-Path $kata 'model.txt.gz') '48D6754DE3C4754F95BF6A5CA40957A49E5E915AAAEEDE133A17B9CCF8FA5FCB'
Get-VerifiedAsset 'https://katagoarchive.org/g170/neuralnets/g170e-b10c128-s1141046784-d204142634.bin.gz' (Join-Path $kata 'strong-model.bin.gz') '1A8E05A4EA3FCA20DAB79410CBB566C760767FCDD2FA0B701CFE259A84CC8B04'
if ($InstallEliteGoModel) {
  Get-VerifiedAsset 'https://katagoarchive.org/g170/neuralnets/g170e-b15c192-s1305382144-d335919935.bin.gz' (Join-Path $kata 'elite-model.bin.gz') 'B9A6541B4CBE040BBDFDEB488A70324C2640EE771AD5348381208AD7BB20F93B'
}
Get-VerifiedArchiveModel 'b6c96-s34290432-d5157105' (Join-Path $kata 'easy-model.txt.gz') '47F97B1E175C9B9B670292465394000D600D8C025933BA018F82428B30B482B5' 'BAC546FAB1DBAFFEF767CDA6AA57755768EFEA85A4FEF0F0457F7551C3819775'
Get-VerifiedArchiveModel 'b6c96-s80559872-d11739290' (Join-Path $kata 'medium-model.txt.gz') '9161265A0F2EBFCF7001AAADDA650B16ABB980A76BCDA928BD4BCBBCF11DC8AD' '94FF07189B0E68F4889F5A84C569ACB60EC3CCB79D85391B62BF438CABA759A5'
Get-VerifiedAsset 'https://katagoarchive.org/g170/neuralnets/g170-b10c128-s197428736-d67404019.bin.gz' (Join-Path $kata 'hard-model.bin.gz') '61BF2A03E3676352C05FB201E6205618CBFB809E53436CC29A549F0721DC3340'
$config = Join-Path $kata 'board.cfg'
if (!(Test-Path -LiteralPath $config)) {
@"
numSearchThreads = 1
nnMaxBatchSize = 1
nnCacheSizePowerOfTwo = 15
nnMutexPoolSizePowerOfTwo = 12
logToStderr = false
logAllGTPCommunication = false
logSearchInfo = false
rules = chinese
maxVisits = 40
maxTime = 1
resignThreshold = -1.0
allowResignation = false
"@ | Set-Content -LiteralPath $config -Encoding ascii
}
if (!(Test-Path (Join-Path $rapfi 'pbrain-rapfi-windows-avx2.exe'))) {
  $archive = Join-Path $rapfi 'Rapfi-engine.7z'
  Get-VerifiedAsset 'https://github.com/dhbloo/rapfi/releases/download/250615/Rapfi-engine.7z' $archive '1A3E24024062A153AC079060EE9589A37C6BDD1ECC54FED3908793C519594E05'
  tar -xf $archive -C $rapfi
  if ($LASTEXITCODE -ne 0) { throw 'Failed to extract Rapfi archive.' }
}
& (Join-Path $kata 'katago.exe') version
Write-Output "Board game engines installed in $EngineRoot"
