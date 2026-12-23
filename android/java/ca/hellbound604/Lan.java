package ca.hellbound604;
import java.net.*;
import java.util.*;
/** Finds other phones on the same Wi-Fi or hotspot with UDP. Plain Java, no Android classes, so it can be tested on a desktop. */
public class Lan {
  public interface In { void on(String ip, String msg); }
  static final int PORT = 46104; static final int MAX = 4000;
  private DatagramSocket s; private volatile boolean run; private final In in; private final int port;
  public Lan(In in) { this(in, PORT); }
  public Lan(In in, int port) { this.in = in; this.port = port; }
  public synchronized void start() {
    if (run) return;
    try { s = new DatagramSocket(null); s.setReuseAddress(true); s.setBroadcast(true); s.bind(new InetSocketAddress(port)); } catch (Exception e) { s = null; return; }
    run = true; final DatagramSocket me = s;
    Thread t = new Thread(new Runnable() { public void run() {
      byte[] b = new byte[MAX];
      while (run && !me.isClosed()) try {
        DatagramPacket p = new DatagramPacket(b, b.length); me.receive(p);
        String m = new String(p.getData(), 0, p.getLength(), "UTF-8");
        if (m.startsWith("HB604|")) in.on(p.getAddress().getHostAddress(), m.substring(6));
      } catch (Exception e) { if (!run) return; }
    } }, "lan"); t.setDaemon(true); t.start();
  }
  public synchronized void stop() { run = false; if (s != null) s.close(); s = null; }
  private void tx(final InetAddress a, final String m) {
    final DatagramSocket me = s; if (me == null) return;
    try { byte[] d = ("HB604|" + m).getBytes("UTF-8"); if (d.length <= MAX) me.send(new DatagramPacket(d, d.length, a, port)); } catch (Exception e) { /* network just went away */ }
  }
  public void send(final String ip, final String m) { new Thread(new Runnable() { public void run() {
    try { if (!ip.matches("[0-9a-fA-F.:]+")) return; tx(InetAddress.getByName(ip), m); } catch (Exception e) { } } }).start(); }
  public void beacon(final String m) { new Thread(new Runnable() { public void run() {
    for (InterfaceAddress i : addrs()) if (i.getBroadcast() != null) tx(i.getBroadcast(), m); } }).start(); }
  static List<InterfaceAddress> addrs() {
    List<InterfaceAddress> r = new ArrayList<>();
    try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) { String k = n.getName();
      if (!n.isUp() || n.isLoopback() || k.startsWith("rmnet") || k.startsWith("ccmni") || k.startsWith("tun") || k.startsWith("dummy")) continue;
      for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address) { if (k.startsWith("wlan") || k.startsWith("ap") || k.startsWith("swlan")) r.add(0, a); else r.add(a); } } } catch (Exception e) { }
    return r;
  }
  public static String ip() { List<InterfaceAddress> l = addrs(); return l.isEmpty() ? "" : l.get(0).getAddress().getHostAddress(); }
}
