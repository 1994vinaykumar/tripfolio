import { example, emptyDay, themes, duration, date } from './example.mjs';
import { brochure } from './render.mjs';
import { photos } from './library.mjs';
import { draft, restore, blank, local } from './draft.mjs';
import { search, compress, getPhoto } from './images.mjs';

const $ = (s) => document.querySelector(s);
const escape = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const panel = $('#panel'),
  picker = $('#picker'),
  results = $('#results');
let data = structuredClone(example),
  library = { ...photos },
  tab = 0,
  day = 0,
  photoKey,
  serial = 0;
let revision = 0,
  built = -1,
  doc,
  page = 0,
  timer,
  saveTimer,
  paintID = 0,
  task,
  taskRev = -1;
const fileName = () =>
  data.destination
    .trim()
    .replace(/[^a-z0-9 -]/gi, '')
    .trim() || 'Trip';
let problemTimer;
function report(e) {
  const box = $('#error');
  box.textContent = e.message || e;
  box.hidden = false;
  clearTimeout(problemTimer);
  problemTimer = setTimeout(() => (box.hidden = true), 8000);
}
function download(name, blob) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
const cached = new Map();
async function load(src) {
  if (cached.has(src)) return cached.get(src);
  const r = await fetch(window.tripfolioAssets?.[src] || src);
  if (!r.ok) throw Error('Missing file ' + src);
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (!src.startsWith('data:')) cached.set(src, bytes);
  return bytes;
}
const engine = import('./lib/pdf.min.mjs')
  .then((pdf) => {
    pdf.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.min.mjs', import.meta.url).href;
    return pdf;
  })
  .catch(() => null);
let renderer, rendered;
async function paint() {
  if (!doc || built !== revision) return;
  const n = ++paintID,
    snapshot = doc;
  page = Math.min(Math.max(0, page), doc.sections.length - 1);
  $('#count').textContent = page + 1 + ' / ' + doc.sections.length;
  $('#section').textContent = doc.sections[page];
  $('#back').disabled = page === 0;
  $('#next').disabled = page === doc.sections.length - 1;
  const index = page;
  try {
    const pdf = await engine;
    if (!pdf) throw Error();
    if (rendered !== snapshot) {
      rendered = snapshot;
      renderer?.destroy();
      renderer = pdf.getDocument({ data: snapshot.bytes.slice(), isEvalSupported: false });
    }
    const pdfDoc = await renderer.promise;
    const p = await pdfDoc.getPage(index + 1);
    const viewport = p.getViewport({ scale: 2.2 }),
      canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.setAttribute('aria-label', doc.sections[index] + ' page ' + (index + 1));
    await p.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    if (n === paintID && snapshot === doc) {
      $('#stage').replaceChildren(canvas);
      $('#stage').scrollTop = 0;
    }
  } catch {
    if (n === paintID) report('Preview unavailable. Download the PDF to view it.');
  }
}
function follow() {
  if (!doc) return;
  page = tab === 1 ? doc.dayPages[day] || 1 : tab === 2 ? doc.offerPage : 0;
  paint();
}
function generate() {
  if (task && taskRev === revision) return task;
  const rev = revision;
  taskRev = rev;
  task = brochure(structuredClone(data), { ...library }, load, window.PDFLib, window.fontkit)
    .then((output) => {
      if (rev !== revision) return;
      doc = output;
      built = rev;
      follow();
      return doc;
    })
    .catch((e) => {
      if (rev === revision) {
        $('#section').textContent = 'Check text';
        $('#stage').replaceChildren();
        report(e);
      }
    })
    .finally(() => {
      if (rev === revision) task = null;
    });
  return task;
}
function changed() {
  revision++;
  $('#section').textContent = 'Updating…';
  $('#error').hidden = true;
  $('#saved').textContent = 'Saving…';
  clearTimeout(timer);
  clearTimeout(saveTimer);
  timer = setTimeout(generate, 320);
  const rev = revision;
  saveTimer = setTimeout(
    () =>
      local(draft(data, library))
        .then(() => {
          if (rev === revision) $('#saved').textContent = 'Saved in this browser';
        })
        .catch(() => ($('#saved').textContent = 'Autosave unavailable · Save a copy')),
    140,
  );
}
$('#download').onclick = async () => {
  const btn = $('#download');
  btn.disabled = true;
  try {
    clearTimeout(timer);
    const pdf = revision === built ? doc : await generate();
    if (pdf) download(fileName() + '-itinerary.pdf', new Blob([pdf.bytes], { type: 'application/pdf' }));
  } finally {
    btn.disabled = false;
  }
};
$('#next').onclick = () => {
  page++;
  paint();
};
$('#back').onclick = () => {
  page--;
  paint();
};
$('#zoom').onclick = (e) =>
  (e.target.textContent = $('#stage').classList.toggle('large') ? 'Fit page' : 'Zoom +');
