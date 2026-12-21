tar -x -C /work || exit 1
if ! javac -J-Xmx192m -J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC -nowarn -cp /runner/classes -d /work Solution.java Main.java 2>errors.txt; then
  printf '{"phase":"compile-error","hex":"%s"}\n' "$(head -c 3000 errors.txt | od -An -v -tx1 | tr -d ' \n')"
  exit 0
fi
printf '{"phase":"ready"}\n'
exec java -Xmx256m -Xss64m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:-UsePerfData -cp /runner/classes:/work Main
