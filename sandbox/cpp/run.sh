tar -x -C /work || exit 1
exec 3>&1 1>/work/printed.txt
export TMPDIR=/work
if ! g++ -std=c++20 -O2 -w -I /runner -include harness.hpp main.cpp -o program 2>errors.txt; then
  # Hex avoids any JSON escaping in shell.
  printf '{"phase":"compile-error","hex":"%s"}\n' "$(grep -v '^In file included' errors.txt | head -c 3000 | od -An -v -tx1 | tr -d ' \n')" >&3
  exit 0
fi
printf '{"phase":"ready"}\n' >&3
exec ./program
