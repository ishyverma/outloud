#!/bin/bash
# Runs one program inside a throwaway virtual machine, as root:
#   start.sh <language> <gzipped tar of files>
# The machine is already cut off from the network and deleted afterwards. This
# adds the same walls the Docker sandbox has, so a program meets the same limits.
top=/sys/fs/cgroup
box=$top/program
# Limits need a group of their own, and the group above it has to be empty first.
if ! grep -q memory $top/cgroup.subtree_control; then
  mkdir -p $top/rest
  for _ in 1 2 3; do
    while read -r pid; do echo "$pid" > $top/rest/cgroup.procs; done < $top/cgroup.procs
  done 2>/dev/null
  echo '+memory +pids' > $top/cgroup.subtree_control || exit 125
fi
if [ -d $box ]; then
  echo 1 > $box/cgroup.kill
  until rmdir $box 2>/dev/null; do sleep 0.02; done
fi
mkdir $box || exit 125
echo 512M > $box/memory.max || exit 125
echo 0 > $box/memory.swap.max
echo 64 > $box/pids.max

gzip -dc "$2" | (
  echo $BASHPID > $box/cgroup.procs || exit 125
  exec prlimit --nofile=256 --core=0 --fsize=50331648 --stack=134217728 \
    bwrap --unshare-pid --unshare-net --unshare-ipc --unshare-uts --unshare-cgroup \
    --die-with-parent --new-session --hostname sandbox \
    --clearenv --setenv PATH /usr/local/bin:/usr/bin:/bin --setenv LANG C.UTF-8 \
    --ro-bind /usr /usr --symlink usr/bin /bin --symlink usr/lib /lib --symlink usr/lib64 /lib64 \
    --perms 0755 --dir /etc --ro-bind /etc/alternatives /etc/alternatives --ro-bind /etc/ld.so.cache /etc/ld.so.cache \
    --ro-bind /etc/java-21-openjdk /etc/java-21-openjdk \
    --ro-bind "/runner/$1" /runner --proc /proc --dev /dev \
    --perms 0777 --size 67108864 --tmpfs /work --remount-ro /dev --remount-ro / --chdir /work \
    setpriv --reuid=65534 --regid=65534 --clear-groups --bounding-set=-all --no-new-privs \
    sh /runner/run.sh
)
code=$?
grep -q '^oom_kill [1-9]' $box/memory.events && code=137
exit $code
