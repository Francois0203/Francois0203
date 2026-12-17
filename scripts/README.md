# Scripts

Two sync scripts run by `.github/workflows/refresh.yml` (on every push to
`main`, monthly, or manually from the Actions tab). Both read from GitHub and
write to Firestore; the site itself never calls the GitHub API.

| Script | Reads | Writes | Drives |
| --- | --- | --- | --- |
| `syncGitHubProjects.mjs` | the repo list in `portfolio/githubConfig` | `githubProjects/*` | Projects → *Personal projects* |
| `syncStudioSites.mjs` | every repo in the `FM-Web-Studio` org | `studioSites/*` | Home → *Selected work*, Projects → *Client sites* |

`lib/gh.mjs` holds the shared GitHub helpers (auth headers, pagination, reading a
file or README out of a repo); `lib/firebase.mjs` resolves credentials and hands
back a Firestore handle.

---

## Client sites (`syncStudioSites.mjs`)

### The rule

**Nothing is hardcoded.** The script lists the org, so adding a repo to
`FM-Web-Studio` puts it on the site and removing it takes it off. What a repo
*does* have to say is **where it is deployed**, because no GitHub metadata knows
a repo's Firebase Hosting url. It says that in its own tree, and three ways are
tried in order:

1. **`.showcase.json` at the repo root** - the good path. Multiple sites, client
   name, tagline, ordering, featured flag. Copy `showcase.template.json`.
2. **The repo's GitHub `homepage` field** (Settings → Website) - one url, no
   extra metadata. Fine for a simple one-site repo.
3. **`.firebaserc` + `firebase.json`** - derives `https://<site>.web.app` from
   the hosting config, so a plain Firebase repo works with no manifest at all.
   Hosting *targets* are read too, which is how a project with two apps is
   picked up. A **custom domain is invisible** to this path - those need
   option 1 or 2.

A repo none of the three finds a url for still syncs, and shows up in
Admin → **Client Sites** flagged as having no live url. It is not rendered
publicly.

### `.showcase.json`

Every field is optional. Minimum useful version:

```json
{
  "client": "Acme Plumbing",
  "tagline": "Booking site for a local trade",
  "featured": true,
  "sites": [
    { "label": "Live site",   "url": "https://acme-plumbing.web.app" },
    { "label": "Admin panel", "url": "https://acme-admin.web.app" }
  ],
  "stack": ["React", "Firebase"]
}
```

- `sites` - up to 4. Two or more render as tabs inside the browser chrome on the
  card. A bare string is accepted as shorthand for `{ url }`.
- `featured: true` - opts the site into the home page (max 3). If **no** repo is
  flagged, the home page falls back to the first three by `order`, so it is never
  empty by accident.
- `order` - ascending, default `100`. This is the display order on both pages.
- `name`, `client`, `tagline`, `description`, `stack`, `tags` - card copy.

Edit the manifest, re-run the workflow, done. There is nothing to change in the
portfolio repo and nothing to edit in the admin panel.

### Screenshots

Each card shows a picture of the site's home page. On every sync the script opens
the first reachable url in headless Chrome (already installed on GitHub's
runners), waits until the visible images and fonts have loaded, captures the top
of the page at 1280x800 as a WebP
and stores it on the document as `preview`. If a capture fails, the previous
picture is kept. Locally it uses your Chrome install, or set `CHROME_PATH`.

### Env

| Var | Where | Notes |
| --- | --- | --- |
| `STUDIO_PAT` | secret | Token that can list the org. Preferred; falls back to `GH_PAT`. See below. |
| `GH_PAT` | secret | Used when `STUDIO_PAT` is unset. A classic token needs **`repo` + `read:org`**. |
| `SERVICE_ACCOUNT` | optional | A service-account JSON key. Not used in CI, which signs in without a key (Workload Identity Federation); leave unset locally too, to use application-default credentials. |
| `STUDIO_ORG` | set in the workflow | defaults to `FM-Web-Studio` |
| `CHROME_PATH` | optional | path to Chrome when it is not in a standard place |
| `PRUNE` | set to `'1'` in the workflow | deletes docs for repos no longer in the org. Off by default so a transient GitHub error can't wipe the collection. |

