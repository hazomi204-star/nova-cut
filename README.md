<div align="center">
<img src="docs/assets/icon.svg" width="96" alt="Nova Cut">

# Nova Cut — نوفا كات

محرر فيديو مجاني يعمل داخل المتصفح · A free, in-browser video editor

**[▶ جرّبه الآن / Live demo](https://hazomi204-star.github.io/nova-cut/)**
</div>

## المزايا

- استيراد الفيديو والصور والصوت من جهازك دون رفعها إلى أي خادم
- خط زمني: قص الأطراف، تقسيم، إعادة ترتيب، حذف، تراجع وإعادة
- نصوص قابلة للسحب، موسيقى، سرعة، صوت، فلاتر، تلاشي
- أبعاد 16:9 و9:16 و1:1 و4:5 بدقة 720p أو 1080p
- تصدير بلا علامة مائية، وحفظ تلقائي للمشروع في المتصفح
- واجهة عربية وإنجليزية

## Features

Local import (no uploads), timeline editing with undo/redo, draggable text, music, speed, filters, fades, four aspect ratios, watermark-free export, autosave, Arabic and English UI.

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
- One video track, one text track and one audio track row.

## Repository layout

`docs/` is the working editor. `apps/` and `crates/` hold the early upstream rewrite (web, API, desktop), kept for future work and not used by the live site.

## License and credits

MIT. The repository started from [OpenCut](https://github.com/OpenCut-app/OpenCut); the editor in `docs/` is Nova Cut's own implementation. See [LICENSE](LICENSE).
