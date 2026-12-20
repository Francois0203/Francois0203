const GITHUB_HEADERS = {
  Authorization:          `Bearer ${process.env.GH_PAT}`,
  Accept:                 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent':           'portfolio-sync-script',
};

const WARN_DAYS = 14;
let expiryChecked = false;

// Tokens expire and the sync then fails, so the run log warns two weeks ahead (GitHub sends the date with every answer).
function checkExpiry(res) {
  if (expiryChecked) return;
  expiryChecked = true;
  const raw = res.headers.get('github-authentication-token-expiration');
  const days = Math.floor((Date.parse(raw ?? '') - Date.now()) / 86_400_000);
  if (Number.isNaN(days)) return;
  console.log(`GitHub token expires in ${days} day(s), on ${raw}.`);
  if (days <= WARN_DAYS) {
    console.log(`::warning title=GitHub token expires in ${days} day(s)::Make a new token and update the secret this step uses (GH_PAT or STUDIO_PAT). See scripts/README.md.`);
  }
}

async function ghFetch(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: GITHUB_HEADERS });
  checkExpiry(res);
  if (res.status === 401) {
    throw new Error(`GitHub 401 for ${path}: the token has expired or was revoked. Make a new one and update the secret (see scripts/README.md).`);
  }
  return res;
}

export async function ghGet(path) {
  const res = await ghFetch(path);
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
}

export async function ghGetOptional(path) {
  const res = await ghFetch(path);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
}

export async function ghPaginate(path, { perPage = 100, max = 1000 } = {}) {
  const out = [];
  const joiner = path.includes('?') ? '&' : '?';

  for (let page = 1; out.length < max; page++) {
    const batch = await ghGet(`${path}${joiner}per_page=${perPage}&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    out.push(...batch);
    if (batch.length < perPage) break;
  }

  return out;
}

export async function ghReadFile(owner, repo, path) {
  const data = await ghGetOptional(`/repos/${owner}/${repo}/contents/${path}`);
  if (!data || Array.isArray(data) || typeof data.content !== 'string') return null;
  return Buffer.from(data.content, 'base64').toString('utf-8');
}

export async function ghReadJson(owner, repo, path) {
  const text = await ghReadFile(owner, repo, path);
  if (text == null) return null;
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${path} is not valid JSON: ${err.message}`);
  }
}

export async function ghReadme(owner, repo) {
  const data = await ghGetOptional(`/repos/${owner}/${repo}/readme`);
  if (!data?.content) return '';
  return Buffer.from(data.content, 'base64').toString('utf-8');
}
