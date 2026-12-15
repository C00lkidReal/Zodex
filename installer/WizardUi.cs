// Shared classic Windows wizard chrome for the Zodex installers.
// C# WinForms only - no Python and no third-party UI libraries.
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;

namespace ZodexWizard
{
    internal static class WizardTheme
    {
        public static readonly Color BodyText = Color.Black;
        public static readonly Color Muted = Color.FromArgb(90, 90, 90);
        public static readonly Color Danger = Color.FromArgb(180, 20, 20);
        public static readonly Color Success = Color.FromArgb(0, 110, 40);
        public static readonly Color ClassicBlue = Color.FromArgb(10, 54, 150);

        public static readonly Font BodyFont = new Font("Tahoma", 8.25F);
        public static readonly Font BoldFont = new Font("Tahoma", 8.25F, FontStyle.Bold);
        public static readonly Font HeadingFont = new Font("Tahoma", 9.75F, FontStyle.Bold);
        public static readonly Font TitleFont = new Font("Tahoma", 14.25F, FontStyle.Bold);
        public static readonly Font ButtonFont = new Font("Tahoma", 8.25F);
        public static readonly Font MonoFont = new Font("Consolas", 8.5F);

        // Loads the embedded Codex/Zodex icon at the best available size.
        public static Icon LoadAppIcon(int size)
        {
            try
            {
                using (Stream s = typeof(WizardTheme).Assembly.GetManifestResourceStream("Zodex.app.ico"))
                {
                    if (s != null) return new Icon(s, new Size(size, size));
                }
            }
            catch { }
            try { return Icon.ExtractAssociatedIcon(Application.ExecutablePath); }
            catch { return null; }
        }

        // Loads the embedded Codex/Zodex icon as a crisp PNG bitmap for the sidebar tile.
        public static Bitmap LoadAppBitmap()
        {
            try
            {
                using (Stream s = typeof(WizardTheme).Assembly.GetManifestResourceStream("Zodex.app.png"))
                {
                    if (s != null)
                    {
                        using (Bitmap src = new Bitmap(s)) return new Bitmap(src);
                    }
                }
            }
            catch { }
            try
            {
                using (Icon ico = LoadAppIcon(64))
                {
                    if (ico != null) return ico.ToBitmap();
                }
            }
            catch { }
            return null;
        }
    }

    internal abstract class WizardFormBase : Form
    {
        protected readonly Panel SidebarPanel = new Panel();
        protected readonly Panel ContentPanel = new Panel();
        protected readonly Panel FooterPanel = new Panel();
        protected readonly Label TitleLabel = new Label();
        protected readonly Label ContinueLabel = new Label();
        protected readonly Button BackButton = new Button();
        protected readonly Button NextButton = new Button();
        protected readonly Button CancelBtn = new Button();

        protected bool Busy;
        private readonly string sidebarTitle;
        private readonly string sidebarSubtitle;
        private readonly string sidebarFooter;

