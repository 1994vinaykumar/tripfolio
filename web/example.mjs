export const example = {
  agency: 'Marigold Travels',
  contact: 'Anika · Travel designer',
  email: 'hello@example.com',
  phone: '',
  site: '',
  logo: '',
  destination: 'Goa',
  title: 'A slow escape to the Konkan coast',
  client: 'The Mehta family',
  travellers: '2 adults & 1 child',
  start: '2027-02-12',
  cover: 'querim',
  theme: 'palm',
  days: [
    {
      title: 'Arrive on the coast',
      location: 'North Goa',
      photo: 'calangute',
      stay: 'Calangute · Boutique hotel',
      meals: 'Dinner',
      body: 'Meet your driver at the airport and settle into your hotel in Calangute. In the late afternoon, walk down to the beach to watch the fishing boats come in. The evening is free for dinner at the hotel.',
    },
    {
      title: 'Headlands and a beach sunset',
      location: 'Vagator & Mandrem',
      photo: 'vagator',
      stay: 'Calangute · Boutique hotel',
      meals: 'Breakfast',
      body: 'Start with the climb to Chapora Fort for views over the river and the sea. Break for lunch near Vagator, then drive north to Mandrem. Leave time for a long walk on the sand before the ride back.',
    },
    {
      title: 'Old Goa and the Latin Quarter',
      location: 'Old Goa & Panaji',
      photo: 'fontainhas',
      stay: 'Calangute · Boutique hotel',
      meals: 'Breakfast',
      body: 'Visit the Basilica of Bom Jesus and Sé Cathedral in the morning. After lunch in Panaji, follow the narrow lanes of Fontainhas past tiled roofs and painted balconies. End with a stroll by the Mandovi.',
    },
    {
      title: 'One last morning by the sea',
      location: 'Calangute',
      photo: 'mandrem',
      stay: '',
      meals: 'Breakfast',
      body: 'Take the morning at your own pace. Enjoy breakfast and check out before your private transfer to the airport. Your driver will confirm the pickup time against your flight details.',
    },
  ],
  price: '₹32,500',
  basis: 'Total for the family',
  validity: 'Illustrative quote · Subject to availability',
  included:
    'Three nights in one family room\nBreakfast on days 2–4 and dinner on day 1\nPrivate return airport transfers\nPrivate sightseeing on days 2 and 3',
  excluded:
    'Airfare and train tickets\nMeals outside the stated plan\nEntry tickets and optional activities\nPersonal expenses and gratuities',
  terms:
    'The final hotel and pickup times will be confirmed in writing before payment. Any change in dates or room category may affect the price. Please ask for the cancellation schedule before booking.',
};
export const emptyDay = () => ({ title: '', location: '', body: '', stay: '', meals: '', photo: '' });
export const themes = {
  palm: ['Palm', '#103e39', '#ebefde', '#bb572c', '#faf9f3'],
  marine: ['Marine', '#142f51', '#dfeaf6', '#426899', '#fbfcff'],
  clay: ['Clay', '#632e2f', '#f6e6d8', '#ac4524', '#fff9f3'],
};
export const duration = (d) =>
  d.days.length === 1
    ? 'Day trip'
    : d.days.length - 1 + (d.days.length === 2 ? ' night  /  ' : ' nights  /  ') + d.days.length + ' days';
export function date(d, offset = 0, year = false) {
  if (!d.start) return '';
  const dt = new Date(d.start + 'T12:00:00Z');
  if (!Number.isFinite(dt.valueOf())) return '';
  dt.setUTCDate(dt.getUTCDate() + offset);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}
export const dates = (d) =>
  d.start
    ? d.days.length === 1
      ? date(d, 0, true)
      : date(d) + ' – ' + date(d, d.days.length - 1, true)
    : 'Dates flexible';
