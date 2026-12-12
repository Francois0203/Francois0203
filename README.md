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
  <a href="https://francois-portfolio.web.app"><img alt="Portfolio" src="https://img.shields.io/badge/Portfolio-355f24?style=for-the-badge&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI%2BPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iOSIvPjxwYXRoIGQ9Ik0zIDEyaDE4TTEyIDNjMi42IDIuNSAzLjkgNS41IDMuOSA5cy0xLjMgNi41LTMuOSA5Yy0yLjYtMi41LTMuOS01LjUtMy45LTlTOS40IDUuNSAxMiAzWiIvPjwvc3ZnPg%3D%3D"></a>
  <a href="https://www.linkedin.com/in/francois-meiring"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-225973?style=for-the-badge&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmZiI%2BPHBhdGggZD0iTTIwLjQ0NyAyMC40NTJoLTMuNTU0di01LjU2OWMwLTEuMzI4LS4wMjctMy4wMzctMS44NTItMy4wMzctMS44NTMgMC0yLjEzNiAxLjQ0NS0yLjEzNiAyLjkzOXY1LjY2N0g5LjM1MVY5aDMuNDE0djEuNTYxaC4wNDZjLjQ3Ny0uOSAxLjYzNy0xLjg1IDMuMzctMS44NSAzLjYwMSAwIDQuMjY3IDIuMzcgNC4yNjcgNS40NTV2Ni4yODZ6TTUuMzM3IDcuNDMzYy0xLjE0NCAwLTIuMDYzLS45MjYtMi4wNjMtMi4wNjUgMC0xLjEzOC45Mi0yLjA2MyAyLjA2My0yLjA2MyAxLjE0IDAgMi4wNjQuOTI1IDIuMDY0IDIuMDYzIDAgMS4xMzktLjkyNSAyLjA2NS0yLjA2NCAyLjA2NXptMS43ODIgMTMuMDE5SDMuNTU1VjloMy41NjR2MTEuNDUyek0yMi4yMjUgMEgxLjc3MUMuNzkyIDAgMCAuNzc0IDAgMS43Mjl2MjAuNTQyQzAgMjMuMjI3Ljc5MiAyNCAxLjc3MSAyNGgyMC40NTFDMjMuMiAyNCAyNCAyMy4yMjcgMjQgMjIuMjcxVjEuNzI5QzI0IC43NzQgMjMuMiAwIDIyLjIyMiAwaC4wMDN6Ii8%2BPC9zdmc%2B"></a>
  <a href="mailto:francoismeiring0203@gmail.com"><img alt="Email" src="https://img.shields.io/badge/Email-2e3f37?style=for-the-badge&amp;logo=gmail&amp;logoColor=white"></a>
</p>

## What I work on

### Shareforce, Platform Engineer <sub>May 2026 to present</sub>

I am moving an equity management platform (Django, PostgreSQL, Redis) off Heroku and DigitalOcean and onto AWS. I kept picking up the CI/CD, the dependency upgrades and the deployments, and that became the job.

- **Account layout.** The multi-account AWS structure the platform lands in.
- **Infrastructure as code.** Terraform for the AWS infrastructure. It is the work I am proudest of.
- **Delivery.** Pipelines that plan every change, wait for a person to approve it, then apply exactly that plan.
- **Runtime.** Services run as containers on ECS, with managed Postgres and Redis.
- **Guardrails.** Security rules, threat detection and backups that every account gets on day one.
- **Access.** An in-house tool that hands out temporary, approved access and takes it back by itself.
- **Cost.** A budget for every account, and idle resources cleaned up.

### Aquatico Scientific, Full Stack Software Developer <sub>Jan 2025 to Apr 2026</sub>

Two of us replaced all of the company's operational software in sixteen months. I designed the architecture: one repository of microservices, on Docker and Kubernetes in production.