        protected WizardFormBase(string windowTitle, string sidebarTitle, string sidebarSubtitle, string sidebarFooter)
        {
            this.sidebarTitle = sidebarTitle;
            this.sidebarSubtitle = sidebarSubtitle;
            this.sidebarFooter = sidebarFooter;

            Text = windowTitle;
            ClientSize = new Size(524, 400);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            Font = WizardTheme.BodyFont;
            AutoScaleMode = AutoScaleMode.None;
            Icon appIcon = WizardTheme.LoadAppIcon(32);
            if (appIcon != null) Icon = appIcon;

            SidebarPanel.Bounds = new Rectangle(0, 0, 148, 352);
            SidebarPanel.BackColor = Color.FromArgb(8, 20, 100);
            SidebarPanel.Paint += PaintSidebar;

            ContentPanel.Bounds = new Rectangle(148, 0, 376, 352);
            ContentPanel.BackColor = Color.White;

            TitleLabel.Bounds = new Rectangle(18, 16, 342, 50);
            TitleLabel.Font = WizardTheme.TitleFont;
            TitleLabel.ForeColor = Color.Black;
            TitleLabel.BackColor = Color.Transparent;
            TitleLabel.UseMnemonic = false;
            ContentPanel.Controls.Add(TitleLabel);

            ContinueLabel.Bounds = new Rectangle(18, 318, 342, 20);
            ContinueLabel.Font = WizardTheme.BodyFont;
            ContinueLabel.ForeColor = Color.Black;
            ContinueLabel.BackColor = Color.Transparent;
            ContinueLabel.UseMnemonic = false;
            ContinueLabel.Text = "";
            ContentPanel.Controls.Add(ContinueLabel);

            FooterPanel.Bounds = new Rectangle(0, 352, 524, 48);
            FooterPanel.BackColor = SystemColors.Control;
            FooterPanel.Paint += delegate(object s, PaintEventArgs e)
            {
                using (Pen dark = new Pen(Color.FromArgb(150, 150, 150)))
                using (Pen light = new Pen(Color.White))
                {
                    e.Graphics.DrawLine(dark, 0, 0, FooterPanel.Width, 0);
                    e.Graphics.DrawLine(light, 0, 1, FooterPanel.Width, 1);
                }
            };

            BackButton.Bounds = new Rectangle(264, 11, 78, 26);
            NextButton.Bounds = new Rectangle(348, 11, 78, 26);
            CancelBtn.Bounds = new Rectangle(432, 11, 78, 26);
            StyleButton(BackButton, "< Back");
            StyleButton(NextButton, "Next >");
            StyleButton(CancelBtn, "Cancel");
            BackButton.Click += delegate { if (!Busy) HandleBack(); };
            NextButton.Click += delegate { if (!Busy) HandleNext(); };
            CancelBtn.Click += delegate { if (!Busy) HandleCancel(); };
            FooterPanel.Controls.Add(BackButton);
            FooterPanel.Controls.Add(NextButton);
            FooterPanel.Controls.Add(CancelBtn);

            Controls.Add(SidebarPanel);
            Controls.Add(ContentPanel);
            Controls.Add(FooterPanel);

            FormClosing += delegate(object s, FormClosingEventArgs e)
            {
                if (Busy) e.Cancel = true;
            };
        }

        protected abstract void HandleNext();
        protected virtual void HandleBack() { }
        protected virtual void HandleCancel() { Close(); }

        protected static void StyleButton(Button b, string text)
        {
            b.Text = text;
            b.Font = WizardTheme.ButtonFont;
            b.FlatStyle = FlatStyle.Standard;
            b.UseVisualStyleBackColor = false;
            b.BackColor = SystemColors.Control;
            b.ForeColor = Color.Black;
            b.Cursor = Cursors.Default;
        }

        protected Button AddButton(string text, int x, int y, int w, int h)
        {
            Button b = new Button();
            b.Bounds = new Rectangle(x, y, w, h);
            StyleButton(b, text);
            ContentPanel.Controls.Add(b);
            return b;
        }

        protected Label AddLabel(string text, int x, int y, int w, int h, Font font, Color color)
        {
            Label l = new Label();
            l.Text = text;
            l.Bounds = new Rectangle(x, y, w, h);
            l.Font = font;
            l.ForeColor = color;
            l.BackColor = Color.Transparent;
            l.UseMnemonic = false;
            ContentPanel.Controls.Add(l);
            return l;
        }

        protected CheckBox AddCheckBox(string text, int x, int y, int w, int h)
        {
            CheckBox c = new WizardCheckBox();
            c.Text = text;
            c.Bounds = new Rectangle(x, y, w, h);
            c.Font = WizardTheme.BodyFont;
            c.ForeColor = Color.Black;
            c.BackColor = Color.Transparent;
            c.UseVisualStyleBackColor = false;
            ContentPanel.Controls.Add(c);
            return c;
        }

        protected void ResetStep(string title)
        {
            for (int i = ContentPanel.Controls.Count - 1; i >= 0; i--)
            {
                Control c = ContentPanel.Controls[i];
                if (c == TitleLabel || c == ContinueLabel) continue;
                ContentPanel.Controls.RemoveAt(i);
                c.Dispose();
            }
            TitleLabel.Text = title;
            ContinueLabel.Text = "";
            ContinueLabel.Visible = false;
        }

        protected void SetHint(string text)
        {
            ContinueLabel.Text = text ?? "";
            ContinueLabel.Visible = !string.IsNullOrEmpty(text);
        }

