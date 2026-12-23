# Vetriva Animal Hospital website

Static website (HTML, CSS, JavaScript) for Vetriva Animal Hospital, Islamabad. No build step: open `index.html` in a browser, or host the folder on any static host.

## Pages
- `index.html` home page (hero, services, facility, booking, contact). Every "Book" button opens the online booking system.
- `about.html` about us
- `shop.html` online shop (the hosted shop, added with its embed script)
- `gallery.html` photo and video gallery
- `service-*.html` one page per service (16)

## Generated pages
The About, shop, gallery and service pages are generated. They copy the header and footer from `index.html`, so after changing those, re-run:

```
python3 tools/build_about_page.py
python3 tools/build_shop_page.py
python3 tools/build_gallery_page.py
python3 tools/build_service_pages.py
```

Edit the page text in those scripts, not in the generated HTML.

## Before going live
Replace the remaining placeholders (marked `TODO` in the code): email, opening hours, Facebook and Instagram links, and check the Google Maps pin.

Photos are from Unsplash and Pexels.

Developed by [NextCore](https://nextcore.com.pk/).

## Adding photos and videos to the gallery

1. Put the files in `assets/gallery/`: photos as `.jpg`, `.png` or `.webp` (about 1600 px wide is plenty), videos as `.mp4`.
2. For YouTube videos, add a line to `assets/gallery/youtube.txt`: `https://www.youtube.com/watch?v=... | Caption`.
3. Run `python3 tools/build_gallery_page.py`.

Files appear in name order, so number them (`03-...`, `04-...`). The caption comes from the file name: `03-our-surgery-room.jpg` shows as "Our surgery room".
