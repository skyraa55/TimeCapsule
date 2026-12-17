# TimeCapsule

> *Don't just save information. Remember it at the right time.*
**Repository:** <https://github.com/skyraa55/TimeCapsule> &nbsp;|&nbsp; **Author:** Gowthami Ekambaram
---

## 1. Project name and description

**TimeCapsule** is a full-stack personal knowledge manager built with the MERN stack.

**The problem it solves.** People save useful articles, notes, links and ideas, then never look at them again. Their knowledge ends up scattered and forgotten. Ordinary note apps store things well but never bring them back.

**What TimeCapsule does differently.** It is a private, searchable library with a *rediscovery* feature at its centre: every day it brings back a few older items you have not looked at in a while, and it opens each one with how long ago you saved it (for example, *"You saved this 6 weeks ago"*).

**Core user workflow**

1. Sign up and log in.
2. Capture something in seconds (a title is enough) or write a full item with rich text, tags, a category and attachments.
3. Find it again with search, filters and sorting.
4. Open your dashboard each day to see what to revisit.
5. Archive what you no longer need, or move it to a recycle bin you can restore from.



---

## 2. Features and functionality

**Accounts and security**
- Register, log in and log out with JWT authentication and bcrypt-hashed passwords.
- Profile and preferences (name, timezone, daily rediscovery on/off).
- Change password; forgot/reset password flow (see limitations about email delivery).
- Logging out or changing a password revokes older tokens.
- Every user can only ever see their own data.

**Capture**
- Quick Capture dialog, openable from anywhere, that needs only a title, some text or a link.
- Full create/edit form with a rich-text editor (bold, italic, headings, lists, quotes, code, links).
- Item types: note, link, idea, article, document. Priority, category, tags and a "why I saved this" context field.
- File attachments (PDF, PNG, JPG, GIF, WebP, plain text; up to 5 MB each, 5 per item).

**Find and organise**
- Library with text search (title, description and notes), filters (type, category, priority, tag), sorting and pagination.
- Search text, filters and page number are kept in the URL, so a filtered view can be bookmarked and shared.
- Top-bar search from any page, with `/` as a keyboard shortcut.
- Categories (with colours) and tags: add, rename, merge, delete, with item counts.

**Lifecycle**
- Item details page and edit page.
- Archive and restore.
- Recycle bin: soft delete, restore, and permanent delete (always asks for confirmation).

**Daily Rediscovery**
- Up to three items each day, preferring older and never-reviewed items.
- The same items stay all day (reloading does not reshuffle them) and rotate the next day, based on the user's own timezone.
- "Hide for a week" per item.

**Dashboard**
- Statistics, Daily Rediscovery, recently captured items and a weekly saved/reviewed chart.
- Loading skeletons, empty states, error states with retry, and toast notifications.
- Responsive layout with a collapsible sidebar and a mobile drawer.

### Planned work (not implemented yet)

The database models already exist, but there are no endpoints or screens for these yet:

| Feature | Status |
|---|---|
| Scheduled reminders, recurring reminders, in-app notifications (node-cron) | Not implemented |
| Review queue (Easy / Difficult / Forgotten with intervals) | Not implemented |
| Memory Rewind timeline | Not implemented |
| Knowledge connections and graph (React Flow) | Not implemented |
| Capsules locked until a future date | Not implemented |
| Advanced analytics (category distribution, completion rate over time) | Not implemented |

---

## 3. Technologies used

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS 3, React Router, Axios, Framer Motion, Lucide React, Recharts, TipTap (rich text), DOMPurify |
| Backend | Node.js, Express 4, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `multer`, `sanitize-html`, `morgan` |
| Database | MongoDB with Mongoose 8 (MongoDB Atlas or local) |
| File storage | Cloudinary (optional; uploads are disabled cleanly if not configured) |
| Testing | Jest and Supertest (API), Vitest and React Testing Library (UI) |
| Tooling | Code0 VS Code extension and Claude (see section 8), Git and GitHub |

JavaScript is used throughout; there is no TypeScript.

---

## 4. Application architecture