### Tokens

A **fine-grained** token is scoped to a single resource owner, and that owner
cannot be changed after creation - so one fine-grained token cannot cover both
`Francois0203` (the personal repos `syncGitHubProjects.mjs` reads) and the
`FM-Web-Studio` org. Hence two secrets: `GH_PAT` for the personal sync,
`STUDIO_PAT` for the org.

For `STUDIO_PAT`: resource owner `FM-Web-Studio`, repository access **All
repositories** (selecting individual repos means every new client repo needs a
token edit, which defeats the discovery design), permissions Contents: read and
Metadata: read. Fine-grained tokens expire - when it lapses the sync step fails
in Actions and the site keeps serving the last synced data.

A single **classic** token with `repo` + `read:org` covers both owners, in which
case `GH_PAT` alone is enough and `STUDIO_PAT` can be left unset.

### Running it locally

No service-account key needed - with no `SERVICE_ACCOUNT` set, both scripts use
application-default credentials and read the project id from `.firebaserc`:

```bash
gcloud auth application-default login   # once
cd scripts
npm install
GH_PAT=ghp_… node syncStudioSites.mjs
```

Or keep the tokens in an env file outside the repo (never in `frontend/`):

```bash
node --env-file="$HOME/.secrets/francois-portfolio/scripts.env" syncStudioSites.mjs
```

That file holds only `GH_PAT` and `STUDIO_PAT`. Firebase access comes from the `gcloud` login
above, so no service-account key is kept on this machine.

The first line of output says which credentials were used. The rest names, per
repo, how many urls were found, which strategy found them, whether a screenshot
was taken, and anything unreachable or malformed.

A local run writes to the **live** Firestore - there is no emulator wired up
here, so treat it as a deploy, not a dry run.

---

## Brand files (`brand/`)

`brand/build.mjs` draws the logo, favicon, app icons, share cards, README banners and README diagrams, in the
site's own colours (read from `tokens.css`). It is run by hand, not by a workflow:

```
cd scripts/brand
npm install
node build.mjs
```

It needs Chrome on the machine. The name, title and tools drawn into the pictures sit in `FACTS` at the top of
`build.mjs`; change them there and run it again. Pass a folder (`node build.mjs <folder>`) to also get preview PNGs
of the mark and both banners in it.

`brand/inputs.json` remembers what each icon and card was last drawn from, so a run only redraws pictures whose
inputs changed. Chrome's encoder varies the bytes slightly each time, so redrawing everything would show unchanged
pictures as changed in git. Delete the file to force a full redraw.

The share cards and banners show the home page's circuit tree as vector art (`brand/scene.mjs`). It grows the tree
with the site's own generator (`frontend/src/particles/circuitTree.js`) and colours it from the `--tree-*` tokens, so
after changing the hero, run the build again to match.

The profile README's diagrams, toolbox card and link buttons come from the same build and land in `.github/assets/`
as SVGs, each diagram in a light and a dark version. `brand/figures.mjs` holds what they say: the boxes, arrows and
labels of each diagram, and the `TOOLS` list behind the toolbox. `brand/diagram.mjs` is the drawing kit they share
(nodes, panels, arrows, chips, icons and colours). To change a diagram, edit `figures.mjs` and run the build again.
The words in the diagrams describe the code (workflows, rules, functions), so check them when that code changes. If
`TOOLS` changes, copy the new list into the toolbox image's alt text in the root `README.md` too.

GitHub shows README pictures without the site's fonts, so every letter is drawn as a shape. The diagrams draw each
letter once and reuse it, which keeps a file to about 30 to 50 KB.

`brand/stars.mjs` draws the night star field behind every page (`frontend/src/assets/backdrop/stars.svg`). It needs
no install: run `node stars.mjs`. The seed, star counts and Milky Way settings sit at the top of the file.
