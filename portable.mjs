// Build a portable HTML edition using only Node's standard library.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { photos } from './web/library.mjs';

const read = (f) => readFileSync('web/' + f, 'utf8');
const uri = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64');
const asset = (mime, path) => uri(mime, readFileSync('web/' + path));
const js = (s) => uri('text/javascript', s);
let style = read('style.css');
const fonts = {};
for (const f of readdirSync('web/fonts').filter((x) => x.endsWith('.ttf'))) {
  const key = 'fonts/' + f;
  style = style.replaceAll(key, (fonts[key] = asset('font/ttf', key)));
}
const modules = {};
for (const path of [
  'example.mjs',
  'images.mjs',
  'library.mjs',
  'draft.mjs',
  'render.mjs',
  'lib/pdf.min.mjs',
  'lib/pdf.worker.min.mjs',
]) {
  let body = read(path);
  if (path === 'library.mjs') {
    for (const p of Object.values(photos)) p.src = asset('image/jpeg', p.src);
    body = 'export const photos=' + JSON.stringify(photos);
  }
  modules['trip/' + path] = js(body.replaceAll(/(from\s*['"])\.\//g, '$1trip/'));
}
const licences = ['fonts', 'lib']
  .flatMap((dir) =>
    readdirSync('web/' + dir)
      .filter((n) => n.endsWith('LICENSE'))
      .map((n) => n + '\n' + read(dir + '/' + n)),
  )
  .join('\n\n');
const credits = Object.values(photos)
  .map((p) => [p.title, p.author, p.url, p.license, p.licenceUrl].join(' · '))
  .join('\n');
const notices = [
  'Tripfolio v1.0.0 · Copyright 2026 Tripfolio contributors',
  'Source code https://github.com/1994vinaykumar/tripfolio/tree/v1.0.0',
  readFileSync('LICENSE', 'utf8'),
  licences,
  'Starter photos resized for display and cropped in PDFs',
  credits,
].join('\n\n');
const legal = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const app = read('app.mjs').replaceAll(/((?:from\s*|import\()['"])\.\//g, '$1trip/');
const scripts = ['lib/pdf-lib.min.js', 'lib/fontkit.umd.min.js']
  .map((p) => '<script src="' + js(read(p)) + '"></script>')
  .join('\n');
const entry =
  '<script type="module">globalThis.pdfjsWorker=await import("trip/lib/pdf.worker.min.mjs");\nwindow.tripfolioAssets=' +
  JSON.stringify(fonts) +
  ';\n' +
  app +
  '</script>';
const html = read('index.html')
  .replace("script-src 'self'", "script-src 'self' data: 'unsafe-inline'")
  .replace("font-src 'self'", "font-src 'self' data:")
  .replace("default-src 'self';", "default-src 'self'; font-src 'self' data:;")
  .replace(/<link rel="stylesheet"[^>]+>/, '<style>' + style + '</style>')
  .replace(/<script[^>]*><\/script>/g, '')
  .replace(
    '</body>',
    () =>
      '<pre hidden>' +
      legal +
      '</pre>' +
      scripts +
      '<script type="importmap">' +
      JSON.stringify({ imports: modules }) +
      '</script>' +
      entry +
      '</body>',
  );
writeFileSync('docs/Tripfolio.html', html);
writeFileSync(
  'docs/PHOTOS.md',
  '# Starter photo credits\n\nImages are resized for display and cropped to fit each PDF. Follow each title for the original. Check subject rights for your intended use.\n\n' +
    Object.values(photos)
      .map(
        (p) =>
          '- ' +
          p.id +
          '.jpg · [' +
          p.title +
          '](' +
          p.url +
          ') by ' +
          p.author +
          ' · [' +
          p.license +
          '](' +
          p.licenceUrl +
          ')',
      )
      .join('\n') +
    '\n',
);
