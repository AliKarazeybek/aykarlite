using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;

class AykarSetup {
  [STAThread]
  static void Main(string[] args) {
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    string dir = null;
    bool launch = true;
    foreach (string arg in args) {
      if (arg.StartsWith("/dir=", StringComparison.OrdinalIgnoreCase)) dir = arg.Substring(5).Trim().Trim('"');
      else if (string.Equals(arg, "/nolaunch", StringComparison.OrdinalIgnoreCase)) launch = false;
    }
    Application.Run(new InstallForm(dir, launch));
  }
}

class InstallForm : Form {
  readonly string requestedDir;
  readonly bool launch;
  readonly Label label;

  public InstallForm(string requestedDir, bool launch) {
    this.requestedDir = requestedDir;
    this.launch = launch;
    Text = "AykarLite";
    FormBorderStyle = FormBorderStyle.FixedDialog;
    MaximizeBox = false;
    MinimizeBox = false;
    StartPosition = FormStartPosition.CenterScreen;
    ClientSize = new System.Drawing.Size(460, 130);
    label = new Label();
    label.Dock = DockStyle.Fill;
    label.TextAlign = System.Drawing.ContentAlignment.MiddleCenter;
    label.Font = new System.Drawing.Font("Segoe UI", 12f);
    label.Text = "AykarLite kuruluyor...";
    Controls.Add(label);
    Shown += OnShown;
  }

  void OnShown(object sender, EventArgs e) {
    Application.DoEvents();
    try {
      string target = ResolveTarget();
      string temp = Path.Combine(Path.GetTempPath(), "aykarlite-setup-" + Guid.NewGuid().ToString("N"));
      Directory.CreateDirectory(temp);
      try {
        ExtractPayload(temp);
        string source = Path.Combine(temp, "app");
        if (!Directory.Exists(source)) source = temp;
        StopRunning(target);
        CopyTree(source, target);
        string version = ReadVersion(target);
        CreateShortcuts(target);
        RegisterApp(target, version);
      } finally {
        try { Directory.Delete(temp, true); } catch { }
      }
      label.Text = "Kurulum tamam.";
      Application.DoEvents();
      if (launch) {
        string electronExe = Path.Combine(target, "node_modules", "electron", "dist", "electron.exe");
        if (File.Exists(electronExe)) {
          Process.Start(new ProcessStartInfo {
            FileName = electronExe,
            Arguments = "\"" + target + "\"",
            WorkingDirectory = target,
            UseShellExecute = false
          });
        } else {
          string node = Path.Combine(target, "runtime", "node.exe");
          Process.Start(new ProcessStartInfo {
            FileName = node,
            Arguments = "launch-app.js",
            WorkingDirectory = target,
            UseShellExecute = false
          });
        }
      }
      Close();
    } catch (Exception ex) {
      MessageBox.Show(ex.Message, "AykarLite kurulumu", MessageBoxButtons.OK, MessageBoxIcon.Error);
      Close();
    }
  }

  string ResolveTarget() {
    if (!string.IsNullOrWhiteSpace(requestedDir)) {
      Directory.CreateDirectory(requestedDir);
      return requestedDir;
    }
    string preferred = @"C:\AykarLite";
    try {
      Directory.CreateDirectory(preferred);
      string probe = Path.Combine(preferred, ".write_test_" + Guid.NewGuid().ToString("N"));
      File.WriteAllText(probe, "ok");
      File.Delete(probe);
      return preferred;
    } catch {
      string fallback = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AykarLite");
      Directory.CreateDirectory(fallback);
      return fallback;
    }
  }

  static void ExtractPayload(string destDir) {
    string exePath = Process.GetCurrentProcess().MainModule.FileName;
    using (FileStream fs = File.OpenRead(exePath)) {
      if (fs.Length < 16) throw new InvalidDataException("Kurulum dosyasi eksik.");
      fs.Seek(-16, SeekOrigin.End);
      byte[] lenBuf = new byte[8];
      byte[] magic = new byte[8];
      if (fs.Read(lenBuf, 0, 8) != 8 || fs.Read(magic, 0, 8) != 8) throw new InvalidDataException("Kurulum dosyasi okunamadi.");
      if (Encoding.ASCII.GetString(magic) != "AYKRPKG1") throw new InvalidDataException("Bu dosya tam kurulum paketi degil.");
      long zipLen = BitConverter.ToInt64(lenBuf, 0);
      if (zipLen < 32 || zipLen > fs.Length - 16) throw new InvalidDataException("Kurulum paketi bozuk.");
      fs.Seek(-(16 + zipLen), SeekOrigin.End);
      string zipPath = Path.Combine(destDir, "payload.zip");
      using (FileStream zip = File.Create(zipPath)) {
        byte[] buffer = new byte[1024 * 256];
        long left = zipLen;
        while (left > 0) {
          int n = fs.Read(buffer, 0, (int)Math.Min(buffer.Length, left));
          if (n <= 0) throw new EndOfStreamException("Kurulum paketi yarim kaldi.");
          zip.Write(buffer, 0, n);
          left -= n;
        }
      }
      ZipFile.ExtractToDirectory(zipPath, Path.Combine(destDir, "app"));
    }
  }