        protected void SetButtons(bool backVisible, bool backEnabled,
            string nextText, bool nextEnabled, bool nextVisible,
            bool cancelVisible, bool cancelEnabled)
        {
            BackButton.Visible = backVisible;
            BackButton.Enabled = backEnabled;
            NextButton.Visible = nextVisible;
            NextButton.Enabled = nextEnabled;
            NextButton.Text = nextText;
            CancelBtn.Visible = cancelVisible;
            CancelBtn.Enabled = cancelEnabled;
            AcceptButton = (nextVisible && nextEnabled) ? NextButton : null;
        }

        private void PaintSidebar(object sender, PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            Rectangle rect = SidebarPanel.ClientRectangle;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            using (LinearGradientBrush bg = new LinearGradientBrush(
                new Point(0, 0), new Point(0, rect.Height),
                Color.FromArgb(4, 11, 66), Color.FromArgb(13, 48, 176)))
            {
                ColorBlend blend = new ColorBlend(3);
                blend.Colors = new Color[] {
                    Color.FromArgb(3, 9, 58), Color.FromArgb(9, 28, 122), Color.FromArgb(14, 52, 186) };
                blend.Positions = new float[] { 0F, 0.55F, 1F };
                bg.InterpolationColors = blend;
                g.FillRectangle(bg, rect);
            }

            // Faint circuit / network art in the sidebar.
            using (Pen soft = new Pen(Color.FromArgb(42, 110, 165, 255), 1.4F))
            using (Pen softer = new Pen(Color.FromArgb(26, 130, 180, 255), 1.2F))
            {
                g.DrawEllipse(soft, -104, 128, 280, 280);
                g.DrawEllipse(softer, -58, 172, 188, 188);
                g.DrawEllipse(softer, 42, 228, 132, 132);
                g.DrawLine(soft, 0, 300, 148, 196);
                g.DrawLine(soft, 0, 326, 148, 222);
                g.DrawLine(softer, 18, 150, 148, 150);
                g.DrawLine(softer, 18, 132, 96, 132);
                g.FillEllipse(new SolidBrush(Color.FromArgb(70, 130, 180, 255)), 88, 128, 7, 7);
                g.FillEllipse(new SolidBrush(Color.FromArgb(60, 130, 180, 255)), 24, 146, 6, 6);
            }

            // Large translucent Z behind the caption.
            using (Font zFont = new Font("Segoe UI", 132F, FontStyle.Bold, GraphicsUnit.Pixel))
            using (SolidBrush zBrush = new SolidBrush(Color.FromArgb(26, 255, 255, 255)))
            using (StringFormat sf = new StringFormat())
            {
                sf.Alignment = StringAlignment.Center;
                sf.LineAlignment = StringAlignment.Center;
                g.DrawString("Z", zFont, zBrush, new RectangleF(0, 112, 148, 190), sf);
            }

            // Icon tile.
            Rectangle box = new Rectangle(35, 22, 78, 78);
            using (SolidBrush white = new SolidBrush(Color.White))
                g.FillRectangle(white, box);
            using (Pen border = new Pen(Color.FromArgb(190, 200, 225), 2F))
                g.DrawRectangle(border, box.X, box.Y, box.Width, box.Height);
            using (Pen inner = new Pen(Color.FromArgb(235, 238, 248), 1F))
                g.DrawRectangle(inner, box.X + 4, box.Y + 4, box.Width - 9, box.Height - 9);
            try
            {
                using (Bitmap appBmp = WizardTheme.LoadAppBitmap())
                {
                    if (appBmp == null) throw new InvalidOperationException("No icon");
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    g.DrawImage(appBmp, new Rectangle(box.X + 10, box.Y + 10, 58, 58));
                }
            }
            catch
            {
                using (Font fallback = new Font("Tahoma", 26F, FontStyle.Bold))
                using (SolidBrush fb = new SolidBrush(WizardTheme.ClassicBlue))
                using (StringFormat sf = new StringFormat())
                {
                    sf.Alignment = StringAlignment.Center;
                    sf.LineAlignment = StringAlignment.Center;
                    g.DrawString("Z", fallback, fb, new RectangleF(box.X, box.Y, box.Width, box.Height), sf);
                }
            }

            using (StringFormat centered = new StringFormat())
            {
                centered.Alignment = StringAlignment.Center;
                using (Font titleFont = new Font("Tahoma", 11F, FontStyle.Bold))
                using (SolidBrush white = new SolidBrush(Color.White))
                    g.DrawString(sidebarTitle, titleFont, white, new RectangleF(0, 112, 148, 22), centered);
                using (Font subFont = new Font("Tahoma", 7F))
                using (SolidBrush pale = new SolidBrush(Color.FromArgb(190, 208, 255)))
                    g.DrawString(sidebarSubtitle, subFont, pale, new RectangleF(0, 135, 148, 18), centered);
                using (Font footerFont = new Font("Tahoma", 7F))
                using (SolidBrush pale = new SolidBrush(Color.FromArgb(170, 190, 245)))
                    g.DrawString(sidebarFooter, footerFont, pale, new RectangleF(0, 328, 148, 18), centered);
            }

            using (Pen edge = new Pen(Color.FromArgb(70, 90, 150)))
                g.DrawLine(edge, rect.Width - 1, 0, rect.Width - 1, rect.Height);
        }
    }

