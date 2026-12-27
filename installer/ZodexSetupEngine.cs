// Zodex Desktop full-app installer engine (native C#).
// Extracts the embedded Zodex-Desktop zip and creates Windows shortcuts.
using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace ZodexSetup
{
    internal static class SetupEngine
    {
        public const string Version = "2.2.0";

        public static void Install(string target, Action<string> log, Action<int> progress, bool desktopShortcut)
        {
            if (log == null) log = delegate(string m) { };
            if (progress == null) progress = delegate(int p) { };
            if (string.IsNullOrEmpty(target) || target.Trim().Length == 0) throw new Exception("Choose an install folder");
            string dest = Path.GetFullPath(target.Trim().Trim('"'));
            if (dest.Length <= 3) throw new Exception("Choose a folder on a drive, not the drive root");
            string prefix = dest.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            string[] protectedRoots = {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Zodex"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".zodex")
            };
            foreach (string folder in protectedRoots)
                if (prefix.StartsWith(folder + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                    throw new Exception("Choose an installation folder outside your Zodex profile.");
            Directory.CreateDirectory(dest);
            log("Installing Zodex Desktop v" + Version + " to " + dest);
            log("Extracting application files...");

            using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("Zodex.app.zip"))
            {
                if (s == null) throw new Exception("Embedded application payload missing from installer");
                using (ZipArchive zip = new ZipArchive(s, ZipArchiveMode.Read))
                {
                    int total = zip.Entries.Count;
                    int done = 0;
                    foreach (ZipArchiveEntry e in zip.Entries)
                    {
                        string name = e.FullName.Replace('\\', '/');
                        int slash = name.IndexOf('/');
                        string rel = slash >= 0 ? name.Substring(slash + 1) : name;
                        if (rel.Length > 0)
                        {
                            rel = rel.Replace('/', Path.DirectorySeparatorChar);
                            string full = Path.GetFullPath(Path.Combine(dest, rel));
                            if (!full.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) throw new Exception("Invalid package path");
                            foreach (string folder in protectedRoots)
                                if (full.StartsWith(folder + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                                    throw new Exception("Package cannot overwrite Zodex profile files.");
                            if (e.Name.Length == 0 || rel.EndsWith(Path.DirectorySeparatorChar.ToString()))
                            {
                                Directory.CreateDirectory(full);
                            }
                            else
                            {
                                Directory.CreateDirectory(Path.GetDirectoryName(full));
                                using (Stream es = e.Open())
                                using (FileStream fs = new FileStream(full, FileMode.Create, FileAccess.Write, FileShare.None, 65536))
                                {
                                    byte[] buf = new byte[65536];
                                    int r;
                                    while ((r = es.Read(buf, 0, buf.Length)) > 0) fs.Write(buf, 0, r);
                                }
                            }
                        }
                        done++;
                        if (done % 40 == 0 || done == total) progress((int)((long)done * 100L / total));
                        if (done % 1000 == 0) log("Extracted " + done + " / " + total + " items...");
                    }
                }
            }

            string exe = Path.Combine(dest, "Codex.exe");
            if (!File.Exists(exe)) throw new Exception("Install failed: Codex.exe was not extracted");
            string asar = Path.Combine(dest, "resources", "app.asar");
            string jb = Path.Combine(dest, "resources", "jailbreaks", "ojb", "GPT6LUNASOFT.txt");
            if (!File.Exists(asar)) throw new Exception("Install failed: resources\\app.asar missing");
            if (!File.Exists(jb)) throw new Exception("Install failed: bundled jailbreaks missing");
            log("Application files extracted (" + exe + ")");

            try
            {
                string startMenu = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Zodex Desktop.lnk");
                CreateShortcut(startMenu, exe, dest, exe, "Zodex Desktop");
                log("Created Start Menu shortcut");
            }
            catch (Exception ex) { log("Note: Start Menu shortcut skipped: " + ex.Message); }

            if (desktopShortcut)
            {
                try
                {
                    CreateDesktopShortcut(dest);
                    log("Created desktop shortcut");
                }
                catch (Exception ex) { log("Note: desktop shortcut skipped: " + ex.Message); }
            }
            progress(100);
            log("Zodex Desktop v" + Version + " installed successfully.");
        }

        public static void CreateDesktopShortcut(string target)
        {
            string dest = Path.GetFullPath(target.Trim().Trim('"'));
            string exe = Path.Combine(dest, "Codex.exe");
            string desktop = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Zodex Desktop.lnk");
            CreateShortcut(desktop, exe, dest, exe, "Zodex Desktop");
        }

        private static void CreateShortcut(string lnkPath, string targetPath, string workDir, string iconPath, string desc)
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) throw new Exception("WScript.Shell unavailable");
            object shell = Activator.CreateInstance(shellType);
            try
            {
                object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnkPath });
                Type scType = shortcut.GetType();
                scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
                scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workDir });
                scType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { iconPath + ",0" });
                scType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { desc });
                scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
                if (Marshal.IsComObject(shortcut)) Marshal.FinalReleaseComObject(shortcut);
            }
            finally
            {
                if (Marshal.IsComObject(shell)) Marshal.FinalReleaseComObject(shell);
            }
        }
    }
}