```mermaid
flowchart LR
  subgraph products["Three products, each with its own frontend and backend"]
    direction TB
    ems["Employee management"]
    lab["Laboratory management"]
    proj["Project management"]
  end

  subgraph shared["Shared services"]
    direction TB
    auth["Auth"]
    email["Email"]
    labels["Label printing"]
    quotes["Quoting"]
  end

  ui["React component library<br/>published to npm"] -.-> products
  products -->|authenticated calls| shared
  products -->|authenticated calls| api["Shared API"]
  api --> pg[("PostgreSQL")]
```

Only the shared API talks to the database, and every call between services is authenticated. Around it: Node.js services, Redis for caching, MinIO for object storage, and CI/CD on GitHub.

### MSc Computer Science, North-West University <sub>2026 to present</sub>

Part-time research on distributed astronomical data processing. The engineering side is a telescope correlator.

## This repo

This repository is my profile and the source of [francois-portfolio.web.app](https://francois-portfolio.web.app). The site is small. I run it like a production system anyway, and the interesting part is what sits behind the pages.

### Architecture

```mermaid
flowchart LR
  visitor(["Visitor"])
  owner(["Admin"])

  subgraph actions["GitHub Actions"]
    deploy["deploy-frontend.yml"]
    refresh["refresh.yml<br/>reads the GitHub API"]
  end

  subgraph edge["Firebase Hosting on a CDN"]
    site["Static React build<br/>CSP, Trusted Types, HSTS"]
  end

  subgraph backend["Firebase backend"]
    send["sendMessage function<br/>App Check, rate limits"]
    db[("Firestore<br/>rules: deny by default")]
    files[("Storage<br/>rules: images only")]
    notify["onContactMessage<br/>emails my inbox"]
  end

  visitor --> site
  owner -->|Google sign-in, email allowlist| site
  site -->|contact form| send
  send -->|only writer of messages| db
  site -->|public reads, admin writes| db
  site -->|images, admin uploads| files
  db --> notify

  deploy -.->|static build| site
  deploy -.->|rules and functions| backend
  refresh -.->|project list| db
```

The browser never calls the GitHub API. A workflow copies my repositories into Firestore, and the site reads them from there.

### Delivery

```mermaid
flowchart LR
  push(["Push to main"]) --> key{"App Check key set?"}
  key -->|no| stop(["Stop the run"])
  key -->|yes| build["Vite build<br/>fails if an inline script<br/>no longer matches its CSP hash"]
  build --> rules{"17 rules tests pass?"}
  rules -->|no| stop
  rules -->|yes| changed{"functions/ changed?"}
  changed -->|yes| fns["Deploy Cloud Functions"]
  changed -->|no| host
  fns --> host["Deploy Hosting,<br/>Firestore rules, Storage rules"]
  push --> sync["Sync repositories<br/>into Firestore"]
```

Two workflows live in [`.github/workflows`](./.github/workflows). `deploy-frontend.yml` ships every push to `main` with a deploy service account. `refresh.yml` syncs the project list on every push, once a month, and on demand.

### Security

| Layer | What is in place | Where |
|:--|:--|:--|
| **Headers** | HSTS with preload, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, and a `Permissions-Policy` that switches off the camera, microphone, location and the rest. | [`firebase.json`](./firebase.json) |
| **Content Security Policy** | `default-src 'none'`. Scripts come from the site itself, plus one inline script allowed by its hash, plus reCAPTCHA. Public pages get a second, tighter policy, because only the admin page needs Google sign-in. | [`firebase.json`](./firebase.json), [`vite.config.js`](./frontend/vite.config.js) |
| **Trusted Types** | `require-trusted-types-for 'script'`. One policy allows script addresses from this site and Google's sign-in and reCAPTCHA. Inline script text is refused everywhere. | [`trustedTypes.js`](./frontend/src/trustedTypes.js) |
| **Database rules** | Deny by default. Visitors can read only the records the pages show, and a list must ask for 200 documents or fewer. Writes need a verified Google account on the allowlist, and each write is checked for shape and size. Private facts sit in their own collection that visitors cannot read. | [`firestore.rules`](./firestore.rules) |
| **Storage rules** | Images only, with a size limit. Only the admin can upload, list or delete. | [`storage.rules`](./storage.rules) |
| **Rules tests** | 17 tests run both rule files against the local emulators: visitors, other signed-in accounts, look-alike addresses, and the admin. The deploy stops if any fail. | [`tests/rules`](./tests/rules), [`deploy-frontend.yml`](./.github/workflows/deploy-frontend.yml) |
| **Contact form** | A Cloud Function is the only way to write a message. It requires an App Check token, has a CORS allowlist anchored to this site's address, and drops bots with a hidden field and a minimum fill time. Limits apply per sender, per email address and per day for everyone, counted in one transaction. The limit records hold only hashes of the IP and email. | [`functions/index.js`](./functions/index.js) |
| **Spending cap** | App Check is enforced on Firestore and Storage, the browser key works only from this site, every function has an instance cap, and a budget feeds a function that switches billing off once real spend passes it. | [`functions/billingCap.js`](./functions/billingCap.js) |
| **Secrets** | None in the repository or the bundle. The mail password is a Cloud Functions secret, and the deploy key and tokens are GitHub Actions secrets. The browser gets only Firebase's public web config. | [`deploy-frontend.yml`](./.github/workflows/deploy-frontend.yml) |

The admin check in the browser only decides what to show. The rules do the enforcing.

### Run it locally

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

## Toolbox

**Cloud and platform**

<p>
  <img alt="AWS" src="https://img.shields.io/badge/AWS-355f24?style=flat-square">
  <img alt="Terraform" src="https://img.shields.io/badge/Terraform-355f24?style=flat-square">
  <img alt="ECS" src="https://img.shields.io/badge/ECS-355f24?style=flat-square">
  <img alt="Lambda" src="https://img.shields.io/badge/Lambda-355f24?style=flat-square">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-355f24?style=flat-square">
  <img alt="Kubernetes" src="https://img.shields.io/badge/Kubernetes-355f24?style=flat-square">
  <img alt="Linux" src="https://img.shields.io/badge/Linux-355f24?style=flat-square">
  <img alt="Nginx" src="https://img.shields.io/badge/Nginx-355f24?style=flat-square">
  <img alt="Heroku" src="https://img.shields.io/badge/Heroku-355f24?style=flat-square">
  <img alt="Google Cloud" src="https://img.shields.io/badge/Google%20Cloud-355f24?style=flat-square">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-355f24?style=flat-square">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-355f24?style=flat-square">
  <img alt="Redis" src="https://img.shields.io/badge/Redis-355f24?style=flat-square">
  <img alt="MinIO" src="https://img.shields.io/badge/MinIO-355f24?style=flat-square">
</p>

**Delivery and code**

<p>
  <img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub%20Actions-225973?style=flat-square">
  <img alt="CI/CD" src="https://img.shields.io/badge/CI%2FCD-225973?style=flat-square">
  <img alt="Git" src="https://img.shields.io/badge/Git-225973?style=flat-square">
  <img alt="Python" src="https://img.shields.io/badge/Python-225973?style=flat-square">
  <img alt="Django" src="https://img.shields.io/badge/Django-225973?style=flat-square">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-225973?style=flat-square">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-225973?style=flat-square">
  <img alt="React" src="https://img.shields.io/badge/React-225973?style=flat-square">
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

<sub>Also on <a href="https://orcid.org/0009-0004-7605-0618">ORCID</a>, <a href="https://www.hackerrank.com/profile/francoismeiring">HackerRank</a> and <a href="https://www.codewars.com/users/CriminalShrimp">Codewars</a>. The banner is drawn by <a href="./scripts/brand/build.mjs"><code>scripts/brand/build.mjs</code></a>.</sub>
