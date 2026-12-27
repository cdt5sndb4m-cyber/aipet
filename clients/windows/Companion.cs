namespace BayTown;

// This window displays one projection from the main WebView. It has no clock or save file.
internal sealed class Companion : Form
{
    private readonly ToolTip tip = new();
    private string? person;
    private Point anchor;
    private readonly Action restore;

    public Companion(Action open)
    {
        restore = open;
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        TopMost = true;
        StartPosition = FormStartPosition.Manual;
        Size = new Size(174, 158);
        var work = Screen.PrimaryScreen?.WorkingArea ?? SystemInformation.WorkingArea;
        Location = new Point(work.Right - Width - 24, work.Bottom - Height - 24);
        BackColor = TransparencyKey = Color.Magenta;
        BackgroundImageLayout = ImageLayout.Zoom;
        DoubleBuffered = true;
        MouseDown += (_, e) => anchor = e.Location;
        MouseMove += (_, e) =>
        {
            if (e.Button != MouseButtons.Left) return;
            var pos = Cursor.Position;
            var bounds = Screen.FromPoint(pos).WorkingArea;
            Location = new Point(Math.Clamp(pos.X-anchor.X, bounds.Left-Width/2, bounds.Right-Width/2),
                                 Math.Clamp(pos.Y-anchor.Y, bounds.Top, Math.Max(bounds.Top,bounds.Bottom-Height)));
        };
        DoubleClick += (_, _) => restore();
        FormClosing += (_, e) =>
        {
            if (e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; restore(); }
        };
        ContextMenuStrip = new ContextMenuStrip();
        ContextMenuStrip.Items.Add("打开小镇", null, (_, _) => restore());
        ContextMenuStrip.Items.Add("隐藏桌宠", null, (_, _) => Hide());
        UpdateCharacter("kimi", "小月");
    }

    public void UpdateCharacter(string? id, string? caption, string? picture = null)
    {
        if (string.IsNullOrEmpty(id) || !id.All(c => c >= 'a' && c <= 'z')) return;
        tip.SetToolTip(this, caption + " · 双击回到小镇");
        if (person == (picture ?? id)) return;
        var path = Path.Combine(AppContext.BaseDirectory, "world", id + "_idle.png");
        if (!File.Exists(path)) return;
        var previous = BackgroundImage;
        if (picture != null && picture.Length <= 72000 && picture.StartsWith("data:image/png;base64,"))
        {
            using var stream = new MemoryStream(Convert.FromBase64String(picture.Split(',')[1]));
            using var image = Image.FromStream(stream, false, true);
            BackgroundImage = new Bitmap(image);
        }
        else BackgroundImage = Image.FromFile(path);
        previous?.Dispose();
        person = picture ?? id;
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) { tip.Dispose(); BackgroundImage?.Dispose(); }
        base.Dispose(disposing);
    }
}
