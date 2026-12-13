const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const clean = (v) => String(v ?? '').trim();

export const isCurrent = (r) => Boolean(clean(r?.start)) && !clean(r?.end);

export const periodOf = (r, present = 'Present') => {
  const start = clean(r?.start);
  const end = clean(r?.end);
  if (!start && !end) return null;
  if (!start) return end;
  if (!end) return `${start} - ${present}`;
  return start === end ? start : `${start} - ${end}`;
};

// A month number that sorts, read from `start` (or `end`). Null when there is no year.
export const startKey = (r) => {
  const text = clean(r?.start) || clean(r?.end);
  const year = /\b(19|20)\d{2}\b/.exec(text);
  if (!year) return null;
  const head = text.slice(0, year.index).toLowerCase();
  const month = MONTHS.findIndex(m => head.includes(m));
  return Number(year[0]) * 12 + (month >= 0 ? month : 0);
};

// Current roles on top, then by end date, then by start date.
export const newestFirst = (list = []) => [...list].sort((a, b) => {
  const end = (r) => (isCurrent(r) ? Infinity : startKey({ start: r.end }) ?? startKey(r) ?? -Infinity);
  return end(b) - end(a) || (startKey(b) ?? 0) - (startKey(a) ?? 0);
});

// Town and country only: any part with a number in it (a street address) is left out.
export const area = (location = '') => clean(location).split(',').map(x => x.trim()).filter(x => x && !/\d/.test(x)).slice(-2).join(', ');

// List entries may be stored as plain strings or as {name} objects.
export const labelOf = (x) => (typeof x === 'string' ? x : x?.name ?? x?.title ?? '');

export const namesOf = (list) => (Array.isArray(list) ? list : list?.items ?? []).map(labelOf).filter(Boolean);

// Skills as named groups, whichever of the three stored shapes they come in.
export const skillGroups = (skills) => {
  if (!skills) return [];
  const group = (name, items, extra = {}) => ({ ...extra, name, items: namesOf(items) });
  if (Array.isArray(skills.categories)) return skills.categories.map(c => group(c.name ?? '', c.items, { showOnCv: c.showOnCv }));
  if (Array.isArray(skills.items)) return [group('', skills.items)];
  return Object.entries(skills).filter(([, v]) => Array.isArray(v)).map(([name, items]) => group(name, items));
};

const STATUSES = ['earned', 'booked', 'studying', 'planned'];

export const toCredential = (c = {}) => {
  const given = clean(c.status).toLowerCase();
  const status = STATUSES.includes(given) ? given : (c.badgeUrl || c.start) ? 'earned' : 'planned';
  return {
    id: c.id,
    name: c.credential || '',
    code: c.code || '',
    issuer: c.issuer || '',
    status,
    verifyUrl: status === 'earned' ? (c.verifyUrl || '') : '',
    // The issue date once earned, the exam date while booked.
    date: c.start || '',
    note: c.description || '',
    order: c.order ?? 9999,
    showOnCv: c.showOnCv,
    scene: c.scene || '',
  };
};

// Earned first, then in the order set in the admin.
export const credentialsOf = (list = []) => list.map(toCredential).filter(c => c.name)
  .sort((a, b) => (a.status === 'earned' ? 0 : 1) - (b.status === 'earned' ? 0 : 1) || a.order - b.order);

// The anchor of one entry on the Experience page, so other pages can link straight to it.
export const entryId = (id) => `entry-${id}`;

// The first year written in a date, or ''.
export const yearOf = (text) => (/\b(19|20)\d{2}\b/.exec(clean(text)) ?? [''])[0];

// How many months a record covers, counting both the first and the last month. A date with only a year counts to December.
export const monthsOf = (r, now = new Date()) => {
  const start = startKey({ start: r?.start });
  if (start === null) return 0;
  const endText = clean(r?.end);
  let end = now.getFullYear() * 12 + now.getMonth();
  if (endText) {
    const key = startKey({ start: endText });
    if (key === null) return 0;
    end = MONTHS.some(m => endText.toLowerCase().includes(m)) ? key : key + 11;
  }
  return Math.max(1, end - start + 1);
};

// The support link as the pages show it, or null when it is off, has no safe address or has no words to show.
export const supportOf = (donation) => {
  const link = clean(donation?.link);
  const title = clean(donation?.title);
  const button = clean(donation?.buttonText) || title;
  if (donation?.enabled !== true || !/^https:\/\//i.test(link) || !button) return null;
  return { link, title: title || button, button, text: clean(donation?.message) };
};
