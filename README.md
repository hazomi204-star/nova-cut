<div align="center">
<img src="docs/assets/icon.svg" width="96" alt="Nova Cut">

# Nova Cut — نوفا كات

محرر فيديو مجاني يعمل داخل المتصفح · A free, in-browser video editor

**[▶ جرّبه الآن / Live demo](https://hazomi204-star.github.io/nova-cut/)**
</div>

## المزايا

- استيراد عدة فيديوهات وصور وصوتيات من جهازك دون رفعها إلى أي خادم
- استيراد رابط مباشر لملف وسائط عام يدعم CORS (لا يدعم رابط صفحة YouTube أو مشغل Drive)
- مساحة تحرير بعمودين: مكتبة الوسائط ومعاينة/محرر، مع خط زمني سفلي
- خط زمني: قص الأطراف، تقسيم عند المؤشر (زر Split أو مفتاح S)، إعادة ترتيب، حذف، تراجع وإعادة
- نصوص قابلة للسحب، موسيقى، سرعة، صوت، فلاتر، تلاشي
- أبعاد 16:9 و9:16 و1:1 و4:5 بدقة 720p أو 1080p
- تصدير بلا علامة مائية، وحفظ تلقائي للمشروع في المتصفح
- واجهة عربية وإنجليزية

## Features

Local multi-file import (no uploads), a two-column editor workspace, timeline trim/split/reorder/delete, undo/redo, draggable text, music/audio, speed, filters, fades, image/video sequence composition, four aspect ratios, watermark-free export, autosave, Arabic and English UI. A direct URL import supports publicly accessible media files with CORS; it does not download YouTube/Google video pages.

Built with plain HTML, CSS and JavaScript (Canvas, Web Audio, MediaRecorder, IndexedDB). No dependencies, no build step.

## Run locally

```sh
python3 -m http.server -d docs 8000
```

## Publish on GitHub Pages

Settings → Pages → Source: **Deploy from a branch** → Branch `main`, folder `/docs`.

## Known limitations

- Export runs in real time: a 5-minute video takes about 5 minutes, and the tab must stay visible.
- Export is MP4 where the browser supports it, otherwise WebM. Chrome or Edge on desktop is recommended. Safari and phones have not been tested; filters may not apply in Safari.
- Current live docs editor has a single sequential video/image lane, one text lane and one audio lane; it is not yet a full multi-layer CapCut/OpenCut-style compositor.
- Direct URL import requires a media file endpoint with CORS. YouTube/Google video pages and embedded players are not editable source files.

## Repository layout

`docs/` is the working editor. `apps/` and `crates/` hold the early upstream rewrite (web, API, desktop), kept for future work and not used by the live site.

## License and credits

MIT. Parts of this repository come from an MIT-licensed upstream project; its copyright notice is kept in [LICENSE](LICENSE).

## SEO and NOVA Studio branding

The landing page and editor include page titles, descriptions, Open Graph/Twitter preview metadata, the NOVA Studio brand mark, robots.txt, and a sitemap. Search engine visibility still depends on crawl/index timing and the public site being reachable.