  static bool KeepExisting(string name) {
    string lower = name.ToLowerInvariant();
    return lower == "aykarlite.db" || lower == "turco_store.db" || lower == "remote_url.txt" || lower.EndsWith(".db-wal") || lower.EndsWith(".db-shm") || lower.EndsWith(".bak");
  }

  static void CopyTree(string src, string dest) {
    Directory.CreateDirectory(dest);
    foreach (string dir in Directory.GetDirectories(src)) {
      string name = Path.GetFileName(dir);
      if (string.Equals(name, "backups", StringComparison.OrdinalIgnoreCase)) continue;
      CopyTree(dir, Path.Combine(dest, name));
    }
    foreach (string file in Directory.GetFiles(src)) {
      string name = Path.GetFileName(file);
      string destFile = Path.Combine(dest, name);
      if (File.Exists(destFile) && KeepExisting(name)) continue;
      File.Copy(file, destFile, true);
    }
  }

  static void StopRunning(string target) {
    try {
      string marker = target.ToLowerInvariant();
      foreach (string procName in new[] { "node", "electron" }) {
        foreach (Process process in Process.GetProcessesByName(procName)) {
          try {
            string cmd = process.MainModule != null ? process.MainModule.FileName : "";
            if (cmd != null && cmd.ToLowerInvariant().Contains(marker)) process.Kill();
          } catch { }
        }
      }
    } catch { }
  }

  static string ReadVersion(string target) {
    string versionFile = Path.Combine(target, "version.txt");
    if (File.Exists(versionFile)) {
      string text = File.ReadAllText(versionFile).Trim();
      if (text.Length > 0) return text;
    }
    return "1.5.17";
  }

  static string IconPath(string target) {
    string aykar = Path.Combine(target, "app_icon_aykar.ico");
    if (File.Exists(aykar)) return aykar;
    return Path.Combine(target, "app_icon_white_v4.ico");
  }

  static void CreateShortcuts(string target) {
    string node = Path.Combine(target, "runtime", "node.exe");
    string electronExe = Path.Combine(target, "node_modules", "electron", "dist", "electron.exe");
    string icon = IconPath(target);
    Type shellType = Type.GetTypeFromProgID("WScript.Shell");
    dynamic shell = Activator.CreateInstance(shellType);
    string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
    string startup = Environment.GetFolderPath(Environment.SpecialFolder.Startup);
    if (File.Exists(electronExe)) {
      SaveShortcut(shell, Path.Combine(desktop, "AykarLite.lnk"), electronExe, "\"" + target + "\"", target, icon, "AykarLite");
    } else {
      SaveShortcut(shell, Path.Combine(desktop, "AykarLite.lnk"), node, "launch-app.js", target, icon, "AykarLite");
    }
    SaveShortcut(shell, Path.Combine(startup, "AykarLite_Server.lnk"), node, "\"" + Path.Combine(target, "server.js") + "\"", target, icon, "AykarLite");
  }

  static void SaveShortcut(dynamic shell, string lnkPath, string node, string arguments, string target, string icon, string description) {
    dynamic lnk = shell.CreateShortcut(lnkPath);
    lnk.TargetPath = node;
    lnk.Arguments = arguments;
    lnk.WorkingDirectory = target;
    lnk.WindowStyle = 7;
    lnk.IconLocation = icon + ",0";
    lnk.Description = description;
    lnk.Save();
  }

  static void RegisterApp(string target, string version) {
    string icon = IconPath(target);
    string uninstall = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"" + Path.Combine(target, "uninstall.ps1") + "\"";
    long kb = 0;
    foreach (string file in Directory.GetFiles(target, "*", SearchOption.AllDirectories)) {
      try { kb += new FileInfo(file).Length / 1024; } catch { }
    }
    using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\AykarLite")) {
      key.SetValue("DisplayName", "AykarLite");
      key.SetValue("DisplayVersion", version);
      key.SetValue("Publisher", "Aykarprime");
      key.SetValue("InstallLocation", target);
      key.SetValue("DisplayIcon", icon);
      key.SetValue("UninstallString", uninstall);
      key.SetValue("NoModify", 1, RegistryValueKind.DWord);
      key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
      key.SetValue("EstimatedSize", (int)Math.Min(kb, int.MaxValue), RegistryValueKind.DWord);
    }
  }
}
