import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class Harness {
  static final int LIMIT = 200000;
  static final PrintStream RESULTS = System.out;
  static final ByteArrayOutputStream printed = new ByteArrayOutputStream() {
    @Override public synchronized void write(int b) { if (count < 2000) super.write(b); }
    @Override public synchronized void write(byte[] b, int off, int len) {
      int n = Math.min(len, 2000 - count);
      if (n > 0) super.write(b, off, n);
    }
  };
  static BufferedReader in;
  static StringTokenizer line = new StringTokenizer("");

  /** `value` is a one-slot box, `nanos` the measured time. */
  public interface Test { long run(Object[] value) throws Throwable; }

  public static void start(Runnable body) throws Exception {
    in = new BufferedReader(new FileReader("/work/cases.txt"));
    System.setOut(new PrintStream(printed, true, StandardCharsets.UTF_8));
    Thread t = new Thread(null, body, "main", 128L << 20);
    t.start();
    t.join();
    RESULTS.flush();
    Runtime.getRuntime().halt(0);
  }

  static String next() {
    try {
      while (!line.hasMoreTokens()) line = new StringTokenizer(in.readLine());
      return line.nextToken();
    } catch (IOException e) { throw new UncheckedIOException(e); }
  }
  public static int readInt() { return Integer.parseInt(next()); }
  public static boolean readBool() { return readInt() == 1; }
  public static String readString() {
    String hex = next();
    byte[] b = new byte[(hex.length() - 1) / 2];
    for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(hex, 1 + 2 * i, 3 + 2 * i, 16);
    return new String(b, StandardCharsets.UTF_8);
  }
  public static int[] readInts() {
    int[] a = new int[readInt()];
    for (int i = 0; i < a.length; i++) a[i] = readInt();
    return a;
  }
  public static String[] readStrings() {
    String[] a = new String[readInt()];
    for (int i = 0; i < a.length; i++) a[i] = readString();
    return a;
  }
  public static int[][] readGrid() {
    int[][] a = new int[readInt()][];
    for (int i = 0; i < a.length; i++) a[i] = readInts();
    return a;
  }
  public static ListNode readList() {
    ListNode dummy = new ListNode(), tail = dummy;
    for (int v : readInts()) tail = tail.next = new ListNode(v);
    return dummy.next;
  }
  public static TreeNode readTree() {
    TreeNode[] a = new TreeNode[readInt()];
    for (int i = 0; i < a.length; i++) {
      String s = next();
      a[i] = s.equals("null") ? null : new TreeNode(Integer.parseInt(s));
    }
    int child = 1;
    for (TreeNode n : a) if (n != null) {
      if (child < a.length) n.left = a[child++];
      if (child < a.length) n.right = a[child++];
    }
    return a.length == 0 ? null : a[0];
  }

  static void json(StringBuilder o, Object v) {
    if (v == null) o.append("null");
    else if (v instanceof String s) {
      o.append('"');
      for (char c : s.toCharArray()) {
        if (c == '"' || c == '\\') o.append('\\').append(c);
        else if (c < 32 || c > 126) o.append(String.format("\\u%04x", (int) c));
        else o.append(c);
      }
      o.append('"');
    } else if (v instanceof int[] a) {
      o.append('[');
      for (int i = 0; i < a.length; i++) { if (i > 0) o.append(','); o.append(a[i]); }
      o.append(']');
    } else if (v instanceof Object[] a) list(o, Arrays.asList(a));
    else if (v instanceof ListNode n) {
      List<Object> out = new ArrayList<>();
      for (; n != null; n = n.next) {
        out.add(n.val);
        if (out.size() > LIMIT) throw new IllegalStateException("The returned list loops back on itself.");
      }
      list(o, out);
    } else if (v instanceof TreeNode root) {
      List<Object> out = new ArrayList<>();
      LinkedList<TreeNode> q = new LinkedList<>(List.of(root));
      while (!q.isEmpty()) {
        TreeNode n = q.poll();
        out.add(n == null ? null : (Object) n.val);
        if (n != null) { q.add(n.left); q.add(n.right); }
        if (out.size() > LIMIT) throw new IllegalStateException("The returned tree loops back on itself.");
      }
      while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
      list(o, out);
    } else o.append(v);
  }
  static void list(StringBuilder o, List<?> items) {
    o.append('[');
    boolean first = true;
    for (Object x : items) { if (!first) o.append(','); first = false; json(o, x); }
    o.append(']');
  }

  public static boolean test(int i, boolean nodeResult, Test t) {
    printed.reset();
    StringBuilder o = new StringBuilder("{\"i\":").append(i);
    boolean ok = true;
    try {
      Object[] box = new Object[1];
      long nanos = t.run(box);
      o.append(",\"ms\":").append(nanos / 1e6).append(",\"v\":");
      if (box[0] == null && nodeResult) o.append("[]"); else json(o, box[0]);
    } catch (Throwable e) {
      ok = false;
      o = new StringBuilder("{\"i\":").append(i).append(",\"err\":");
      StringBuilder text = new StringBuilder(e.toString());
      int shown = 0;
      for (StackTraceElement f : e.getStackTrace())
        if ("Solution.java".equals(f.getFileName()) && shown++ < 6) text.append("\n  line ").append(f.getLineNumber()).append(", in ").append(f.getMethodName());
      json(o, text.toString());
    }
    System.out.flush();
    o.append(",\"out\":");
    json(o, printed.toString(StandardCharsets.UTF_8));
    RESULTS.println(o.append('}'));
    RESULTS.flush();
    return ok;
  }
}
