set -e
tar -x -C /work
# Results travel on fd 3. Anything the learner prints goes elsewhere.
exec 3>&1 1>/dev/null
exec python3 -B -S -X utf8 /runner/main.py
