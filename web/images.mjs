// Only a deliberately small subset of Commons licences is offered.
const safeSource = /^https:\/\/commons\.wikimedia\.org\/(?:wiki\/File:|w\/index\.php\?curid=)/i;
const media = /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//;
export function creditOK(p) {
  const by = /^CC BY ([1-4]\.[05])$/.exec(p.license);
  const base = by ? 'licenses/by/' + by[1] : 'publicdomain/zero/1.0';
  return (
    !!(by || p.license === 'CC0') &&
    safeSource.test(p.url) &&
    [base, base + '/', base + '/deed.en'].some(
      (path) => p.licenceUrl === 'https://creativecommons.org/' + path,
    ) &&
    [p.title, p.author].every((t) => typeof t === 'string' && t.trim() && t.length <= 200)
  );
}
function plain(html) {
  const node = document.createElement('textarea');
  node.innerHTML = String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replaceAll('<', '&lt;');
  return node.value.replace(/\s+/g, ' ').trim();
}
function commons(page) {
  const i = page.imageinfo?.[0],
    m = i?.extmetadata;
  if (!m || m.Restrictions?.value || i.mime !== 'image/jpeg' || i.width < 950) return;
  const author = plain(m.Attribution?.value || m.Artist?.value);
  return {
    title: page.title.replace(/^File:/, ''),
    author,
    url: i.descriptionurl,
    license: m.LicenseShortName?.value,
    licenceUrl: m.LicenseUrl?.value?.replace(/^http:/, 'https:'),
    src: i.thumburl || i.url,
    original: i.size < 12000000 ? i.url : '',
  };
}
function openverse(p) {
  if (p.mature || p.width < 950 || !p.url?.match(/\.jpe?g$/i)) return;
  return {
    title: plain(p.title),
    author: plain(p.creator),
    url: p.foreign_landing_url,
    license: p.license === 'cc0' ? 'CC0' : 'CC BY ' + p.license_version,
    licenceUrl: p.license_url?.replace(/^http:/, 'https:'),
    src: p.url,
  };
}
export async function search(q) {
  const common = {
    origin: '*',
    action: 'query',
    format: 'json',
    formatversion: 2,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: 1280,
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|Attribution|Restrictions',
  };
  const title = q.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const providers = [
    [
      'https://commons.wikimedia.org/w/api.php',
      { ...common, generator: 'search', gsrsearch: q + ' filetype:bitmap', gsrnamespace: 6, gsrlimit: 45 },
    ],
    [
      'https://en.wikipedia.org/w/api.php',
      {
        ...common,
        generator: 'images',
        gimlimit: 50,
        redirects: 1,
        titles: [...new Set([title, q])].join('|'),
      },
    ],
    ['https://api.openverse.org/v1/images/', { q, license: 'cc0,by', source: 'wikimedia', page_size: 20 }],
  ];
  for (const [url, params] of providers) {
    try {
      const res = await fetch(url + '?' + new URLSearchParams(params), {
        credentials: 'omit',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      const json = await res.json();
      const list = json.results?.map(openverse) || json.query?.pages?.map(commons) || [];
      const hits = list.filter(
        (p) =>
          p &&
          creditOK(p) &&
          media.test(p.src) &&
          (!p.original || media.test(p.original)) &&
          !/[^\u0020-\u024f\u2000-\u206f]/u.test(p.title + p.author),
      );
      if (hits.length)
        return hits.sort(
          (a, b) =>
            Number(b.title.toLowerCase().includes(q.toLowerCase())) -
            Number(a.title.toLowerCase().includes(q.toLowerCase())),
        );
    } catch {
      /* Continue with the next public catalogue on timeout or a busy API. */
    }
  }
  return [];
}
export async function getPhoto(item) {
  const sources = [
    item.src,
    item.src.replace('thumb.wikimedia.org', 'upload.wikimedia.org').split('?')[0],
    item.original,
  ];
  for (const url of new Set(sources.filter(Boolean))) {
    try {
      const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(15000) });
      if (response.ok && response.headers.get('content-type')?.startsWith('image/jpeg'))
        return await compress(await response.blob());
    } catch {
      /* Try the alternate size. */
    }
  }
  throw Error('Could not import this photo. Try another or upload your own.');
}
export async function compress(blob, logo = false) {
  if (blob.size > 16000000 || !/^image\/(jpeg|png|webp)$/.test(blob.type))
    throw Error('Choose a JPG, PNG or WebP under 16 MB.');
  const image = await createImageBitmap(blob);
  const scale = Math.min(1, (logo ? 640 : 1800) / Math.max(image.width, image.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(image.width * scale));
  c.height = Math.max(1, Math.round(image.height * scale));
  const ctx = c.getContext('2d');
  if (!logo) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, c.width, c.height);
  image.close();
  return logo ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.89);
}
