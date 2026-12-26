import { readFile, writeFile } from 'node:fs/promises';
import PDFLib from '../web/lib/pdf-lib.min.js';
import fontkit from '../web/lib/fontkit.umd.min.js';
import { brochure } from '../web/render.mjs';
import { photos } from '../web/library.mjs';
import { example } from '../web/example.mjs';
import assert from 'node:assert/strict';
const make = (d) =>
  brochure(d, photos, (s) => readFile(new URL('../web/' + s, import.meta.url)), PDFLib, fontkit);
const pdf = await make(example);
console.log(pdf.sections, pdf.dayPages, pdf.bytes.length);
if (process.argv[2]) await writeFile(process.argv[2], pdf.bytes);
assert.equal(pdf.sections.length, 4);
const long = structuredClone(example);
long.days[0].body = 'A full description of the day. '.repeat(240);
long.included = 'Arrival, check in and airport transfers.\n'.repeat(100);
long.terms = 'Cancellation conditions. '.repeat(130);
const extended = await make(long);
assert(extended.sections.length >= 9);
const minimal = await make({
  ...example,
  cover: '',
  days: [{ title: 'A day visit', body: 'Explore on foot.' }],
});
assert.equal(minimal.sections.length, 3);
console.log('Normal, overflow and no-image cases passed');
import { blank, draft, restore } from '../web/draft.mjs';
import { creditOK } from '../web/images.mjs';
import { dates } from '../web/example.mjs';
assert.deepEqual(restore(JSON.parse(JSON.stringify(draft(example, photos)))).data, example);
assert.throws(() => restore(draft({ ...example, cover: 'outside' }, photos)));
assert.throws(() => restore(draft({ ...example, theme: 'constructor' }, photos)));
assert(creditOK(photos.querim));
assert(!creditOK({ ...photos.querim, license: 'CC BY-NC 4.0' }));
assert(!creditOK({ ...photos.querim, url: 'https://example.com' }));
assert.equal((await make(blank())).sections.length, 2);
assert.equal(dates({ ...example, start: '2028-02-27' }), '27 Feb – 1 Mar 2028');
await assert.rejects(make({ ...example, destination: '😄' }), /Unsupported/);
console.log('Draft, licence, date and character checks passed');
assert.throws(() => restore(draft({ ...example, logo: 'querim' }, photos)));
const id = 'custom-00000000-0000-0000-0000-000000000001';
const custom = { id, label: 'Uploaded photo', src: 'data:image/jpeg;base64,/9j/2Q==' };
const roundTrip = draft({ ...example, cover: id }, { ...photos, [id]: custom });
assert.deepEqual(restore(roundTrip).library[id], custom);
assert.throws(() =>
  restore({ ...roundTrip, custom: { [id]: { ...custom, src: 'https://example.com/file.jpg' } } }),
);
for (const [id, p] of Object.entries(photos)) {
  assert.equal(id, p.id);
  assert.equal(p.src, 'images/' + id + '.jpg');
  assert.match(p.url, /^https:\/\/(commons\.wikimedia\.org|www\.flickr\.com)\//);
  assert.ok(p.author && p.title && p.license && p.licenceUrl);
  assert.equal((await readFile(new URL('../web/' + p.src, import.meta.url))).readUInt16BE(), 0xffd8);
}
console.log('All starter photos and custom image references checked');
