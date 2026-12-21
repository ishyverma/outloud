// Rebuilds seccomp.json from Docker's published default profile.
// Usage: node sandbox/seccomp.build.ts path/to/moby/profiles/seccomp/default.json
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2];
if (!source) throw new Error('Pass the path to the default profile.');

/** Calls the default profile allows that no solution to a coding problem needs. */
const removed = new Set(
  `ptrace process_vm_readv process_vm_writev kcmp pidfd_getfd pidfd_open pidfd_send_signal
   socket connect bind listen accept accept4 getpeername getsockname getsockopt setsockopt
   sendto recvfrom sendmsg recvmsg sendmmsg recvmmsg shutdown socketcall
   shmget shmat shmctl shmdt semget semop semctl semtimedop semtimedop_time64
   msgget msgsnd msgrcv msgctl ipc
   mq_open mq_unlink mq_timedsend mq_timedreceive mq_notify mq_getsetattr
   io_setup io_submit io_getevents io_cancel io_destroy io_pgetevents
   fanotify_mark inotify_init inotify_init1 inotify_add_watch inotify_rm_watch
   name_to_handle_at splice tee vmsplice landlock_create_ruleset landlock_add_rule
   landlock_restrict_self memfd_secret mknod mknodat setxattr lsetxattr fsetxattr
   cachestat map_shadow_stack`.split(/\s+/),
);

interface Rule {
  names: string[];
  includes?: { caps?: string[] };
}
const profile = JSON.parse(readFileSync(source, 'utf8')) as { syscalls: Rule[] };
profile.syscalls = profile.syscalls
  // The sandbox holds no capabilities, so rules that need one can only add risk.
  .filter((r) => !r.includes?.caps?.length)
  .map((r) => ({ ...r, names: r.names.filter((n) => !removed.has(n)) }))
  .filter((r) => r.names.length);
writeFileSync(`${import.meta.dirname}/seccomp.json`, `${JSON.stringify(profile, null, 2)}\n`);
