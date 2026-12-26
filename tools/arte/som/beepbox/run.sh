for s in $1; do node -r ./pre.js m.js $s && python3 mix.py $s; done