document.querySelectorAll('#switch button').forEach(
  (b, i) =>
    (b.onclick = () => {
      document.body.classList.toggle('show', !!i);
      document.querySelectorAll('#switch button').forEach((x) => x.classList.toggle('active', x === b));
    }),
);
function select(i) {
  tab = i;
  document.querySelectorAll('nav button').forEach((b, n) => b.classList.toggle('active', i === n));
  draw();
  $('#editor').scrollTop = 0;
  follow();
}
document.querySelectorAll('nav button').forEach((b, i) => (b.onclick = () => select(i)));
function replace(state) {
  data = state.data;
  library = state.library || { ...photos };
  day = 0;
  changed();
  select(0);
  $('#switch button').click();
}
const warn = () => confirm('Replace the current trip? Save a copy first if you want to keep it.');
$('#new').onclick = () => {
  if (!warn()) return;
  const fresh = blank();
  if (data.agency !== example.agency && confirm('Keep your agency details, logo and colours?')) {
    for (const key of ['agency', 'contact', 'email', 'phone', 'site', 'logo', 'theme'])
      fresh[key] = data[key];
  }
  replace(restore(draft(fresh, library)));
};
$('#sample').onclick = () => {
  if (warn()) replace({ data: structuredClone(example) });
};
$('#copy').onclick = () =>
  download(
    fileName() + '.trip.json',
    new Blob([JSON.stringify(draft(data, library))], { type: 'application/json' }),
  );
