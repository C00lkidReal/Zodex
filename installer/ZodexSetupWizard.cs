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
        private bool desktopShortcutCreated;

        private CheckBox acceptBox;
        private TextBox folderBox;
        private CheckBox desktopBoxFinish;
        private CheckBox launchBoxFinish;
        private Label folderStatus;
        private Label statusLabel;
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
            desktopBoxFinish = null;
            launchBoxFinish = null;
            folderStatus = null;
            statusLabel = null;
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
                AddLabel("This wizard will install Zodex Desktop " + SetupEngine.Version + " on your computer.",
                    18, 76, 342, 34, WizardTheme.BodyFont, WizardTheme.BodyText);
                AddLabel("This unsigned community installer extracts the bundled app into your chosen folder and creates shortcuts. Review the source and compare SHA-256 checksums before installing.",
                    18, 119, 342, 85, WizardTheme.BodyFont, WizardTheme.BodyText);
                LinkLabel source = new LinkLabel();
                source.Bounds = new Rectangle(18, 210, 342, 28);
                source.Text = "View installer source on GitHub (v" + SetupEngine.Version + ")";
                source.LinkClicked += delegate {
                    try { Process.Start("https://github.com/C00lkidReal/Zodex/tree/v" + SetupEngine.Version + "/installer"); }
                    catch { MessageBox.Show("Visit github.com/C00lkidReal/Zodex and open the installer folder."); }
                };
                ContentPanel.Controls.Add(source);
                SetButtons(true, false, "Next >", true, true, true, true);
                SetHint("To continue, click Next.");
            }
            else if (s == 1)
            {
                ResetStep("Terms of Use & Rules");
                TextBox terms = new TextBox();
                terms.Bounds = new Rectangle(18, 74, 342, 150);
                terms.Multiline = true;
                terms.ReadOnly = true;
                terms.ScrollBars = ScrollBars.Vertical;
                terms.WordWrap = true;
                terms.TabStop = false;
                terms.BackColor = Color.White;
                terms.ForeColor = Color.Black;
                terms.BorderStyle = BorderStyle.Fixed3D;
                terms.Font = WizardTheme.BodyFont;
                terms.Text = "TERMS OF USE, RULES & LEGAL NOTICE\r\n\r\n"
                    + "1. Unofficial project. Zodex is an independent customization and is not affiliated with, sponsored or endorsed by OpenAI, XINGCHIAPI or Discord.\r\n\r\n"
                    + "2. Licensed copy. You must own a lawfully licensed copy of Codex Desktop and use Zodex only in compliance with applicable laws and third-party terms.\r\n\r\n"
                    + "3. No warranty. Zodex is provided \"AS IS\", without warranty of any kind. You use it at your own risk and agree to indemnify and hold harmless the authors from any claims or damages.\r\n\r\n"
                    + "4. Acceptable use. Do not use Zodex for unlawful or harmful activity. Using /jailbreak on XINGCHIAPI causes an immediate permanent account ban - switch to another provider for such testing.\r\n\r\n"
                    + "5. Full terms. See LEGAL.md and LICENSE in the repository. This is not legal advice.";
                ContentPanel.Controls.Add(terms);

                acceptBox = AddCheckBox("I accept the Terms of Use, Rules and Legal Notice (LEGAL.md).",
                    18, 234, 342, 24);
                acceptBox.Checked = accepted;
                acceptBox.CheckedChanged += delegate
                {
                    accepted = acceptBox.Checked;
                    NextButton.Enabled = accepted;
                    AcceptButton = accepted ? NextButton : null;
                };
                SetButtons(true, true, "Next >", accepted, true, true, true);
                SetHint("To continue, click Next.");
                AcceptButton = accepted ? NextButton : null;
            }
            else if (s == 2)
            {
                ResetStep("Choose Install Location");
                AddLabel("Destination folder:", 18, 78, 342, 18, WizardTheme.BoldFont, WizardTheme.BodyText);

                folderBox = new TextBox();
                folderBox.Bounds = new Rectangle(18, 100, 262, 24);
                folderBox.Font = new Font("Tahoma", 9F);
                folderBox.Text = string.IsNullOrEmpty(targetFolder) ? DefaultInstallDir() : targetFolder;
                folderBox.TextChanged += delegate { if (folderStatus != null) folderStatus.Text = ""; };
                ContentPanel.Controls.Add(folderBox);

                Button browse = AddButton("Browse...", 288, 99, 72, 26);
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

                folderStatus = AddLabel("", 18, 138, 342, 34, WizardTheme.BoldFont, WizardTheme.BodyText);

                SetButtons(true, true, "Install", true, true, true, true);
                SetHint("To continue, click Install.");
                if (folderBox.Text.Length > 0)
                {
                    folderBox.SelectionStart = folderBox.Text.Length;
                }
            }
            else if (s == 3)
            {
                ResetStep("Installing Zodex Desktop");
                progressLabel = AddLabel("Installing Zodex Desktop " + SetupEngine.Version + "...",
                    18, 78, 342, 20, WizardTheme.BoldFont, WizardTheme.BodyText);

                progressBar = new ProgressBar();
                progressBar.Bounds = new Rectangle(18, 108, 342, 18);
                progressBar.Style = ProgressBarStyle.Continuous;
                progressBar.Minimum = 0;
                progressBar.Maximum = 100;
                ContentPanel.Controls.Add(progressBar);

                statusLabel = AddLabel("Extracting files...", 18, 138, 342, 96, WizardTheme.BodyFont, WizardTheme.BodyText);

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
                        18, 76, 342, 20, WizardTheme.HeadingFont, WizardTheme.BodyText);
                    AddLabel("Installed to: " + targetFolder,
                        18, 100, 342, 36, WizardTheme.BodyFont, WizardTheme.BodyText);
                    AddLabel("Configure it in Settings -> Zylo Settings.",
                        18, 138, 342, 18, WizardTheme.BodyFont, WizardTheme.BodyText);

                    desktopBoxFinish = AddCheckBox("Create a desktop shortcut", 18, 164, 342, 24);
                    desktopBoxFinish.Checked = wantDesktopShortcut;
                    desktopBoxFinish.CheckedChanged += delegate { wantDesktopShortcut = desktopBoxFinish.Checked; };

                    launchBoxFinish = AddCheckBox("Launch Zodex Desktop now", 18, 192, 342, 24);
                    launchBoxFinish.Checked = wantLaunchAfterInstall;
                    launchBoxFinish.CheckedChanged += delegate { wantLaunchAfterInstall = launchBoxFinish.Checked; };
                }
                else
                {
                    ResetStep("Setup Failed");
                    AddLabel("Zodex Desktop could not be installed.",
                        18, 76, 342, 24, WizardTheme.HeadingFont, WizardTheme.BodyText);
                    AddLabel(lastError + "\r\n\r\nClose any running Zodex window and try again, or choose a different folder.",
                        18, 112, 342, 150, WizardTheme.BodyFont, WizardTheme.BodyText);
                }
                SetButtons(true, true, "Finish", true, true, false, false);
                SetHint("Click Finish to exit the wizard.");
            }
        }

        protected override void HandleNext()
        {
            if (step == 0)
            {
                ShowStep(1);
            }
            else if (step == 1)
            {
                if (acceptBox != null && acceptBox.Checked)
                {
                    accepted = true;
                    ShowStep(2);
                }
            }
            else if (step == 2)
            {
                if (ValidateFolder()) ShowStep(3);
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
            else if (step == 4) ShowStep(2);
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
                folderStatus.Text = "";
                return true;
            }
            catch (Exception ex)
            {
                folderStatus.ForeColor = WizardTheme.BodyText;
                folderStatus.Text = ex.Message;
                return false;
            }
        }

        private void Log(string msg)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke(new Action<string>(Log), msg); } catch { } return; }
            if (statusLabel == null || statusLabel.IsDisposed) return;
            if (msg.StartsWith("ERROR:")) statusLabel.Text = msg;
        }

        private void SetProgress(int percent)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke(new Action<int>(SetProgress), percent); } catch { } return; }
            if (percent < 0) percent = 0;
            if (percent > 100) percent = 100;
            if (progressBar != null && !progressBar.IsDisposed)
                progressBar.Value = percent;
            if (progressLabel != null && !progressLabel.IsDisposed)
                progressLabel.Text = "Installing Zodex Desktop " + SetupEngine.Version + "... " + percent + "%";
        }

        private void StartInstall()
        {
            installed = false;
            desktopShortcutCreated = false;
            string folder = targetFolder;
            Thread t = new Thread(delegate()
            {
                bool ok = false;
                try
                {
                    SetupEngine.Install(folder, Log, SetProgress, false);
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

        private void EnsureDesktopShortcut()
        {
            if (!installed || !wantDesktopShortcut || desktopShortcutCreated) return;
            try
            {
                SetupEngine.CreateDesktopShortcut(targetFolder);
                desktopShortcutCreated = true;
            }
            catch { }
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            base.OnFormClosing(e);
            if (!e.Cancel && !Busy) EnsureDesktopShortcut();
        }

        private void FinishAndClose()
        {
            if (installed)
            {
                EnsureDesktopShortcut();
                if (launchBoxFinish != null && launchBoxFinish.Checked)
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
