// סמל של משחק או קטגוריה ב-games.json יכול להיות:
//   אימוג'י ("📺"), נתיב לקובץ תמונה ("icons/x.svg"), או קוד SVG שלם ("<svg ...>...</svg>")
(function () {
  function toHtml(icon) {
    const s = String(icon || '').trim();
    let src = '';
    if (s.startsWith('<svg')) {
      // בתוך img ה-SVG חייב xmlns, וסקריפטים שבתוכו לא רצים
      const svg = s.includes('xmlns=') ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      src = 'data:image/svg+xml,' + encodeURIComponent(svg);
    } else if (/^[^<>"\s]+\.(svg|png|webp|jpe?g|gif)$/i.test(s)) {
      src = s;
    }
    if (!src) return s;
    return '<img src="' + src + '" alt="" style="width:1em;height:1em;object-fit:contain;vertical-align:middle">';
  }
  window.KidLearnIcon = { html: toHtml };
})();
