# PhD Algeria — Frontend

[Live website](https://phdalgeria.space/) · [Browse exams](https://phdalgeria.space/exams) · [Explore universities](https://phdalgeria.space/universities) · [Local setup](#local-setup)

PhD Algeria helps students prepare for doctoral entrance exams in Algeria. Students can find past papers by university, academic year, or subject, preview a PDF, and download a solution when one is available.

This repository contains the React web application: the public archive and the administration dashboard. A separate API handles authentication, access control, database queries, and file storage.

## Two ways to find a paper

- **Start with a subject.** Follow the academic catalog from a field to a specialization, then choose a subject. For example: [Computer Science](https://phdalgeria.space/fields/cs) → Cybersecurity → [Network Security](https://phdalgeria.space/fields/cs/cybersecurite/securite-des-reseaux).
- **Start with a university.** Search by name or wilaya, check the number of available papers, and open the filtered exam list. Narrow the results by year or solution availability.

Students can share a link to an individual exam or report a problem with a document. Administrators manage catalog entries, attach papers and solutions, review reports, and move documents between draft, published, and archived states.

## Project Preview

<p align="center">
   <img width="49%" alt="PhD Algeria — Homepage" src="https://github.com/user-attachments/assets/3fa88bb8-6291-4290-977b-40a3d4df1845" />
   <img  width="49%" alt="PhD Algeria — Browse Exams" src="https://github.com/user-attachments/assets/f5dff0db-fa71-4e8f-b203-42acaf868d10" />
</p>

<p align="center">
   <img width="49%" alt="Browse by University" src="https://github.com/user-attachments/assets/6c0e954f-0687-45da-b7a7-7a35021f341a" />
   <img width="49%" alt="Browse by Academic Field" src="https://github.com/user-attachments/assets/433c97f2-8211-426e-9744-36046188a51c" />
</p>

<p align="center">
   <img  width="49%" alt="Exam Details" src="https://github.com/user-attachments/assets/03383923-7a50-4f16-8175-33fa627b4c16" />
   <img  width="49%" alt="PDF Preview" src="https://github.com/user-attachments/assets/4e4ced4d-6613-49f6-ad88-76a3bc7c73d2" />
</p>

### Light & Dark Mode

<p align="center">
   <img width="49%" alt="Dark Mode" src="https://github.com/user-attachments/assets/3a7722ab-e118-4c14-b7f4-50d080859c20" />
  <img width="49%" alt="PhD Algeria — Homepage" src="https://github.com/user-attachments/assets/3fa88bb8-6291-4290-977b-40a3d4df1845" />
</p>

### Mobile Experience

<p align="center">
   <img width="20%" alt="Mobile Homepage" src="https://github.com/user-attachments/assets/1156ef2b-a914-47af-a0af-73b83e0619f9" />
   <img  width="20%" alt="Mobile Search" src="https://github.com/user-attachments/assets/fa78644d-2a1f-4ac3-8379-e102c5ec1548" />
   <img width="20%" alt="Mobile Exam Details" src="https://github.com/user-attachments/assets/ba729cfa-0ee5-4fff-a2ac-7d5483e1c035" />
</p>

## Local setup

Use Node.js and npm from the frontend repository root. You also need a reachable development API for catalog data and admin features.

1. Install dependencies from the npm lockfile:

   ```sh
   npm ci
   ```

2. Create `.env.local` beside `package.json`. Set the API base URL, including the version prefix. The port below is an example; use the port exposed by your backend.

   ```dotenv
   VITE_API_BASE_URL=http://localhost:3000/api/v1
   ```

   If your development server already proxies API requests, use `/api/v1` instead. Restart Vite after changing the environment. Never put database credentials, storage keys, or admin secrets in a `VITE_` variable: these values are visible in the browser.

3. Start the frontend and open the local URL printed by Vite:

   ```sh
   npm run dev
   ```

If the interface loads but the catalog does not, check the request to `/api/v1/fields` in the browser’s Network panel. It should return JSON, not the application’s HTML shell. For a separate API origin, check that the backend allows the local frontend origin.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Generate the production bundle in `dist/` |
| `npm run preview` | Serve the built frontend locally; this does not run the backend or Cloudflare Worker |
| `npm run format` | Format source files with Oxfmt |

## How the application works

```mermaid
flowchart TD
    Router[React Router] --> Public[Public archive]
    Router --> Admin[Admin dashboard]
    Public --> Queries[TanStack Query hooks]
    Admin --> Queries
    Queries --> Client[API client]
    Client --> API["REST API · /api/v1"]
    Public --> PDF[PDF preview]
    PDF --> Worker[PDF.js web worker]
```

For example, the universities page calls `useUniversities()`. While the request is pending, `ApiQueryGate` displays a skeleton. Once the data arrives, the page searches localized names and wilayas, sorts universities by exam count, and builds a link using the university slug. Universities with no papers remain visible without a misleading link.

### Where to make changes

| Area | Start here |
| --- | --- |
| Application providers and routing | [App.tsx](src/App.tsx), [providers](src/providers/) |
| Navigation, mobile menu, and page layouts | [components/layout](src/components/layout/) |
| Buttons, inputs, and reusable UI primitives | [components/ui](src/components/ui/) |
| Loading, empty, and shared page states | [components/common](src/components/common/) |
| Public catalog and exam pages | [pages](src/pages/) |
| Admin documents, catalog, and reports | [pages/admin](src/pages/admin/) |
| API requests and response types | [api/client.ts](src/api/client.ts), [api](src/api/) |
| Server data and caching | [hooks/queries](src/hooks/queries/) |
| URL construction, localization, and search helpers | [lib](src/lib/) |
| Theme colors, typography, and global styles | [index.css](src/index.css) |
| Static assets and response headers | [public](public/), [public/_headers](public/_headers) |

## Interface and tooling

| Layer | Tools |
| --- | --- |
| Application | React, TypeScript, Vite |
| Routing and server state | React Router, TanStack Query |
| UI and icons | Tailwind CSS, Radix UI, Lucide React |
| Localization | i18next, react-i18next |
| Document preview | React-PDF, PDF.js |
| Typography | Cairo, Inter |

The interface supports right-to-left and left-to-right layouts, light and dark themes, and keyboard search with **Ctrl+K** or **⌘K**. When adding UI, use translation keys for labels, logical spacing utilities for direction changes, and theme tokens rather than fixed colors.

## Search visibility

A link can be useful to share without needing its own entry in search results. For example, `/exams?university=skikda` opens a filtered list, while an individual published exam has a dedicated detail page.

| Route | Intended indexing behavior |
| --- | --- |
| `/`, `/about`, `/universities`, `/exams` | Public landing pages |
| `/fields/…`, `/exams/:uuid` | Eligible for indexing when the record exists |
| Filtered exam lists and selected sort orders | `noindex, follow` |
| Admin routes and not-found views | `noindex, follow` |

[Canonical URL helpers](src/lib/canonical-url.ts) remove tracking parameters. [Indexing policy](src/lib/indexing-policy.ts) controls route-level exclusions. Missing records can also trigger [NotFoundContent](src/pages/NotFoundPage.tsx). Check the rendered document as well as the HTTP response when debugging indexing.

Production discovery: [Sitemap](https://phdalgeria.space/sitemap.xml) · [Robots policy](https://phdalgeria.space/robots.txt)

## Worker configuration

Before deploying, set these **Worker secrets** in each Cloudflare environment.
For local Worker development use an ignored `.dev.vars` file. Never expose these settings via Vite.

- `API_ORIGIN`: backend HTTPS origin only (e.g. `https://backend.example.com`), lowercase and without `/api/v1`. Do not use the frontend domain.
- `PROXY_SHARED_SECRET`: keep the existing shared value configured on the backend and Worker.

Without a valid origin, API and sitemap requests return 503 and public pages fall back to static HTML.
Run `node --test worker/*.test.mjs scripts/*.test.mjs` before deploying and verify `/api/v1/health` and `/sitemap.xml` afterwards.

## Before deploying

- Build and preview the frontend. Open a subject or exam URL directly and refresh it.
- Test search, filters, PDF preview, downloads, and a missing record on mobile and desktop.
- Check Arabic layout, keyboard focus, and both themes.
- Verify that the server enforces admin permissions. Hiding controls in React is not authorization.
- If the inline initialization script changes, verify its CSP hash in `public/_headers` against the built HTML.
- After deployment, confirm that API requests return JSON and the sitemap returns XML rather than the SPA fallback.