$('#open').onclick = () => $('#file').click();
$('#file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 100000000) throw Error('Draft is over 100 MB.');
    const state = restore(JSON.parse(await f.text()));
    if (warn()) replace(state);
  } catch (err) {
    report(err);
  }
};
const owner = () => (tab === 1 ? data.days[day] : data);
function field(key, label, type = 'text', hint = '') {
  const value = escape(owner()[key]);
  const attrs = `data-key="${key}" placeholder="${escape(hint)}"`;
  return `<label>${label}${typeof type === 'number' ? `<textarea rows="${type}" maxlength="20000" ${attrs}>${value}</textarea>` : `<input type="${type}" maxlength="${key === 'title' ? 125 : 85}" value="${value}" ${attrs}>`}</label>`;
}
function photo(key) {
  const p = library[owner()[key]],
    logo = key === 'logo',
    name = logo ? 'logo' : key === 'cover' ? 'cover' : 'photo';
  return `<div class="photo">${p ? `<img class="${key}" src="${escape(p.src)}" alt="">` : ''}<div><b>${p ? escape(p.label) : logo ? 'Agency logo' : key === 'cover' ? 'Cover image' : 'Day photo'}</b>
 <button data-photo="${key}">${p ? 'Change' : 'Add'} ${name}</button> ${p ? `<button class="remove" data-remove="${key}">Remove</button>` : ''}</div></div>`;
}
const title = (sub, head) => `<div class="eyebrow">${sub}</div><h1>${head}</h1>`;
const pair = (a, b) => `<div class="pair">${a}${b}</div>`;
function draw() {
  if (tab === 0)
    panel.innerHTML =
      title(duration(data), 'Trip overview') +
      photo('cover') +
      field('destination', 'Destination', 'text', 'e.g. Phuket & Krabi') +
      field('title', 'Cover subtitle', 'text', 'A short introduction to the trip') +
      pair(field('client', 'Prepared for'), field('travellers', 'Travellers', 'text', '2 adults')) +
      field('start', 'Departure date · optional', 'date') +
      `<div class="legend">Colour theme</div><div class="themes">${Object.entries(themes)
        .map(
          ([key, [name, color]]) =>
            `<button data-theme="${key}" class="${data.theme === key ? 'active' : ''}"><i style="background:${color}"></i>${name}</button>`,
        )
        .join(
          '',
        )}</div><div class="row"><small>Dates follow the number of days.</small><button data-go="1">Edit days →</button></div>`;
  if (tab === 1)
    panel.innerHTML =
      title(duration(data), 'Day by day') +
      `<div class="row"><select id="day" aria-label="Select day">${data.days.map((d, i) => `<option ${day === i ? 'selected' : ''} value="${i}">Day ${i + 1} · ${escape(date(data, i) || d.title || 'Flexible')}</option>`).join('')}</select><button data-act="add">+ Add day</button></div>` +
      photo('photo') +
      field('title', 'Day title') +
      field('location', 'Location') +
      field('body', 'Plan for the day', 5) +
      pair(field('stay', 'Hotel or stay'), field('meals', 'Meals')) +
      `<div class="row"><button data-act="earlier" ${day ? '' : 'disabled'}>← Earlier</button><button data-act="later" ${day === data.days.length - 1 ? 'disabled' : ''}>Later →</button><button class="danger" data-act="delete" ${data.days.length === 1 ? 'disabled' : ''}>Delete day</button></div>`;
  if (tab === 2)
    panel.innerHTML =
      title('Quote & conditions', 'Trip pricing') +
      pair(
        field('price', 'Price with currency', 'text', '₹18,500'),
        field('basis', 'Rate applies to', 'text', 'Per couple'),
      ) +
      field('validity', 'Validity or availability') +
      field('included', 'Included · one item per line', 4) +
      field('excluded', 'Not included · one item per line', 4) +
      field('terms', 'Booking and cancellation notes', 5);
  if (tab === 3)
    panel.innerHTML =
      title('Your brand', 'Agency details') +
      photo('logo') +
      field('agency', 'Agency name') +
      field('contact', 'Travel advisor') +
      field('phone', 'Phone or WhatsApp', 'tel') +
      field('email', 'Email', 'email') +
      field('site', 'Website') +
      '<p>Use a logo you have permission to reproduce. PNG with a transparent background works best.</p>';
}
panel.oninput = (e) => {
  const key = e.target.dataset.key;
  if (key) {
    owner()[key] = e.target.value;
    changed();
  }
};
panel.onchange = (e) => {
  if (e.target.id === 'day') {
    day = Number(e.target.value);
    select(1);
  }
};
panel.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { theme, act, photo, remove, go } = b.dataset;
  if (go) return select(+go);
  if (photo) {
    photoKey = photo;
    if (photo === 'logo') return $('#image').click();
    $('#query').value = owner().location || data.destination;
    showPhotos(Object.values(library).filter((p) => p.id !== data.logo));
    picker.showModal();
    picker.scrollTop = 0;
    return;
  }
  if (remove) {
    if (remove === 'logo') delete library[data.logo];
    owner()[remove] = '';
  }
  if (theme) data.theme = theme;
  if (act) {
    const days = data.days;
    if (act === 'add') {
      if (days.length >= 90) return report('This edition supports up to 90 days.');
      days.push(emptyDay());
      day = days.length - 1;
    } else if (act === 'delete') {
      if (days.length === 1 || !confirm('Delete day ' + (day + 1) + '?')) return;
      days.splice(day, 1);
      day = Math.min(day, days.length - 1);
    } else {
      const pos = day + (act === 'earlier' ? -1 : 1);
      [days[day], days[pos]] = [days[pos], days[day]];
      day = pos;
    }
    $('#editor').scrollTop = 0;
  }
  changed();
  draw();
};
function choose(id) {
  owner()[photoKey] = id;
  if (picker.open) picker.close();
  changed();
  draw();
}
function storePhoto(src, label, credit = {}) {
  if (photoKey === 'logo') delete library[data.logo];
  const id = 'custom-' + crypto.randomUUID();
  library[id] = { ...credit, id, label, src };
  choose(id);
}
function showPhotos(items) {
  const current = ++serial;
  results.replaceChildren();
  for (const item of items) {
    const card = document.createElement('article'),
      button = document.createElement('button'),
      image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = item.src;
    image.onerror = () => {
      if (item.original && image.src !== item.original) {
        image.src = item.original;
        return;
      }
      card.remove();
      if (current === serial && !results.childElementCount)
        results.textContent = 'Images unavailable. Try a different place or upload your own.';
    };
    const label = item.label || item.title.replace(/\.jpe?g$/i, '');
    button.append(image, label);
    card.append(button);
    if (item.url) {
      const source = document.createElement('a');
      source.href = item.url;
      source.rel = 'noopener noreferrer';
      source.target = '_blank';
      source.textContent = item.license + ' ↗';
      card.append(source, ' · ' + item.author);
    }
    button.onclick = async () => {
      if (item.id) return choose(item.id);
      button.disabled = true;
      button.lastChild.textContent = 'Importing…';
      try {
        const src = await getPhoto(item);
        if (current === serial && picker.open) {
          const { title, author, url, license, licenceUrl } = item;
          storePhoto(src, label, { title, author, url, license, licenceUrl });
        }
      } catch (err) {
        button.lastChild.textContent = err.message;
        button.disabled = false;
      }
    };
    results.append(card);
  }
  if (!items.length) results.textContent = 'No matches. Try Search online, another place or your own upload.';
}
$('#query').oninput = (e) => {
  const q = e.target.value.toLowerCase().trim();
  showPhotos(
    Object.values(library).filter(
      (p) => p.id !== data.logo && [p.place, p.title, p.label].join(' ').toLowerCase().includes(q),
    ),
  );
};
$('#search').onsubmit = async (e) => {
  e.preventDefault();
  const q = $('#query').value.trim();
  if (!q) return;
  const id = ++serial;
  results.textContent = 'Searching for CC BY and CC0 photos…';
  const hits = await search(q);
  if (serial === id && picker.open) showPhotos(hits);
};
$('#all').onclick = () => {
  $('#query').value = '';
  showPhotos(Object.values(photos));
};
$('#upload').onclick = () => $('#image').click();
$('#close').onclick = () => picker.close();
picker.onclose = () => serial++;
$('#image').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const key = photoKey,
    id = ++serial;
  try {
    const src = await compress(f, key === 'logo');
    if (id === serial) storePhoto(src, key === 'logo' ? 'Your logo' : 'Uploaded photo');
  } catch (err) {
    if (picker.open) results.textContent = err.message;
    else report(err);
  }
};
async function init() {
  try {
    const state = await local();
    if (state) {
      ({ data, library } = restore(state));
      $('#saved').textContent = 'Saved in this browser';
    } else $('#saved').textContent = 'Editable Goa example';
  } catch {
    $('#saved').textContent = 'Could not load draft · Save a copy';
  }
  select(0);
  generate();
}
init();
