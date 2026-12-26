#!/bin/bash
# O progresso e as sessões continuam depois de reiniciar o servidor? (é o que acontece a cada publicação)
# uso: reinicio.sh /caminho/do/projeto [porta]
set -u; P=$(realpath "$1"); PORTA=${2:-8927}; EST=$(mktemp -d); U=http://127.0.0.1:$PORTA; export WRANGLER_SEND_METRICS=false CI=1; PID=0; AQUI=$(cd "$(dirname "$0")" && pwd)
sobe() { cd "$P" || exit 2; setsid npx wrangler dev --port "$PORTA" --inspector-port 0 --local --ip 127.0.0.1 --persist-to "$EST/e" >"$EST/log" 2>&1 & PID=$!; for i in $(seq 60); do curl -s -m 2 $U/api/health | grep -q '"ok":true' && return; sleep 1; done; echo "não subiu"; exit 2; }
desce() { kill -TERM -- -$PID 2>/dev/null; sleep 2; kill -KILL -- -$PID 2>/dev/null; sleep 1; }
trap 'desce; rm -rf "$EST"' EXIT; sobe; node "$AQUI/reinicio.mjs" antes $U "$EST/x.json" || exit 1; desce; sobe; node "$AQUI/reinicio.mjs" depois $U "$EST/x.json"
