set -e
tar -x -C /work
exec 3>&1 1>/dev/null
exec node --stack-size=30000 --max-old-space-size=200 --disable-proto=delete /runner/main.cjs