```
Browser (React SPA)
   │  Axios, adds "Authorization: Bearer <JWT>"
   ▼
Express app  ─ helmet · CORS allow-list · JSON body limit · rate limiting
   │
   ├─ routes/        URL → handler mapping
   ├─ middleware/    auth (verify JWT, load user), validate, error handler
   ├─ validators/    express-validator rules per endpoint
   ├─ controllers/   thin HTTP layer: read request, call service, send response
   ├─ services/      business logic (items, rediscovery, analytics, uploads)
   └─ models/        Mongoose schemas, indexes, ownership fields
   │
   ▼
MongoDB (every personal document stores its `owner`)        Cloudinary (attachments)
```

**Folder structure**

```
timecapsule/
├── server/
│   ├── src/
│   │   ├── config/        environment validation, database connection
│   │   ├── models/        User, KnowledgeItem, Category, Tag, Reminder, Review,
│   │   │                  Capsule, Notification, ActivityLog
│   │   ├── controllers/   auth, item, category/tag, analytics, admin
│   │   ├── services/      item, rediscovery, analytics, activity, upload
│   │   ├── validators/    request validation rules
│   │   ├── middleware/    auth, validate, errorHandler, rateLimiters, upload
│   │   ├── routes/        route tables
│   │   ├── utils/         ApiError, asyncHandler, response helpers, time, fileType, seed
│   │   ├── app.js         Express app (exported for tests)
│   │   └── server.js      starts the server
│   └── tests/             Jest + Supertest suites
└── client/
    ├── src/
    │   ├── components/    ui/ (Button, Field, Modal…), dashboard/, Sidebar, QuickCaptureModal…
    │   ├── pages/         Landing, Login, Register, Dashboard, Library, ItemDetails, ItemForm,
    │   │                  Organize, Settings…
    │   ├── layouts/       AuthLayout, AppLayout
    │   ├── context/       AuthContext, ToastContext
    │   ├── services/      api.js (Axios instance), endpoints.js
    │   ├── hooks/         useFetch
    │   ├── utils/         date, validation, formatting helpers
    │   └── constants/     navigation, item types
    └── tests/             Vitest + React Testing Library suites
```

**Key design decisions**

- **Ownership is enforced on the server.** The user id always comes from the verified JWT, never from the request body. Every query is filtered by owner. A missing item and someone else's item both return `404`, so ids cannot be probed.
- **Consistent API shape.** Success: `{ success: true, data, meta? }`. Failure: `{ success: false, message, errors? }`, produced by one central error handler.
- **Validation twice.** The client gives instant feedback; the server is the source of truth.
- **Dates are stored in UTC.** They are shown in the user's own timezone, which also decides what "today" means for rediscovery and the weekly chart.
- **Rich text is sanitised twice:** on the server when saved, and again in the browser when displayed (links are forced to open safely).
- **File type is read from the file's bytes,** not from its name or browser-supplied type. SVG, HTML and XML are refused because they can carry scripts.
- **Lists stay light.** List responses omit the large `content` field; the detail endpoint returns it.
- **Code-splitting.** Heavy libraries (charts, editor) load only on the pages that need them.

---

## 5. Setup and installation