    // Classic-layout checkbox with a normal, clearly visible 16px tick box.
    internal sealed class WizardCheckBox : CheckBox
    {
        public WizardCheckBox()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint |
                     ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            Font = WizardTheme.BodyFont;
            ForeColor = Color.Black;
            BackColor = Color.Transparent;
            UseMnemonic = false;
            Cursor = Cursors.Default;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            Color bg = Parent != null ? Parent.BackColor : SystemColors.Window;
            g.Clear(bg);

            const int box = 16;
            int boxY = (Height - box) / 2;
            Rectangle r = new Rectangle(1, boxY, box, box);

            using (SolidBrush fill = new SolidBrush(Enabled ? Color.White : Color.FromArgb(242, 242, 242)))
                g.FillRectangle(fill, r);
            using (Pen border = new Pen(Enabled ? Color.FromArgb(80, 80, 80) : Color.FromArgb(165, 165, 165), 1.2F))
                g.DrawRectangle(border, r.X, r.Y, r.Width - 1, r.Height - 1);

            if (Checked)
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                using (Pen check = new Pen(Enabled ? Color.FromArgb(20, 20, 20) : Color.FromArgb(125, 125, 125), 2.2F))
                {
                    check.StartCap = LineCap.Round;
                    check.EndCap = LineCap.Round;
                    check.LineJoin = LineJoin.Round;
                    g.DrawLines(check, new Point[] {
                        new Point(r.X + 3, r.Y + 8),
                        new Point(r.X + 6, r.Y + 11),
                        new Point(r.X + 12, r.Y + 4)
                    });
                }
                g.SmoothingMode = SmoothingMode.Default;
            }

            Rectangle textRect = new Rectangle(r.Right + 4, 0, Width - r.Right - 4, Height);
            TextFormatFlags flags = TextFormatFlags.Left | TextFormatFlags.VerticalCenter |
                                    TextFormatFlags.NoPrefix | TextFormatFlags.WordBreak;
            TextRenderer.DrawText(g, Text, Font, textRect,
                Enabled ? ForeColor : SystemColors.GrayText, flags);
            if (Focused)
            {
                Size sz = TextRenderer.MeasureText(g, Text, Font,
                    new Size(textRect.Width, Height), flags);
                Rectangle focus = new Rectangle(textRect.X, (Height - sz.Height) / 2, sz.Width, sz.Height);
                ControlPaint.DrawFocusRectangle(g, focus, ForeColor, bg);
            }
        }

        protected override void OnCheckedChanged(EventArgs e) { base.OnCheckedChanged(e); Invalidate(); }
        protected override void OnEnabledChanged(EventArgs e) { base.OnEnabledChanged(e); Invalidate(); }
        protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
        protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }
        protected override void OnTextChanged(EventArgs e) { base.OnTextChanged(e); Invalidate(); }
        protected override void OnFontChanged(EventArgs e) { base.OnFontChanged(e); Invalidate(); }
    }
}
