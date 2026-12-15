// Zodex Desktop Setup Wizard - classic Windows wizard UI (C# WinForms, no Python).
// Usage:
//   Zodex-Setup.exe                               -> wizard (full app install)
//   Zodex-Setup.exe --install <dir>               -> silent extract (no shortcuts)
//   Zodex-Setup.exe --install <dir> --shortcuts   -> silent extract + shortcuts
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using ZodexWizard;

namespace ZodexSetup
{
    internal sealed class SetupWizardForm : WizardFormBase
    {
        private int step;
        private bool accepted;
        private bool installed;
        private bool wantDesktopShortcut = true;
        private bool wantLaunchAfterInstall = true;
        private string lastError = "";
        private string targetFolder = "";

        private CheckBox acceptBox;
        private TextBox folderBox;
        private CheckBox desktopBox;
        private CheckBox launchBoxConfirm;
        private CheckBox launchBoxFinish;
        private Label folderStatus;
        private Label confirmFolder;
        private Label confirmShortcut;
        private TextBox logBox;
        private ProgressBar progressBar;
        private Label progressLabel;

        public SetupWizardForm()
            : base("Zodex Desktop Setup Wizard", "ZODEX", "DESKTOP SETUP", "v" + SetupEngine.Version)
        {
            ShowStep(0);
        }

        private static string DefaultInstallDir()
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            return Path.Combine(local, "Programs\\Zodex");
        }

        private void ClearContent()
        {
            acceptBox = null;
            folderBox = null;
            desktopBox = null;
            launchBoxConfirm = null;
            launchBoxFinish = null;
            folderStatus = null;
            confirmFolder = null;
            confirmShortcut = null;
            logBox = null;
            progressBar = null;
            progressLabel = null;
        }

