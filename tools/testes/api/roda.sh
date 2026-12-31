#!/bin/bash
# Sobe uma cópia do projeto num banco local novo, roda os testes e desliga só o que subiu.
# uso: roda.sh /caminho/do/projeto [porta] [opções dos testes, ex.: --compara base.json]
# O projeto precisa ter node_modules com o wrangler. Nada é publicado: --local e banco em pasta temporária.
set -u; P=$(realpath "$1"); PORTA=${2:-8923}; shift 2 2>/dev/null || shift $#; AQUI=$(cd "$(dirname "$0")" && pwd); EST=$(mktemp -d); LOG=$EST/wrangler.log
if curl -s -m 1 "127.0.0.1:$PORTA/" >/dev/null; then echo "porta $PORTA ocupada"; exit 2; fi
ORIG=$PWD; cd "$P" || exit 2; export WRANGLER_SEND_METRICS=false CI=1
setsid npx wrangler dev --port "$PORTA" --inspector-port 0 --local --ip 127.0.0.1 --persist-to "$EST/estado" --var SELO_JA:1 >"$LOG" 2>&1 & PID=$!
trap 'kill -TERM -- -$PID 2>/dev/null; sleep 1; kill -KILL -- -$PID 2>/dev/null; rm -rf "$EST"' EXIT
for i in $(seq 60); do curl -s -m 2 "127.0.0.1:$PORTA/api/health" | grep -q '"ok":true' && break; sleep 1; [ "$i" = 60 ] && { echo "o servidor não subiu:"; tail -30 "$LOG"; exit 2; }; done
cd "$ORIG"; node "$AQUI/testes.mjs" --url "http://127.0.0.1:$PORTA" --vazio "$@"; R=$?
if [ -f "$AQUI/oficina.mjs" ]; then node "$AQUI/oficina.mjs" --url "http://127.0.0.1:$PORTA" || R=1; fi
if [ -f "$AQUI/trapacas.mjs" ]; then node "$AQUI/trapacas.mjs" --url "http://127.0.0.1:$PORTA" || R=1; fi
if [ -f "$AQUI/seguranca.mjs" ]; then node "$AQUI/seguranca.mjs" --url "http://127.0.0.1:$PORTA" || R=1; fi
ER=$(grep -cE "\[ERROR\]|Uncaught|^erro " "$LOG"); echo "Erros no registro do servidor: $ER"; [ "$ER" != 0 ] && grep -E "\[ERROR\]|Uncaught|^erro " "$LOG" | sort | uniq -c | sort -rn | head -12; exit $R
