<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.svg">
    <img alt="François Meiring, Platform Engineer" src="./.github/assets/banner-light.svg">
  </picture>
</p>

<p align="center">
  <b>I build and run the cloud infrastructure that software ships on.</b>
  <br>
  Platform Engineer at Shareforce &nbsp;&middot;&nbsp; AWS, Terraform, ECS, CI/CD &nbsp;&middot;&nbsp; Centurion, South Africa
</p>

<p align="center">
  <a href="https://francois-portfolio.web.app"><img alt="Portfolio" src="./.github/assets/link-portfolio.svg" height="40"></a>
  &nbsp;
  <a href="https://www.linkedin.com/in/francois-meiring"><img alt="LinkedIn" src="./.github/assets/link-linkedin.svg" height="40"></a>
  &nbsp;
  <a href="mailto:francoismeiring0203@gmail.com"><img alt="Email" src="./.github/assets/link-email.svg" height="40"></a>
</p>

## What I work on

### Shareforce, Platform Engineer

_May 2026 to present_

I am moving an equity management platform (Django, PostgreSQL, Redis) off Heroku and DigitalOcean and onto AWS. I kept picking up the CI/CD, the dependency upgrades and the deployments, and that became the job.

- **Account layout.** The multi-account AWS structure the platform lands in.
- **Infrastructure as code.** Terraform for the AWS infrastructure. It is the work I am proudest of.
- **Delivery.** Pipelines that plan every change, wait for a person to approve it, then apply exactly that plan.
- **Runtime.** Services run as containers on ECS, with managed Postgres and Redis.
- **Guardrails.** Security rules, threat detection and backups that every account gets on day one.
- **Access.** An in-house tool that hands out temporary, approved access and takes it back by itself.
- **Cost.** A budget for every account, and idle resources cleaned up.

### Aquatico Scientific, Full Stack Software Developer

_Jan 2025 to Apr 2026_

Two of us replaced all of the company's operational software in sixteen months. I designed the architecture: one repository of microservices, on Docker and Kubernetes in production.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/aquatico-dark.svg">
    <img alt="Diagram of the Aquatico platform. A React component library, published to npm, feeds three products: employee, laboratory and project management, each with its own frontend and backend. The products make authenticated calls to four shared services (auth, email, label printing, quoting) and to one shared API, which is the only thing that talks to PostgreSQL." src="./.github/assets/aquatico-light.svg" width="840">
  </picture>
</p>

Only the shared API talks to the database, and every call between services is authenticated. Around it: Node.js services, Redis for caching, MinIO for object storage, and CI/CD on GitHub.

### MSc Computer Science, North-West University

_2026 to present_

Part-time research on distributed astronomical data processing. The engineering side is a telescope correlator.

## This repo

