#!/usr/bin/env sh
set -eu

root=${1:-"$(cd "$(dirname "$0")/.." && pwd)/.board-engines"}
mkdir -p "$root/katago" "$root/rapfi"
fetch_verified() {
  url=$1; destination=$2; checksum=$3
  if [ ! -f "$destination" ]; then
    curl --fail --location --retry 2 "$url" --output "$destination.tmp"
    mv "$destination.tmp" "$destination"
  fi
  printf '%s  %s\n' "$checksum" "$destination" | sha256sum -c -
}

fetch_archive_model() {
  model_name=$1; model_destination=$2; archive_checksum=$3; model_checksum=$4
  if [ ! -f "$model_destination" ]; then
    model_archive="$(dirname "$model_destination")/$model_name.zip"
    fetch_verified "https://katagoarchive.org/g170/neuralnets/selfplayhistory/$model_name.zip" "$model_archive" "$archive_checksum"
    unzip -p "$model_archive" "$model_name/model.txt.gz" > "$model_destination.tmp"
    printf '%s  %s\n' "$model_checksum" "$model_destination.tmp" | sha256sum -c -
    mv "$model_destination.tmp" "$model_destination"
  fi
  printf '%s  %s\n' "$model_checksum" "$model_destination" | sha256sum -c -
}

if [ "$(uname -m)" != x86_64 ] || ! grep -qw avx2 /proc/cpuinfo; then
  echo 'These pinned Linux builds require an x86_64 CPU with AVX2.' >&2
  exit 1
fi
kata=$root/katago
rapfi=$root/rapfi
fetch_verified 'https://github.com/lightvector/KataGo/releases/download/v1.19.0/katago-v1.19.0-eigenavx2-linux-x64.zip' "$kata/katago.zip" '26cd577b80600e07de45a691104fcdedd9e26b8709e2fb7af860ec90e5f18bac'
unzip -o -q "$kata/katago.zip" -d "$kata"
fetch_verified 'https://media.katagotraining.org/uploaded/networks/models/kata1/kata1-b6c96-s175395328-d26788732.txt.gz' "$kata/model.txt.gz" '48D6754DE3C4754F95BF6A5CA40957A49E5E915AAAEEDE133A17B9CCF8FA5FCB'
fetch_verified 'https://katagoarchive.org/g170/neuralnets/g170e-b10c128-s1141046784-d204142634.bin.gz' "$kata/strong-model.bin.gz" '1a8e05a4ea3fca20dab79410cbb566c760767fcdd2fa0b701cfe259a84cc8b04'
fetch_archive_model 'b6c96-s34290432-d5157105' "$kata/easy-model.txt.gz" '47f97b1e175c9b9b670292465394000d600d8c025933ba018f82428b30b482b5' 'bac546fab1dbaffef767cda6aa57755768efea85a4fef0f0457f7551c3819775'
fetch_archive_model 'b6c96-s80559872-d11739290' "$kata/medium-model.txt.gz" '9161265a0f2ebfcf7001aaadda650b16abb980a76bcda928bd4bcbbcf11dc8ad' '94ff07189b0e68f4889f5a84c569acb60ec3ccb79d85391b62bf438caba759a5'
fetch_verified 'https://katagoarchive.org/g170/neuralnets/g170-b10c128-s197428736-d67404019.bin.gz' "$kata/hard-model.bin.gz" '61bf2a03e3676352c05fb201e6205618cbfb809e53436cc29a549f0721dc3340'
if [ ! -f "$kata/board.cfg" ]; then
  cat > "$kata/board.cfg" <<'CFG'
numSearchThreads = 1
nnMaxBatchSize = 1
nnCacheSizePowerOfTwo = 15
nnMutexPoolSizePowerOfTwo = 12
logToStderr = false
logAllGTPCommunication = false
logSearchInfo = false
rules = chinese
komi = 7.5
maxVisits = 40
maxTime = 1
resignThreshold = -1.0
allowResignation = false
CFG
fi
fetch_verified 'https://github.com/dhbloo/rapfi/releases/download/250615/Rapfi-engine.7z' "$rapfi/Rapfi-engine.7z" '1a3e24024062a153ac079060ee9589a37c6bdd1ecc54fed3908793c519594e05'
7z x -y "-o$rapfi" "$rapfi/Rapfi-engine.7z" >/dev/null
chmod +x "$kata/katago" "$rapfi/pbrain-rapfi-linux-clang-avx2"
"$kata/katago" version
(cd "$rapfi" && printf 'START 15\nEND\n' | ./pbrain-rapfi-linux-clang-avx2)