**Prerequisites**
- Node.js 20.19 or newer (22 LTS recommended) and npm
- A MongoDB database: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or a local MongoDB
- *(Optional)* a free [Cloudinary](https://cloudinary.com) account for file uploads

**1. Clone the repository**

```bash
git clone https://github.com/skyraa55/TimeCapsule
cd timecapsule
```

**2. Configure and install the backend**

```bash
cd server
cp .env.example .env
npm install
```

Edit `server/.env`:

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | Connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/timecapsule` |
| `JWT_SECRET` | Yes | Long random string (16+ characters). Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | No | Token lifetime, default `7d` |
| `PORT` | No | API port, default `5000` |
| `CLIENT_URL` | No | Allowed browser origin(s), default `http://localhost:5173` |
| `SEARCH_MODE` | No | `regex` (default, works everywhere) or `text` (MongoDB `$text` index) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Enable file uploads. Without them, uploads return `503` and everything else works |

On MongoDB Atlas, add your IP address under **Network Access**, or the connection will be refused.

**3. Configure and install the frontend**

```bash
cd ../client
cp .env.example .env     # leave VITE_API_URL empty in development
npm install
```

---

## 6. Running the application

Open two terminals.

**Terminal 1: API**

```bash
cd server
npm run seed     # optional: creates a demo account with sample items
npm run dev      # prints "MongoDB connected" and "listening on :5000"
```

**Terminal 2: frontend**

```bash
cd client
npm run dev
```

Open **http://localhost:5173**.

- Click **Get started** to register a new account, **or**
- if you ran the seed, log in with `demo@timecapsule.app` / `Demo12345` (8 sample items included).

The landing page is public; everything under `/app` requires login. The Vite dev server proxies `/api` to the backend, so no extra CORS setup is needed.

**Running the tests**

```bash
cd server
npm test                                                       # starts an in-memory MongoDB
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/tc_test npm test    # or use a MongoDB you already run

cd ../client
npm test
```

| Suite | Tests | Covers |
|---|---|---|
| Backend (Jest + Supertest) | 95 | Registration and login, NoSQL-injection attempt, logout revocation, password reset, unauthorised access on every protected route, cross-user isolation, item CRUD, fast capture, search, filters, sorting, pagination, archive/restore/recycle bin, tag rename/merge/delete, rediscovery rules, timezone-aware analytics, file validation and limits, error handling |
| Frontend (Vitest + Testing Library) | 79 | Route guards, login/register flows, Quick Capture, dashboard states (loaded, empty, error), library filters, search and pagination, item details (including unsafe-content rendering), create/edit form and uploads, categories and tags management, the rich-text editor, tag input, top-bar search |

**API overview**

All responses use `{ success, data, meta? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` · `/login` · `/logout` | Account and session |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/profile` · `/password` | Profile, preferences, password |
| POST | `/api/auth/forgot-password` · `/reset-password` | Password reset |
| GET | `/api/items` | List with `page, limit, type, priority, category, tags, status, sort, from, to, q` |
| GET | `/api/items/search?q=` | Search (same filters) |
| POST | `/api/items` | Create (only one of title, content or url is required) |
| GET / PUT | `/api/items/:id` | Read, update |
| PATCH | `/api/items/:id/archive` · `/restore` | Archive; restore from archive or bin |
| DELETE | `/api/items/:id` | Recycle bin; add `?permanent=true` to delete for good |
| POST / DELETE | `/api/items/:id/attachments[/:attachmentId]` | Upload (multipart field `file`) / remove |
| GET | `/api/items/rediscover` | Today's rediscovery set |
| PATCH | `/api/items/:id/dismiss` | Hide from rediscovery for 7 days |
| GET / POST / PUT / DELETE | `/api/categories` | Categories |
| GET / PUT / DELETE | `/api/tags` | Tags (rename merges into an existing tag) |
| GET | `/api/analytics/overview` · `/activity?days=7` | Dashboard statistics |
| GET | `/api/admin/stats` | Admin only; counts only, never user content |

---

## 7. Screenshots

| | |
|---|---|
| ![Landing page](docs/screenshots/01-landing.png) **Landing page** | ![Dashboard](docs/screenshots/02-dashboard.png) **Dashboard with Daily Rediscovery** |
| ![Library](docs/screenshots/03-library.png) **Library: search, filters, pagination** | ![Item form](docs/screenshots/04-item-form.png) **Create/edit item with rich text** |
| ![Item details](docs/screenshots/05-archive.png) **Archieved Details** | ![Categories and tags](docs/screenshots/06-settings.png) **Settings of an user details** |
**Test results** |



**Short demo video:** `<>`

---

## 8. AI development experience

I used AI tools during this project. This section describes honestly what each one did and what I verified myself.

### Overview


- **Code0 (VS Code extension).**I wrote a detailed product specification (features, pages, API routes, data models, security and testing requirements). I used Claude to generate the initial architecture, the backend, the frontend and the first set of tests, working in phases and running tests after each one.




| | |
|---|---|
| **What I asked Code0** | `[I shared my TimeCapsule MERN application code and deployment errors, asking Code0 to identify the root cause of backend deployment and CORS issues, check my API route configuration, and suggest the necessary fixes.]` |
| **How Code0 helped** | `[Code0 helped me understand the deployment configuration, identify potential backend entry-point issues, debug CORS configuration, and understand the mismatch between frontend API requests and backend routes. It also suggested changes to environment variables and API endpoints.]` |
| **What I independently verified** | `[I reviewed the suggested changes against my actual Express server configuration, checked my route mounting and environment variables, examined Vercel deployment logs, and inspected browser network requests to understand the failing API calls.]` |
| **Outcome** | `[I gained a better understanding of deploying a MERN application, configuring frontend-backend communication, handling CORS preflight requests, and debugging production-specific issues. I could narrow down the deployment problems and identify the configurations that needed correction.]` |


### 4 specific tasks where I used Code0

I used Code0 to add the following features during development.

#### Task 1: Accounts and security
- Register, log in and log out with JWT authentication and bcrypt-hashed passwords.
- Profile and preferences (name, timezone, daily rediscovery on/off).
- Change password; forgot/reset password flow (see limitations about email delivery).
- Logging out or changing a password revokes older tokens.
- Every user can only ever see their own data.

#### Task 2: Capture
- Quick Capture dialog, openable from anywhere, that needs only a title, some text or a link.
- Full create/edit form with a rich-text editor (bold, italic, headings, lists, quotes, code, links).
- Item types: note, link, idea, article, document. Priority, category, tags and a "why I saved this" context field.
- File attachments (PDF, PNG, JPG, GIF, WebP, plain text; up to 5 MB each, 5 per item).

#### Task 3: Find and organise
- Library with text search (title, description and notes), filters (type, category, priority, tag), sorting and pagination.
- Search text, filters and page number are kept in the URL, so a filtered view can be bookmarked and shared.
- Top-bar search from any page, with `/` as a keyboard shortcut.
- Categories (with colours) and tags: add, rename, merge, delete, with item counts.

#### Task 4: Lifecycle
- Item details page and edit page.
- Archive and restore.
- Recycle bin: soft delete, restore, and permanent delete (always asks for confirmation).


### What I understand and can explain

I can walk through: how a request travels from a React page through Axios, the Express middleware, a controller and a service to MongoDB; how JWT authentication and ownership checks protect each user's data; how the rediscovery algorithm picks items and keeps them stable for the day; how file uploads are validated before they reach Cloudinary; and how each test suite verifies these behaviours.

---

## 9. Testing, debugging and known limitations

**Bugs found and fixed during development**

- A file-type check that would have accepted an SVG disguised as a text file. Markup files are now rejected, with tests.
- Links in rendered notes did not force safe `rel`/`target` attributes. They are now enforced, with a test.
- A dependency update broke the HTML sanitiser under Jest; the version is pinned.
- Rediscovery had to stay stable within a day while still rotating the next day, which required timezone-aware "start of day" logic. This is covered by tests.

**Known limitations**

- **Reminders, review queue, Memory Rewind, knowledge graph, capsules and advanced analytics are not implemented** (see *Planned work*).
- **Password-reset emails are not delivered.** The flow (single-use hashed token, 30-minute expiry, session revocation) is implemented and tested, but no email provider is connected. In development the reset link prints to the server console; `server/src/utils/mailer.js` is the one place to add a provider.
- **Cloudinary uploads were not tested against a real account.** Validation, limits, ownership and clean-up are tested with a replaced provider. Uploaded files are served from public, unguessable Cloudinary URLs; they are not access-controlled.
- **Search** uses case-insensitive matching by default so it works on any MongoDB. `SEARCH_MODE=text` enables ranked full-text search on Atlas; that path is not covered by automated tests.
- **The JWT is stored in `localStorage`.** This is simple but carries some XSS exposure. An httpOnly cookie would be the next hardening step.
- **No database transactions yet.** They are planned for the reminder engine and symmetric connections.
- The "Reminder date" sort option exists but has no visible effect until reminders are built.
- Tags with no remaining items stay in the tag list until deleted on the Categories & tags page.
- The UI has been checked through automated tests and manual use, but has not been audited with an accessibility tool or across many browsers.

---

## Author

**Gowthami Ekambaram**, Software Developer Intern assessment for Frigga Cloud.