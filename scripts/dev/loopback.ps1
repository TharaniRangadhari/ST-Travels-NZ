# Records what the PC is playing (the default speakers' mix, via WASAPI loopback) to a 16-bit mono
# WAV file, until a stop file appears. Used by demo-voice.mjs to record Edge's natural voices,
# which play outside the page and can't be recorded from it.
#   powershell -NoProfile -File scripts/dev/loopback.ps1 -Out voice.wav -Stop stop.flag
# Prints "STARTED <unix ms>" once recording, so callers can line up their own timestamps.
# Silence is kept: when nothing plays, Windows sends no audio, and the gap is filled with zeros.
param([Parameter(Mandatory)] [string] $Out, [Parameter(Mandatory)] [string] $Stop)
$ErrorActionPreference = "Stop"
Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCo {}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { int EnumAudioEndpoints(int flow, int mask, out IntPtr devices); int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice device); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object iface); }
[Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioClient {
  int Initialize(int shareMode, int flags, long bufferDuration, long periodicity, IntPtr format, IntPtr session);
  int GetBufferSize(out uint frames); int GetStreamLatency(out long latency); int GetCurrentPadding(out uint padding);
  int IsFormatSupported(int shareMode, IntPtr format, out IntPtr closest); int GetMixFormat(out IntPtr format);
  int GetDevicePeriod(out long def, out long min); int Start(); int Stop(); int Reset(); int SetEventHandle(IntPtr h);
  int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object service);
}
[Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioCaptureClient { int GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong devPos, out ulong qpc); int ReleaseBuffer(uint frames); int GetNextPacketSize(out uint frames); }

public static class Loopback {
  static void Check(int hr, string what) { if (hr < 0) throw new Exception(what + " failed: 0x" + hr.ToString("X8")); }
  public static void Record(string outFile, string stopFile) {
    var en = (IMMDeviceEnumerator)new MMDeviceEnumeratorCo();
    IMMDevice dev; Check(en.GetDefaultAudioEndpoint(0, 0, out dev), "GetDefaultAudioEndpoint");
    var iid = new Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"); object o;
    Check(dev.Activate(ref iid, 23, IntPtr.Zero, out o), "Activate");
    var client = (IAudioClient)o;
    IntPtr fmt; Check(client.GetMixFormat(out fmt), "GetMixFormat");
    int tag = Marshal.ReadInt16(fmt, 0), channels = Marshal.ReadInt16(fmt, 2), rate = Marshal.ReadInt32(fmt, 4), bits = Marshal.ReadInt16(fmt, 14), align = Marshal.ReadInt16(fmt, 12);
    bool isFloat = tag == 3 || (tag == -2 && Marshal.ReadInt32(fmt, 24) == 3);
    if (!(isFloat && bits == 32) && bits != 16) throw new Exception("Unsupported mix format: tag " + tag + ", " + bits + "-bit");
    Check(client.Initialize(0, 0x20000, 2000000, 0, fmt, IntPtr.Zero), "Initialize"); // shared, loopback, 200 ms
    var ciid = new Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"); object c;
    Check(client.GetService(ref ciid, out c), "GetService");
    var cap = (IAudioCaptureClient)c;
    var samples = new MemoryStream(); var w = new BinaryWriter(samples);
    long written = 0;
    double qpcToSec = 1.0 / 10000000.0;
    Check(client.Start(), "Start");
    long startTicks = (long)(System.Diagnostics.Stopwatch.GetTimestamp() * (10000000.0 / System.Diagnostics.Stopwatch.Frequency));
    Console.WriteLine("STARTED " + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()); Console.Out.Flush();
    while (!File.Exists(stopFile)) {
      Thread.Sleep(10);
      uint next; Check(cap.GetNextPacketSize(out next), "GetNextPacketSize");
      while (next > 0) {
        IntPtr data; uint frames, flags; ulong pos, qpc;
        Check(cap.GetBuffer(out data, out frames, out flags, out pos, out qpc), "GetBuffer");
        long at = (long)Math.Round(((long)qpc - startTicks) * qpcToSec * rate); // where this packet belongs
        if (at > written) { for (long i = written; i < at; i++) w.Write((short)0); written = at; }
        for (int f = 0; f < frames; f++) {
          double sum = 0;
          if ((flags & 2) == 0) for (int ch = 0; ch < channels; ch++) {
            int off = f * align + ch * (bits / 8);
            sum += isFloat ? BitConverter.ToSingle(BitConverter.GetBytes(Marshal.ReadInt32(data, off)), 0) : Marshal.ReadInt16(data, off) / 32768.0;
          }
          double v = Math.Max(-1, Math.Min(1, sum / channels));
          w.Write((short)(v * 32767)); written++;
        }
        Check(cap.ReleaseBuffer(frames), "ReleaseBuffer");
        Check(cap.GetNextPacketSize(out next), "GetNextPacketSize");
      }
    }
    // Pad to the stop time, so the file covers the whole session.
    long endTicks = (long)(System.Diagnostics.Stopwatch.GetTimestamp() * (10000000.0 / System.Diagnostics.Stopwatch.Frequency));
    long end = (long)((endTicks - startTicks) * qpcToSec * rate);
    for (long i = written; i < end; i++) w.Write((short)0);
    client.Stop();
    w.Flush();
    var pcm = samples.ToArray();
    using (var f = new BinaryWriter(File.Create(outFile))) {
      f.Write(new[] { 'R', 'I', 'F', 'F' }); f.Write(36 + pcm.Length); f.Write(new[] { 'W', 'A', 'V', 'E' });
      f.Write(new[] { 'f', 'm', 't', ' ' }); f.Write(16); f.Write((short)1); f.Write((short)1); f.Write(rate); f.Write(rate * 2); f.Write((short)2); f.Write((short)16);
      f.Write(new[] { 'd', 'a', 't', 'a' }); f.Write(pcm.Length); f.Write(pcm);
    }
    Console.WriteLine("SAVED " + outFile + " " + rate + " Hz");
  }
}
"@
[Loopback]::Record($Out, $Stop)