        private void ShowStep(int s)
        {
            step = s;
            ClearContent();
            Busy = (s == 3);

            if (s == 0)
            {
                ResetStep("Welcome to the Zodex Desktop Setup Wizard");
                AddLabel("This wizard will install the standalone Zodex Desktop " + SetupEngine.Version + " application on your computer.",
                    18, 72, 342, 34, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("It installs a full Codex Desktop copy with BYOK:",
                    18, 110, 342, 18, WizardTheme.BoldFont, WizardTheme.BodyText);
                AddLabel("\u2022 Full standalone Codex Desktop copy (BYOK, any compatible endpoint)\r\n"
                    + "\u2022 Zylo API tab inside Settings (XINGCHIAPI is the default provider)\r\n"
                    + "\u2022 GPT-only models, Discord RPC, slash commands, bundled jailbreaks\r\n"
                    + "\u2022 Isolated ~/.zodex data folder - never touches ~/.codex",
                    26, 128, 334, 76, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("WARNING: Jailbreaking XINGCHIAPI leads to an instant permanent account ban. Switch to another provider before using /jailbreak prompts.",
                    18, 208, 342, 40, WizardTheme.BoldFont, WizardTheme.Danger);

                acceptBox = AddCheckBox("I own a licensed copy of Codex Desktop and accept the Legal Notice (LEGAL.md): Zodex is an unofficial standalone copy, not affiliated with OpenAI, XINGCHIAPI or Discord, and I will use it lawfully.",
                    18, 248, 342, 64);
                acceptBox.Checked = accepted;
                acceptBox.CheckedChanged += delegate
                {
                    accepted = acceptBox.Checked;
                    NextButton.Enabled = accepted;
                    AcceptButton = accepted ? NextButton : null;
                };
                SetButtons(true, false, "Next >", accepted, true, true, true);
                SetHint("To continue, click Next.");
                AcceptButton = accepted ? NextButton : null;
            }
            else if (s == 1)
            {
                ResetStep("Choose Install Location");
                AddLabel("Select the folder where Zodex Desktop will be installed.",
                    18, 72, 342, 18, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("Destination folder:", 18, 100, 342, 18, WizardTheme.BoldFont, WizardTheme.BodyText);

                folderBox = new TextBox();
                folderBox.Bounds = new Rectangle(18, 120, 262, 24);
                folderBox.Font = new Font("Tahoma", 9F);
                folderBox.Text = string.IsNullOrEmpty(targetFolder) ? DefaultInstallDir() : targetFolder;
                folderBox.TextChanged += delegate { if (folderStatus != null) folderStatus.Text = ""; };
                ContentPanel.Controls.Add(folderBox);

                Button browse = AddButton("Browse...", 288, 119, 72, 26);
                browse.Click += delegate
                {
                    using (FolderBrowserDialog dlg = new FolderBrowserDialog())
                    {
                        dlg.Description = "Select where to install Zodex Desktop";
                        dlg.ShowNewFolderButton = true;
                        if (Directory.Exists(folderBox.Text)) dlg.SelectedPath = folderBox.Text;
                        if (dlg.ShowDialog(this) == DialogResult.OK) folderBox.Text = dlg.SelectedPath;
                    }
                };

                desktopBox = AddCheckBox("Create a desktop shortcut", 18, 156, 342, 22);
                desktopBox.Checked = wantDesktopShortcut;
                desktopBox.CheckedChanged += delegate { wantDesktopShortcut = desktopBox.Checked; };

                launchBoxConfirm = AddCheckBox("Launch Zodex after installation", 18, 180, 342, 22);
                launchBoxConfirm.Checked = wantLaunchAfterInstall;
                launchBoxConfirm.CheckedChanged += delegate { wantLaunchAfterInstall = launchBoxConfirm.Checked; };

                folderStatus = AddLabel("", 18, 210, 342, 36, WizardTheme.BoldFont, WizardTheme.ClassicBlue);
                AddLabel("Zodex is portable: everything is installed into the folder above and a Start Menu shortcut is created. Approximate disk space required: 1.55 GB.",
                    18, 252, 342, 56, WizardTheme.BodyFont, WizardTheme.Muted);

                SetButtons(true, true, "Next >", true, true, true, true);
                SetHint("To continue, click Next.");
                if (folderBox.Text.Length > 0)
                {
                    folderBox.SelectionStart = folderBox.Text.Length;
                }
            }
            else if (s == 2)
            {
                ResetStep("Ready to Install");
                AddLabel("Click Install to begin installing Zodex Desktop " + SetupEngine.Version + ".",
                    18, 74, 342, 34, WizardTheme.HeadingFont, WizardTheme.BodyText);
                confirmFolder = AddLabel("Destination folder: " + targetFolder, 18, 112, 342, 40, WizardTheme.BodyFont, WizardTheme.BodyText);
                confirmShortcut = AddLabel("Shortcuts: Start Menu" + (wantDesktopShortcut ? " + Desktop" : ""),
                    18, 152, 342, 20, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("Components:\r\n"
                    + "\u2022 Full standalone Codex Desktop copy with BYOK\r\n"
                    + "\u2022 Zylo API tab inside Settings + GPT-only models\r\n"
                    + "\u2022 Discord RPC, slash commands, bundled jailbreaks\r\n"
                    + "Zylo API is just the name of a tab inside Settings - not the Settings page, and not an API service or provider.",
                    18, 174, 342, 94, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("WARNING: Jailbreaking XINGCHIAPI leads to an instant permanent account ban. Use another provider for /jailbreak prompts.",
                    18, 272, 342, 40, WizardTheme.BoldFont, WizardTheme.Danger);
                SetButtons(true, true, "Install", true, true, true, true);
                SetHint("Click Install to start the installation.");
            }
            else if (s == 3)
            {
                ResetStep("Installing Zodex Desktop");
                progressLabel = AddLabel("Extracting files to " + targetFolder + " ...",
                    18, 74, 342, 30, WizardTheme.BoldFont, WizardTheme.BodyText);

                progressBar = new ProgressBar();
                progressBar.Bounds = new Rectangle(18, 108, 342, 18);
                progressBar.Style = ProgressBarStyle.Continuous;
                progressBar.Minimum = 0;
                progressBar.Maximum = 100;
                ContentPanel.Controls.Add(progressBar);

                logBox = new TextBox();
                logBox.Bounds = new Rectangle(18, 136, 342, 168);
                logBox.Multiline = true;
                logBox.ReadOnly = true;
                logBox.ScrollBars = ScrollBars.Vertical;
                logBox.BackColor = Color.FromArgb(12, 20, 48);
                logBox.ForeColor = Color.FromArgb(220, 232, 255);
                logBox.Font = WizardTheme.MonoFont;
                logBox.BorderStyle = BorderStyle.Fixed3D;
                ContentPanel.Controls.Add(logBox);

                SetButtons(true, false, "Next >", false, true, true, false);
                SetHint("");
                StartInstall();
            }
            else if (s == 4)
            {
                if (installed)
                {
                    ResetStep("Completing the Zodex Desktop Setup Wizard");
                    AddLabel("Zodex Desktop has been installed successfully.",
                        18, 74, 342, 24, WizardTheme.HeadingFont, WizardTheme.Success);
                    AddLabel("Installed to: " + targetFolder + "\r\n\r\nOpen Zodex Desktop and go to Settings -> Zylo API. Paste your API key (XINGCHIAPI is the default), tick the GPT models you want, then click Save.\r\nZodex keeps its settings in ~/.zodex, separate from any Codex install.",
                        18, 102, 342, 124, WizardTheme.BodyFont, WizardTheme.BodyText);
                    launchBoxFinish = AddCheckBox("Launch Zodex Desktop now", 18, 232, 342, 22);
                    launchBoxFinish.Checked = wantLaunchAfterInstall;
                    AddLabel("Reminder: never use /jailbreak prompts on XINGCHIAPI - it causes an instant permanent account ban. Switch to another provider first.",
                        18, 262, 342, 44, WizardTheme.BoldFont, WizardTheme.Danger);
                }
                else
                {
                    ResetStep("Setup Failed");
                    AddLabel("Zodex Desktop could not be installed.",
                        18, 74, 342, 24, WizardTheme.HeadingFont, WizardTheme.Danger);
                    AddLabel(lastError + "\r\n\r\nClose any running Codex/Zodex window and try again, or choose a different folder.",
                        18, 108, 342, 150, WizardTheme.BodyFont, WizardTheme.BodyText);
                }
                SetButtons(false, false, "Finish", true, true, false, false);
                SetHint("Click Finish to exit the wizard.");
            }
        }

        protected override void HandleNext()
        {
            if (step == 0)
            {
                if (acceptBox != null && acceptBox.Checked)
                {
                    accepted = true;
                    ShowStep(1);
                }
            }
            else if (step == 1)
            {
                if (ValidateFolder()) ShowStep(2);
            }
            else if (step == 2)
            {
                ShowStep(3);
            }
            else if (step == 4)
            {
                FinishAndClose();
            }
        }

        protected override void HandleBack()
        {
            if (step == 1) ShowStep(0);
            else if (step == 2) ShowStep(1);
        }

        private bool ValidateFolder()
        {
            try
            {
                string raw = (folderBox.Text ?? "").Trim().Trim('"');
                if (raw.Length == 0) throw new Exception("Choose a destination folder.");
                string full = Path.GetFullPath(raw);
                string root = Path.GetPathRoot(full) ?? "";
                if (full.TrimEnd('\\', '/').Length <= root.TrimEnd('\\', '/').Length)
                    throw new Exception("Choose a folder on a drive, not the drive root.");
                targetFolder = full;
                folderStatus.ForeColor = WizardTheme.ClassicBlue;
                folderStatus.Text = "";
                return true;
            }
            catch (Exception ex)
            {
                folderStatus.ForeColor = WizardTheme.Danger;
                folderStatus.Text = ex.Message;
                return false;
            }
        }

        private void Log(string msg)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke(new Action<string>(Log), msg); } catch { } return; }
            if (logBox == null || logBox.IsDisposed) return;
            logBox.AppendText(msg + "\r\n");
            logBox.SelectionStart = logBox.TextLength;
            logBox.ScrollToCaret();
        }

        private void SetProgress(int percent)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke(new Action<int>(SetProgress), percent); } catch { } return; }
            if (progressBar != null && !progressBar.IsDisposed)
            {
                if (percent < 0) percent = 0;
                if (percent > 100) percent = 100;
                progressBar.Value = percent;
            }
        }

        private void StartInstall()
        {
            bool desktop = wantDesktopShortcut;
            string folder = targetFolder;
            Thread t = new Thread(delegate()
            {
                bool ok = false;
                try
                {
                    SetupEngine.Install(folder, Log, SetProgress, desktop);
                    ok = true;
                }
                catch (Exception ex)
                {
                    lastError = ex.Message;
                    Log("ERROR: " + ex.Message);
                }
                try { BeginInvoke(new Action<bool>(InstallFinished), ok); } catch { }
            });
            t.IsBackground = true;
            t.Start();
        }

        private void InstallFinished(bool ok)
        {
            if (IsDisposed) return;
            installed = ok;
            ShowStep(4);
        }

        private void FinishAndClose()
        {
            if (installed && launchBoxFinish != null && launchBoxFinish.Checked)
            {
                try
                {
                    string exe = Path.Combine(targetFolder, "Codex.exe");
                    if (File.Exists(exe))
                    {
                        ProcessStartInfo psi = new ProcessStartInfo(exe);
                        psi.WorkingDirectory = targetFolder;
                        Process.Start(psi);
                    }
                }
                catch { }
            }
            Close();
        }
    }

    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            if (args.Length >= 2 && args[0] == "--install")
            {
                try
                {
                    bool shortcuts = false;
                    for (int i = 2; i < args.Length; i++) if (args[i] == "--shortcuts") shortcuts = true;
                    SetupEngine.Install(args[1], null, null, shortcuts);
                    return 0;
                }
                catch (Exception ex)
                {
                    Console.Error.WriteLine(ex.Message);
                    return 1;
                }
            }
            // No EnableVisualStyles: keeps the classic wizard look (3D buttons, classic controls).
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupWizardForm());
            return 0;
        }
    }
}
