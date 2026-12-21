import io, json, os, sys, threading, time, traceback

OUT = 3


def send(obj):
    data = (json.dumps(obj, allow_nan=False) + "\n").encode()
    while data:
        data = data[os.write(OUT, data):]


class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def to_list(a):
    head = None
    for v in reversed(a):
        head = ListNode(v, head)
    return head


def from_list(node, limit=200_000):
    out = []
    while node is not None:
        out.append(node.val)
        node = node.next
        if len(out) > limit:
            raise ValueError("The returned list loops back on itself.")
    return out


def to_tree(a):
    if not a:
        return None
    root = TreeNode(a[0])
    queue, i = [root], 1
    for node in queue:
        if i >= len(a):
            break
        for side in ("left", "right"):
            if i < len(a):
                if a[i] is not None:
                    child = TreeNode(a[i])
                    setattr(node, side, child)
                    queue.append(child)
                i += 1
    return root


def from_tree(root, limit=200_000):
    out, queue = [], [root]
    for node in queue:
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue += [node.left, node.right]
        if len(out) > limit:
            raise ValueError("The returned tree loops back on itself.")
    while out and out[-1] is None:
        out.pop()
    return out


DECODE = {"ListNode": to_list, "TreeNode": to_tree}
ENCODE = {"ListNode": from_list, "TreeNode": from_tree}


def learner_trace():
    kind, err, tb = sys.exc_info()
    frames = [f for f in traceback.extract_tb(tb) if f.filename.endswith("solution.py")]
    if len(frames) > 6:
        frames = frames[:3] + frames[-3:]
    where = "".join(f"  line {f.lineno}, in {f.name}\n    {f.line}\n" for f in frames)
    return (where + "".join(traceback.format_exception_only(kind, err)))[-2000:]


def main():
    with open("/work/job.json") as f:
        job = json.load(f)
    space = {"__name__": "solution", "ListNode": ListNode, "TreeNode": TreeNode}
    try:
        with open("/work/solution.py") as f:
            exec(compile(f.read(), "/work/solution.py", "exec"), space)
        fn = space.get(job["fn"])
        if not callable(fn):
            raise NameError(f"Define a function called {job['fn']}")
    except BaseException:
        send({"phase": "compile-error", "text": learner_trace()})
        return
    send({"phase": "ready"})
    for i, case in enumerate(job["cases"]):
        args = [DECODE.get(t, lambda x: x)(v) for t, v in zip(job["types"], case)]
        printed = io.StringIO()
        sys.stdout = printed
        try:
            start = time.perf_counter()
            value = fn(*args)
            ms = (time.perf_counter() - start) * 1000
            value = ENCODE.get(job["returns"], lambda x: x)(value)
            send({"i": i, "v": value, "ms": ms, "out": printed.getvalue()[:2000]})
        except BaseException:
            send({"i": i, "err": learner_trace(), "out": printed.getvalue()[:2000]})
            return


sys.setrecursionlimit(200_000)
threading.stack_size(128 * 1024 * 1024)
t = threading.Thread(target=main)
t.start()
t.join()
