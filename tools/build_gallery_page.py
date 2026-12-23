"""Build gallery.html, the photo and video gallery (header/footer are copied from index.html).

    python3 tools/build_gallery_page.py

To add to the gallery, put files in assets/gallery/ and re-run this script:

  * photos: .jpg, .jpeg, .png or .webp  (ideally around 1600 px wide, so pages stay fast)
  * videos: .mp4 or .webm               (short clips; a same-named .jpg/.webp next to a video is
                                          used as its cover picture and is not shown as a photo)
  * YouTube videos: one per line in assets/gallery/youtube.txt, as  URL | Caption

Files are shown in name order, so start names with numbers to choose the order
(01-..., 02-...). The caption comes from the file name: "03-our-surgery-room.jpg" is shown
as "Our surgery room".
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GALLERY = ROOT / 'assets' / 'gallery'
PHOTO_EXT = {'.jpg', '.jpeg', '.png', '.webp'}
VIDEO_EXT = {'.mp4', '.webm'}


def shared_parts():
    src = (ROOT / 'index.html').read_text()
    header = src[src.index('  <header class="header"'):src.index('  </header>') + len('  </header>')]
    tail = src[src.index('  <!-- ============ FOOTER ============ -->'):src.index('</body>')]

    def home_links(part):
        part = part.replace('href="#home"', 'href="index.html"')
        return re.sub(r'href="#([\w-]+)"', r'href="index.html#\1"', part)

    header = home_links(header).replace(' class="is-active">Home<', '>Home<')
    header = header.replace('<a href="gallery.html">Gallery</a>', '<a href="gallery.html" class="is-active">Gallery</a>')
    return header, home_links(tail)


def image_size(path):
    """Width and height of a .webp, .png or .jpg file, read from its header (no extra libraries)."""
    import struct
    data = path.read_bytes()[:200000]
    try:
        if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
            chunk = data[12:16]
            if chunk == b'VP8 ':
                w, h = struct.unpack('<HH', data[26:30])
                return w & 0x3FFF, h & 0x3FFF
            if chunk == b'VP8L':
                b = data[21:25]
                w = 1 + (((b[1] & 0x3F) << 8) | b[0])
                h = 1 + (((b[3] & 0xF) << 10) | (b[2] << 2) | ((b[1] & 0xC0) >> 6))
                return w, h
            if chunk == b'VP8X':
                return 1 + int.from_bytes(data[24:27], 'little'), 1 + int.from_bytes(data[27:30], 'little')
        if data[:8] == b'\x89PNG\r\n\x1a\n':
            return struct.unpack('>II', data[16:24])
        if data[:2] == b'\xff\xd8':
            i = 2
            while i < len(data):
                if data[i] != 0xFF:
                    i += 1
                    continue
                marker = data[i + 1]
                if marker in (0xC0, 0xC1, 0xC2):
                    h, w = struct.unpack('>HH', data[i + 5:i + 9])
                    return w, h
                i += 2 + struct.unpack('>H', data[i + 2:i + 4])[0]
    except (struct.error, IndexError):
        pass
    return None


def caption_for(name):
    words = re.sub(r'^\d+[\s._-]*', '', Path(name).stem).replace('-', ' ').replace('_', ' ').strip()
    return words[:1].upper() + words[1:] if words else 'Vetriva Animal Hospital'


def youtube_id(url):
    m = re.search(r'(?:youtu\.be/|v=|embed/|shorts/)([\w-]{11})', url)
    return m.group(1) if m else None


PLAY = ('<span class="g-item__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>')


def collect():
    items = []
    if not GALLERY.is_dir():
        return items
    files = sorted(p for p in GALLERY.iterdir() if p.is_file())
    videos = [p for p in files if p.suffix.lower() in VIDEO_EXT]
    covers = {}
    for v in videos:
        for ext in ('.jpg', '.jpeg', '.webp', '.png'):
            c = v.with_suffix(ext)
            if c.exists():
                covers[v] = c
                break
    cover_files = set(covers.values())
    for p in files:
        ext = p.suffix.lower()
        rel = f'assets/gallery/{p.name}'
        if ext in PHOTO_EXT and p not in cover_files:
            size = image_size(p)
            tall = bool(size) and size[1] > size[0] * 1.15   # portrait photos take two rows
            items.append(('photo', rel, caption_for(p.name), tall))
        elif ext in VIDEO_EXT:
            cover = f'assets/gallery/{covers[p].name}' if p in covers else None
            items.append(('video', rel, caption_for(p.name), cover))
    yt = GALLERY / 'youtube.txt'
    if yt.exists():
        for line in yt.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            url, _, cap = (part.strip() for part in line.partition('|'))
            vid = youtube_id(url)
            if vid:
                items.append(('youtube', vid, cap or 'Video', None))
    return items


def tile(kind, src, cap, cover):
    c = html.escape(cap)
    if kind == 'photo':
        cls = 'g-item g-item--tall' if cover else 'g-item'   # for photos, the 4th field marks a tall one
        return (f'          <a class="{cls}" href="{src}" data-type="image" data-caption="{c}">\n'
                f'            <img src="{src}" alt="{c}" loading="lazy" decoding="async">\n'
                f'            <span class="g-item__cap">{c}</span>\n'
                f'          </a>')
    if kind == 'video':
        media = (f'<img src="{cover}" alt="" loading="lazy" decoding="async">' if cover else
                 f'<video src="{src}#t=0.1" preload="metadata" muted playsinline aria-hidden="true"></video>')
        return (f'          <a class="g-item g-item--video" href="{src}" data-type="video" data-caption="{c}" aria-label="Play video: {c}">\n'
                f'            {media}\n            {PLAY}\n'
                f'            <span class="g-item__cap">{c}</span>\n'
                f'          </a>')
    return (f'          <a class="g-item g-item--video" href="https://www.youtube.com/watch?v={src}" data-type="youtube" data-id="{src}" data-caption="{c}" aria-label="Play video: {c}">\n'
            f'            <img src="https://i.ytimg.com/vi/{src}/hqdefault.jpg" alt="" loading="lazy" decoding="async">\n'
            f'            {PLAY}\n'
            f'            <span class="g-item__cap">{c}</span>\n'
            f'          </a>')


def build():
    header, tail = shared_parts()
    items = collect()
    photos = sum(1 for i in items if i[0] == 'photo')
    videos = len(items) - photos
    if items:
        tabs = ''
        if photos and videos:
            tabs = ('        <div class="g-tabs" role="toolbar" aria-label="Show">\n'
                    '          <button type="button" class="g-tab is-active" data-filter="all" aria-pressed="true">All</button>\n'
                    f'          <button type="button" class="g-tab" data-filter="image" aria-pressed="false">Photos <span>{photos}</span></button>\n'
                    f'          <button type="button" class="g-tab" data-filter="video" aria-pressed="false">Videos <span>{videos}</span></button>\n'
                    '        </div>\n')
        body = tabs + '        <div class="gallery">\n' + '\n'.join(tile(*i) for i in items) + '\n        </div>'
    else:
        body = ('        <p class="g-empty">Photos and videos from our clinic are coming soon.</p>')

    doc = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gallery | Vetriva Animal Hospital, Islamabad</title>
  <meta name="description" content="Photos and videos from Vetriva Animal Hospital in Islamabad: our clinic, our team and the pets we care for.">
  <meta name="theme-color" content="#0B2D5B">
  <link rel="icon" type="image/png" href="assets/img/favicon.png">
  <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Kaushan+Script&family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
  <script>document.documentElement.classList.add('js');</script>
</head>
<body class="page-gallery">
  <!-- Generated by tools/build_gallery_page.py; add files to assets/gallery/ and re-run it. -->

{header}

  <main>
    <section class="bk-hero bk-hero--short texture">
      <div class="container bk-hero__inner">
        <h1>Our <span class="script">Gallery</span></h1>
        <p class="bk-hero__lead">A look inside Vetriva: our clinic, our team and the pets we care for.</p>
      </div>
    </section>

    <section class="gallery-main">
      <div class="container">
{body}
      </div>
    </section>
  </main>

{tail}</body>
</html>
'''
    (ROOT / 'gallery.html').write_text(doc)
    print(f'wrote gallery.html ({photos} photos, {videos} videos)')


if __name__ == '__main__':
    build()
