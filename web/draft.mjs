import { themes, example, emptyDay } from './example.mjs';
import { photos } from './library.mjs';
import { creditOK } from './images.mjs';
export const blank = () => ({
  ...Object.fromEntries(Object.keys(example).map((k) => [k, ''])),
  theme: 'palm',
  days: [emptyDay()],
});
export function draft(data, library) {
  const ids = [data.logo, data.cover, ...data.days.map((d) => d.photo)].filter(
    (id) => id && !Object.hasOwn(photos, id),
  );
  return { version: 1, data, custom: Object.fromEntries(ids.map((id) => [id, library[id]])) };
}
export function restore(doc) {
  const invalid = () => {
    throw Error('This file is not a valid Tripfolio draft.');
  };
  if (
    doc?.version !== 1 ||
    !Array.isArray(doc.data?.days) ||
    !doc.data.days.length ||
    doc.data.days.length > 90 ||
    !Object.hasOwn(themes, doc.data.theme)
  )
    invalid();
  function fields(obj, shape) {
    return Object.fromEntries(
      Object.keys(shape)
        .filter((k) => k !== 'days')
        .map((k) => {
          if (typeof obj?.[k] !== 'string' || obj[k].length > 20000) invalid();
          return [k, obj[k]];
        }),
    );
  }
  const data = { ...fields(doc.data, example), days: doc.data.days.map((day) => fields(day, emptyDay())) };
  if (
    data.logo &&
    (Object.hasOwn(photos, data.logo) ||
      data.cover === data.logo ||
      data.days.some((d) => d.photo === data.logo))
  )
    invalid();
  const library = { ...photos };
  for (const id of [data.logo, data.cover, ...data.days.map((d) => d.photo)]) {
    if (!id || Object.hasOwn(library, id)) continue;
    const p = doc.custom?.[id];
    if (
      !/^custom-[a-f0-9-]{36}$/.test(id) ||
      p?.id !== id ||
      typeof p.src !== 'string' ||
      !/^data:image\/(jpeg|png);base64,[a-zA-Z0-9+/]+=*$/.test(p.src) ||
      typeof p.label !== 'string' ||
      p.label.length > 250
    )
      invalid();
    if (p.url && (!creditOK(p) || id === data.logo)) invalid();
    const { src, label, title, author, url, license, licenceUrl } = p;
    library[id] = url ? { id, src, label, title, author, url, license, licenceUrl } : { id, src, label };
  }
  return { data, library };
}
let connection;
export async function local(record) {
  const db = await (connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('tripfolio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', record ? 'readwrite' : 'readonly'),
      store = tx.objectStore('drafts');
    const req = record ? store.put(record, 'current') : store.get('current');
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
