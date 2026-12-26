import { themes, duration, dates, date } from './example.mjs';
const W = 595.28,
  H = 841.89,
  L = 39,
  R = W - L,
  T = R - L;
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
export async function brochure(data, library, load, PDFLib, fontkit) {
  const { PDFDocument, rgb, PDFName, PDFString } = PDFLib;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const d = data,
    [, ink, tint, rust, paper] = themes[d.theme] || themes.palm;
  const muted = '#53645f',
    text = '#213331',
    white = '#ffffff',
    hair = '#d4dad5';
  const [regular, bold, serif] = await Promise.all(
    ['DM400', 'DM700', 'Fraunces400'].map(async (face) =>
      pdf.embedFont(await load('fonts/' + face + '.ttf'), { subset: true }),
    ),
  );
  const chars = new Set(regular.getCharacterSet()),
    missing = new Set();
  const used = [...new Set([d.cover, ...d.days.map((x) => x.photo)].filter(Boolean))];
  const images = {};
  for (const k of [...new Set([...used, d.logo].filter(Boolean))]) {
    const photo = library[k];
    if (!photo) throw Error('Select a replacement for a missing photo.');
    const bytes = await load(photo.src);
    images[k] = bytes[0] === 137 ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
  }
  const credits = used.map((k) => library[k]).filter((p) => p.url);
  const agency = d.agency.trim() || 'Travel itinerary',
    dest = d.destination.trim() || 'Your journey';
  pdf.setTitle([dest, d.title].filter(Boolean).join(' • '));
  pdf.setAuthor(agency);
  pdf.setCreator('Tripfolio');
  let page,
    y = 0;
  const sections = [],
    dayPages = [];
  const color = (c) => rgb(...hex(c));
  const rect = (x, top, w, h, c) =>
    page.drawRectangle({ x, y: H - top - h, width: w, height: h, color: color(c) });
  const line = (x, top, w, c = hair) => rect(x, top, w, 0.7, c);
  function clean(str) {
    const s = String(str ?? '')
      .normalize('NFC')
      .replace(/[\t\r]/g, ' ')
      .replace(/\u00a0/g, ' ');
    for (const ch of s) if (ch !== '\n' && !chars.has(ch.codePointAt(0))) missing.add(ch);
    return s;
  }
  const width = (s, f, size) => f.widthOfTextAtSize(s, size);
  function label(str, x, top, size = 11, f = regular, c = text, max = T, align = 'left') {
    let s = clean(str).replace(/\n/g, ' ').trim();
    if (!s) return;
    if (f === serif && Array.from(s).some((ch) => !serifSet.has(ch.codePointAt(0)))) f = bold;
    const w = width(s, f, size);
    if (w > max) size *= max / w;
    const xx = align === 'right' ? x - width(s, f, size) : x;
    page.drawText(s, { x: xx, y: H - top - size, font: f, size, color: color(c) });
  }
  const serifSet = new Set(serif.getCharacterSet());
  function wrap(value, space, size, f = regular) {
    const out = [];
    for (const para of clean(value).split('\n')) {
      let row = '';
      for (let word of para.trim().split(/\s+/)) {
        if (!word) continue;
        if (row && width(row + ' ' + word, f, size) > space) {
          out.push(row);
          row = '';
        }
        if (width(word, f, size) > space) {
          let part = '';
          for (const ch of word) {
            if (width(part + ch, f, size) > space) {
              out.push(part);
              part = '';
            }
            part += ch;
          }
          word = part;
        }
        row += (row ? ' ' : '') + word;
      }
      if (row) out.push(row);
    }
    return out;
  }
  function link(str, url, x, top, sz, max) {
    if (!/^https:\/\//i.test(url)) return;
    label(str, x, top, sz, bold, ink, max);
    const w = Math.min(max, width(str, bold, sz));
    line(x, top + sz + 2, w, ink);
    const annotation = pdf.context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [x, H - top - sz - 4, x + w, H - top + 2],
      Border: [0, 0, 0],
      A: {
        Type: 'Action',
        S: 'URI',
        URI: PDFString.of(new URL(url).href.replace(/[()]/g, (ch) => (ch === '(' ? '%28' : '%29'))),
      },
    });
    page.node.addAnnot(pdf.context.register(annotation));
  }
  function image(k, x, top, w, h, contain = false) {
    const im = images[k];
    if (!im) return;
    const scale = (contain ? Math.min : Math.max)(w / im.width, h / im.height);
    const iw = im.width * scale,
      ih = im.height * scale;
    page.pushOperators(
      PDFLib.pushGraphicsState(),
      PDFLib.rectangle(x, H - top - h, w, h),
      PDFLib.clip(),
      PDFLib.endPath(),
    );
    page.drawImage(im, { x: x + (w - iw) / 2, y: H - top - h + (h - ih) / 2, width: iw, height: ih });
    page.pushOperators(PDFLib.popGraphicsState());
  }
  function emblem(x, top, c) {
    page.drawCircle({ x: x + 11, y: H - top - 9, size: 6, color: color(c) });
    for (let i = 0; i < 3; i++) rect(x + i * 3, top + 11 + i * 3, 23 - i * 6, 1.4, i === 0 ? paper : c);
  }
  function start(section, cover = false) {
    page = pdf.addPage([W, H]);
    sections.push(section);
    rect(0, 0, W, H, paper);
    if (d.logo) image(d.logo, L, 15, 58, 34, true);
    else emblem(L, 21, rust);
    label(agency, L + (d.logo ? 68 : 32), 22, 13, bold, ink, 275);
    label(cover ? 'TRAVEL ITINERARY' : dest.toUpperCase(), R, 25, 9, bold, ink, 146, 'right');
    if (!cover) line(L, 59, T, hair);
    y = 78;
  }
  start('Cover', true);
  rect(0, 64, W, 465, tint);
  if (d.cover) image(d.cover, 0, 64, W, 465);
  else {
    for (let r = 150; r > 24; r -= 18)
      page.drawCircle({ x: W / 2, y: H - 300, size: r, borderColor: color(ink), borderWidth: 0.7 });
    page.drawCircle({ x: W / 2, y: H - 300, size: 78, color: color(rust) });
  }
  rect(0, 529, W, 202, ink);
  label(duration(d).toUpperCase(), L, 550, 10, bold, tint, 220);
  label(dates(d), R, 548, 12, bold, white, 255, 'right');
  label(dest, L - 2, 569, 67, serif, white, T);
  const coverTitle = wrap(d.title, T, 17).slice(0, 3);
  if (wrap(d.title, T, 17).length > 3) throw Error('Shorten the cover subtitle to three lines.');
  coverTitle.forEach((s, i) => label(s, L, 656 + i * 20, 17, regular, tint));
  label('PREPARED FOR', L, 753, 9, bold, rust);
  label(d.client || 'Our guests', L, 770, 17, bold, ink, 300);
  label(d.travellers, R, 769, 14, bold, ink, 190, 'right');
  line(L, 801, T);
  label([d.phone, d.email, d.site].filter(Boolean).join('    /    '), L, 812, 10, regular, ink, T);
  function heading(title, section) {
    start(section);
    label(title, L, 73, 28, serif, ink, T - 110);
    label(section.toUpperCase(), R, 86, 9, bold, rust, 105, 'right');
    y = 124;
  }
  const limit = 780;
  for (const [i, day] of d.days.entries()) {
    const number = String(i + 1).padStart(2, '0'),
      name = day.title || 'Day ' + (i + 1);
    const rows = wrap(day.body, T, 11.3);
    const foot = wrap(
      [day.stay ? 'Stay  /  ' + day.stay : '', day.meals ? 'Meals  /  ' + day.meals : '']
        .filter(Boolean)
        .join('       •       '),
      T,
      10,
      bold,
    );
    const photoH = day.photo ? 135 : 0;
    const firstHeight = photoH + 66 + Math.min(5, rows.length) * 16 + foot.length * 14 + 14;
    if (!i || y + firstHeight > limit || y >= 620) heading('Day by day', 'Itinerary');
    dayPages.push(sections.length - 1);
    if (day.photo) {
      image(day.photo, L, y, T, photoH);
      y += photoH + 12;
    }
    const dayTitle = (continued = false) => {
      label('DAY ' + number + (continued ? '   /   CONTINUED' : ''), L, y, 10, bold, rust, 160);
      label(
        [day.location, date(d, i)].filter(Boolean).join('    /    '),
        R,
        y,
        10,
        bold,
        muted,
        325,
        'right',
      );
      label(name, L, y + 16, 21, serif, ink);
      y += 49;
    };
    dayTitle();
    function more() {
      heading('Day by day', 'Itinerary');
      dayTitle(true);
    }
    for (const s of rows) {
      if (y + 17 > limit) more();
      label(s, L, y, 11.3, regular, text);
      y += 16;
    }
    if (foot.length) {
      if (y + 12 + foot.length * 14 > limit) more();
      y += 9;
      for (const s of foot) {
        if (y + 14 > limit) more();
        label(s, L, y, 10, bold, ink);
        y += 14;
      }
    }
    y += 15;
    if (i < d.days.length - 1 && y < limit) line(L, y, T);
    y += 17;
  }
  const showSummary = !!(
    d.price ||
    d.validity ||
    d.basis ||
    d.included ||
    d.excluded ||
    d.terms ||
    d.contact ||
    d.phone ||
    d.email ||
    d.site ||
    credits.length
  );
  const offerPage = showSummary ? sections.length : sections.length - 1;
  if (showSummary) heading('The details', 'Trip summary');
  if (d.price || d.basis || d.validity) {
    rect(L, y, T, 84, ink);
    label(d.price || 'On request', L + 17, y + 10, 26, bold, white, 248);
    label(d.basis, R - 17, y + 19, 11, bold, tint, 215, 'right');
    label(d.validity, L + 17, y + 52, 10, regular, white, T - 34);
    y += 107;
  }
  function moreDetails() {
    heading('The details', 'Trip summary');
  }
  function column(value) {
    return String(value)
      .split('\n')
      .filter((s) => s.trim())
      .flatMap((s) => wrap(s.replace(/^[-•]\s*/, ''), T / 2 - 28, 11).map((val, i) => ({ val, first: !i })));
  }
  const left = column(d.included),
    right = column(d.excluded);
  while (left.length || right.length) {
    if (y + 65 > limit) moreDetails();
    if (left.length) label('Included', L, y, 18, serif, ink);
    if (right.length) label('Not included', L + T / 2 + 10, y, 18, serif, ink);
    y += 34;
    while ((left.length || right.length) && y + 19 <= limit) {
      for (const [col, x] of [
        [left, L],
        [right, L + T / 2 + 10],
      ]) {
        const row = col.shift();
        if (!row) continue;
        if (row.first) rect(x, y + 6, 5, 1.6, rust);
        label(row.val, x + 12, y, 11, regular, text, T / 2 - 28);
      }
      y += 18;
    }
    y += 20;
  }
  if (d.terms) {
    if (y + 66 > limit) moreDetails();
    line(L, y, T);
    y += 18;
    label('Booking notes', L, y, 18, serif, ink);
    y += 31;
    for (const row of wrap(d.terms, T, 11)) {
      if (y + 18 > limit) moreDetails();
      label(row, L, y, 11);
      y += 16;
    }
    y += 22;
  }
  const details = [d.contact, d.phone, d.email, d.site].filter(Boolean);
  if (details.length) {
    if (y + 72 > limit) moreDetails();
    rect(L, y, T, 57, tint);
    label(d.contact || agency, L + 14, y + 8, 12, bold, ink, T - 28);
    label(
      [d.phone, d.email, d.site].filter(Boolean).join('   /   '),
      L + 14,
      y + 29,
      10,
      regular,
      ink,
      T - 28,
    );
    y += 78;
  }
  const creditHeader = () => {
    line(L, y, T);
    y += 12;
    label('PHOTOGRAPHY', L, y, 8.8, bold, ink);
    label(
      'Cropped to fit. Select a title or licence to open the source.',
      R,
      y,
      8.7,
      regular,
      muted,
      340,
      'right',
    );
    y += 20;
  };
  if (credits.length) {
    if (y + 40 + Math.min(credits.length, 5) * 16 > limit) moreDetails();
    creditHeader();
    for (const item of credits) {
      const titles = wrap(item.title, 255, 8.6, bold),
        authors = wrap(item.author, 150, 8.6);
      const h = Math.max(1, titles.length, authors.length) * 12 + 5;
      if (y + h > limit) {
        moreDetails();
        creditHeader();
      }
      titles.forEach((t, j) => link(t, item.url, L, y + j * 12, 8.6, 255));
      authors.forEach((a, j) => label(a, L + 265, y + j * 12, 8.6, regular, muted, 150));
      link(item.license, item.licenceUrl, R - 90, y, 8.6, 90);
      y += h;
    }
  }
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    if (!i) return;
    page = p;
    line(L, 798, T);
    label([agency, d.phone || d.email].filter(Boolean).join('    /    '), L, 810, 9, regular, ink, T - 70);
    label(
      String(i + 1).padStart(2, '0') + '    /    ' + String(pages.length).padStart(2, '0'),
      R,
      810,
      9,
      bold,
      ink,
      65,
      'right',
    );
  });
  if (missing.size)
    throw Error(
      'Unsupported characters in the PDF font: ' +
        [...missing].slice(0, 8).join(' ') +
        ' — use Latin text or remove emoji.',
    );
  return { bytes: await pdf.save(), sections, dayPages, offerPage };
}