This repository is my profile and the source of [francois-portfolio.web.app](https://francois-portfolio.web.app). The site is small. I run it like a production system anyway, and the interesting part is what sits behind the pages.

### Architecture

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/architecture-dark.svg">
    <img alt="Diagram of this site. A visitor and the admin (Google sign-in, email allowlist) reach a static React build on Firebase Hosting, served with a CSP, Trusted Types and HSTS. The site sends the contact form to the sendMessage function (App Check, rate limits), which is the only writer of messages to Firestore. Firestore denies by default, allows public reads and admin writes, and a new message triggers onContactMessage, which emails my inbox. Storage takes images only, uploaded by the admin. Each function runs as its own service account. From GitHub Actions, deploy-frontend.yml ships the static build, the rules and the functions, and refresh.yml reads the GitHub API and writes the project list to Firestore." src="./.github/assets/architecture-light.svg" width="840">
  </picture>
</p>

The browser never calls the GitHub API. A workflow copies my repositories into Firestore, and the site reads them from there.

### Delivery

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/delivery-dark.svg">
    <img alt="Diagram of the delivery pipeline. A push to main starts two workflows. deploy-frontend.yml checks that the App Check key is set, runs the Vite build (which fails if an inline script no longer matches its CSP hash), runs 17 rules tests on the local emulators, deploys Cloud Functions only if functions/ changed, then deploys Hosting, the Firestore rules and the Storage rules. A failed check stops the run and deploys nothing. refresh.yml syncs repositories into Firestore, and also runs once a week and on demand." src="./.github/assets/delivery-light.svg" width="840">
  </picture>
</p>

Two workflows live in [`.github/workflows`](./.github/workflows). `deploy-frontend.yml` ships every push to `main` with a deploy service account. `refresh.yml` syncs the project list on every push, once a week, and on demand. `ci.yml` lints, builds and runs the rules tests on every pull request, with no secrets.

### Security

| Layer | What is in place | Where |
|:--|:--|:--|
| **Headers** | HSTS with preload, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, and a `Permissions-Policy` that switches off the camera, microphone, location and the rest. | [`firebase.json`](./firebase.json) |
| **Content Security Policy** | `default-src 'none'`. Scripts come from the site itself, plus one inline script allowed by its hash, plus reCAPTCHA. Public pages get a second, tighter policy, because only the admin page needs Google sign-in. | [`firebase.json`](./firebase.json), [`vite.config.js`](./frontend/vite.config.js) |
| **Trusted Types** | `require-trusted-types-for 'script'`. One policy allows script addresses from this site and Google's sign-in and reCAPTCHA. Inline script text is refused everywhere. | [`trustedTypes.js`](./frontend/src/trustedTypes.js) |
| **Database rules** | Deny by default. Visitors can read only the records the pages show, and a list must ask for 200 documents or fewer. Writes need a verified Google account on the allowlist, and each write is checked for shape and size. Private facts sit in their own collection that visitors cannot read. | [`firestore.rules`](./firestore.rules) |
| **Storage rules** | Images only, with a size limit. Only the admin can upload, list or delete. A file opens only for someone who has its exact link. | [`storage.rules`](./storage.rules) |
| **Rules tests** | 17 tests run both rule files against the local emulators: visitors, other signed-in accounts, look-alike addresses, and the admin. The deploy stops if any fail. | [`tests/rules`](./tests/rules), [`deploy-frontend.yml`](./.github/workflows/deploy-frontend.yml) |
| **Contact form** | A Cloud Function is the only way to write a message. It requires an App Check token, has a CORS allowlist anchored to this site's address, and drops bots with a hidden field and a minimum fill time. Limits apply per sender, per email address and per day for everyone, counted in one transaction. The limit records hold only hashes of the IP and email. | [`functions/index.js`](./functions/index.js) |
| **Function accounts** | Each Cloud Function runs as its own service account, set up for that one job: the contact form account for the database, the mail account for the mail password, the billing account for the billing switch. | [`functions/index.js`](./functions/index.js), [`functions/billingCap.js`](./functions/billingCap.js) |
| **Spending cap** | App Check is enforced on Firestore and Storage, the browser key works only from this site, every function has an instance cap, and a budget feeds a function that switches billing off once real spend passes it. | [`functions/billingCap.js`](./functions/billingCap.js) |
| **Secrets** | None in the repository or the bundle. The mail password is a Cloud Functions secret, and the deploy key and tokens are GitHub Actions secrets. The browser gets only Firebase's public web config. | [`deploy-frontend.yml`](./.github/workflows/deploy-frontend.yml) |

The admin check in the browser only decides what to show. The rules do the enforcing.

<details>
<summary><b>Run it locally</b></summary>
<br>

The site needs a Firebase project's web config in `frontend/.env.local` (the `FIREBASE_*` and `ADMIN_EMAILS` names listed in the deploy workflow).

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run build      # writes frontend/dist and checks the CSP hash
npm run preview    # serves the build on http://localhost:3000
```

The rules tests need the Firebase CLI and Java. They start the Firestore and Storage emulators themselves and touch nothing live.

```bash
npm install -g firebase-tools
cd tests/rules
npm install
npm test
```

</details>

## Toolbox

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/toolbox-dark.svg">
    <img alt="Toolbox. Cloud: AWS, ECS, Lambda, Google Cloud, Firebase, Heroku. Infrastructure: Terraform, Docker, Kubernetes, Linux, Nginx. Data: PostgreSQL, Redis, MinIO. Delivery: GitHub Actions, CI/CD, Git. Code: Python, Django, Node.js, JavaScript, React." src="./.github/assets/toolbox-light.svg" width="840">
  </picture>
</p>

## Certifications and study

The AWS path, in order. Each one gets its verified Credly badge when the exam is passed.

| Exam | Credential | Status |
|:--|:--|:--|
| `CLF-C02` | AWS Certified Cloud Practitioner | Earned |
| `SAA-C03` | AWS Certified Solutions Architect, Associate | Planned |
| `SOA-C03` | AWS Certified CloudOps Engineer, Associate | Planned |
| `DVA-C02` | AWS Certified Developer, Associate | Planned |
| `DOP-C02` | AWS Certified DevOps Engineer, Professional | Planned |

| Years | Degree | Where |
|:--|:--|:--|
| `2026 to present` | MSc Computer Science | North-West University |
| `2024` | BSc Hons Computer Science | North-West University |
| `2021 to 2023` | BSc Computer Science and Statistics | North-West University |

## Get in touch

I am open to platform, cloud and DevOps engineering roles. Write to [francoismeiring0203@gmail.com](mailto:francoismeiring0203@gmail.com) or find me on [LinkedIn](https://www.linkedin.com/in/francois-meiring).

Away from the keyboard I am at the gym, on a squash court, on a hiking trail or working through a guitar piece. I also build websites for small businesses.

<sub>Also on <a href="https://orcid.org/0009-0004-7605-0618">ORCID</a>, <a href="https://www.hackerrank.com/profile/francoismeiring">HackerRank</a> and <a href="https://www.codewars.com/users/CriminalShrimp">Codewars</a>. The banner, diagrams and buttons on this page are drawn by <a href="./scripts/brand/build.mjs"><code>scripts/brand/build.mjs</code></a>.</sub>
