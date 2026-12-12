const dict = {
  ar: {
    brand:'نوفا كات', tagline:'محرر فيديو مجاني يعمل داخل متصفحك', hero:'قصّ، رتّب، أضف النصوص والموسيقى، ثم صدّر. ملفاتك تبقى على جهازك ولا تُرفع إلى أي خادم.',
    start:'ابدأ التحرير', f1:'خاص بالكامل', f1d:'المعالجة كلها داخل المتصفح.', f2:'خط زمني متكامل', f2d:'قص وتقسيم وترتيب ونصوص وموسيقى.', f3:'تصدير مباشر', f3d:'احفظ الفيديو على جهازك دون علامة مائية.', based:'رخصة MIT',
    saveProject:'حفظ المشروع', loadProject:'فتح مشروع', import:'استيراد ملفات', urlImport:'استيراد من رابط مباشر', urlPrompt:'ألصق رابط ملف فيديو/صورة/صوت مباشر (ليس رابط YouTube).', urlBad:'تعذر تحميل الرابط. تأكد أنه رابط ملف مباشر ويسمح CORS.', media:'المكتبة', empty:'اسحب فيديو أو صورة أو صوتاً إلى هنا', add:'أضف إلى الخط الزمني', play:'تشغيل / إيقاف', split:'تقسيم', del:'حذف', undo:'تراجع', redo:'إعادة', text:'نص', export:'تصدير', newp:'مشروع جديد', confirmNew:'سيُحذف المشروع الحالي وملفاته من هذا المتصفح. متابعة؟', ratio:'الأبعاد', quality:'الدقة',
    props:'الخصائص', none:'اختر عنصراً من الخط الزمني لتعديله.', volume:'الصوت', speed:'السرعة', brightness:'السطوع', contrast:'التباين', saturation:'التشبع', fade:'تلاشي (ثانية)', fit:'ملاءمة الإطار', contain:'احتواء', cover:'ملء', content:'المحتوى', size:'الحجم', color:'اللون', bg:'خلفية للنص', duration:'المدة (ثانية)', start_:'البداية (ثانية)', defaultText:'نوفا كات', trackText:'نص', trackVideo:'فيديو', trackAudio:'صوت', zoom:'تكبير',
    exporting:'جارٍ التصدير… أبقِ هذه الصفحة ظاهرة', cancel:'إلغاء', done:'تم التصدير، وحُفظ الملف في التنزيلات.', nothing:'أضف فيديو أو صورة أولاً.', badFile:'تعذّر فتح الملف: ', noExport:'متصفحك لا يدعم التصدير. جرّب Chrome أو Edge.', noSave:'تعذّر الحفظ في المتصفح (قد تكون المساحة ممتلئة).'
  },
  en: {
    brand:'Nova Cut', tagline:'A free video editor that runs in your browser', hero:'Trim, arrange, add text and music, then export. Your files stay on your device and are never uploaded.',
    start:'Start editing', f1:'Fully private', f1d:'All processing happens in the browser.', f2:'Real timeline', f2d:'Trim, split, reorder, text and music.', f3:'Direct export', f3d:'Save to your device, no watermark.', based:'MIT License',
    saveProject:'Save project', loadProject:'Open project', import:'Import files', urlImport:'Import from direct URL', urlPrompt:'Paste a direct video/image/audio file URL (not a YouTube watch link).', urlBad:'Could not load URL. Use a direct media file URL with CORS enabled.', media:'Library', empty:'Drop video, images or audio here', add:'Add to timeline', play:'Play / pause', split:'Split', del:'Delete', undo:'Undo', redo:'Redo', text:'Text', export:'Export', newp:'New project', confirmNew:'This removes the current project and its files from this browser. Continue?', ratio:'Aspect', quality:'Resolution',
    props:'Properties', none:'Select a timeline item to edit it.', volume:'Volume', speed:'Speed', brightness:'Brightness', contrast:'Contrast', saturation:'Saturation', fade:'Fade (s)', fit:'Frame fit', contain:'Fit', cover:'Fill', content:'Content', size:'Size', color:'Color', bg:'Text background', duration:'Duration (s)', start_:'Start (s)', defaultText:'Nova Cut', trackText:'Text', trackVideo:'Video', trackAudio:'Audio', zoom:'Zoom',
    exporting:'Exporting… keep this page visible', cancel:'Cancel', done:'Export finished. Check your downloads.', nothing:'Add a video or image first.', badFile:'Could not open file: ', noExport:'Your browser does not support export. Try Chrome or Edge.', noSave:'Could not save in this browser (storage may be full).'
  }
};
let lang = 'ar';
try { lang = localStorage.getItem('novacut.lang') === 'en' ? 'en' : 'ar'; } catch {}
export const t = (key) => dict[lang][key] ?? key;
export function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-title]')) { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); }
  const btn = document.getElementById('lang');
  if (btn) btn.textContent = lang === 'ar' ? 'English' : 'العربية';
}
export function toggleLang() {
  lang = lang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('novacut.lang', lang); } catch {}
  applyLang();
}
