# TimeCapsule

> *Don't just save information. Remember it at the right time.*

A MERN personal knowledge manager built around **time-based resurfacing**: capture notes, links and ideas, then get them back in front of you when they matter.

**Status: Phases 1-4 of 8 complete.** Working today: sign-up/login/password reset, Quick Capture and a full rich-text editor, My Library with search/filters/sorting/pagination, item details and editing, file attachments, archive and recycle bin, categories and tags management, and a dashboard with live stats and Daily Rediscovery. Reminders, the Review Queue, Memory Rewind, Capsules, the Knowledge Graph and full analytics arrive in later phases (see the [roadmap](#roadmap)). Sidebar links are added in the same phase their page is built, so nothing in the UI is a dead end.

## Quick start

Requires Node 18+ and a MongoDB (Atlas free tier or local).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run seed                # optional demo data: demo@timecapsule.app / Demo12345
npm run dev                 # http://localhost:5000/api/health

# 2. Client (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

## Testing

```bash
cd server
npm test                                            # starts mongodb-memory-server (downloads MongoDB once)
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/tc_test npm test   # or use any MongoDB you already run

cd client && npm test
```

Frontend suites (Vitest + Testing Library): date/validation utilities, route guards, login/register flows, Quick Capture, dashboard states, the library (search, filters, sorting, pagination, archive/restore/permanent delete), item details (including XSS-safe rendering), the item form (validation, queued uploads, edit), categories/tags management, the tag input, the real TipTap editor, and the top-bar search.

Backend suites: `auth` (registration, login, NoSQL-injection, logout revocation, profile, password reset), `items` (CRUD, fast capture, XSS sanitising, tags, archive/restore/recycle bin, search, filters, sort, pagination), `security` (401s on every protected route, cross-user isolation, admin boundary, error shapes), `categories`, `dashboard` (timezone-aware days, daily rediscovery rules, analytics), `attachments` (file-type sniffing, limits, ownership, cleanup), `organize` (tag rename/merge/delete, light list responses).

## Architecture

```
server/src
  config/       env validation, MongoDB connection
  models/       User, KnowledgeItem, Category, Tag, Reminder, Review, Capsule, Notification, ActivityLog
  controllers/  thin HTTP handlers
  services/     business logic (items, activity log)
  validators/   express-validator chains
  middleware/   auth (protect/restrictTo), validate, errorHandler, rateLimiters
  routes/       route tables
  jobs/         node-cron jobs (Phase 5)
  utils/        ApiError, asyncHandler, response, pagination, token, mailer, seed
client/src
  components/   ui/ (Button, Field, Modal, Badge, Skeleton, EmptyState, ErrorState, Logo), dashboard/, Sidebar, QuickCaptureModal
  pages/        Landing, Login, Register, ForgotPassword, ResetPassword, Dashboard, Library (also Archive + Recycle bin),
                ItemDetails, ItemForm (create + edit), Organize (categories + tags), Settings, NotFound
  layouts/      AuthLayout, AppLayout (collapsible sidebar, mobile drawer, top bar)
  context/      AuthContext (session + 401 handling), ToastContext
  services/     api.js (Axios, auth header, error normalising), endpoints.js
  hooks/ utils/ constants/   useFetch, date + validation helpers, nav and item-type config
```

### Design decisions
- Tokens from the brief live in `tailwind.config.js` (canvas `#F8F7F3`, ink `#20243A`, accent `#8174D9`); typeface is Manrope.
- Daily Rediscovery is the product's signature moment: each card leads with *"You saved this 6 weeks ago"*. Everything else stays quiet.
- Dates are stored in UTC. The user's timezone (detected at sign-up, editable in Settings) decides what "today" means for rediscovery and for the weekly chart.
- Accessibility: labelled fields with `aria-invalid`/`aria-describedby`, focus-trapped dialogs, skip link, visible focus rings, `prefers-reduced-motion` honoured, mobile drawer navigation.
- Authenticated pages are code-split so the landing and login bundles stay small; the rich-text editor only loads on the create/edit page.
- Search text, filters, sort and page number live in the URL, so a filtered Library view can be bookmarked, shared and used with the Back button. Moving an item to the recycle bin happens immediately because it is reversible; permanent deletion always asks first.

### Security decisions
- `owner` always comes from the verified JWT, never from the request body. Every query is filtered by owner; a foreign or missing id both return **404** so ids can't be probed.
- Passwords hashed with bcrypt; `password` is `select:false` and stripped in `toJSON`.
- Logout and password changes bump `tokenVersion`, which revokes all earlier JWTs.
- Login and forgot-password give identical answers for unknown and known emails.
- Roles cannot be set via the API. The admin role only sees aggregate counts (`/api/admin/stats`), never user content.
- Rich-text `content` is sanitised server-side (`sanitize-html`) when saved and again in the browser (DOMPurify) when rendered, where every link is forced to `rel="noopener noreferrer"`; regex search input is escaped; helmet, CORS allow-list, auth rate limiting and a 1 MB body limit are enabled.

## API (implemented so far)

All responses: `{ success: true, data, meta? }` or `{ success: false, message, errors? }`. Send `Authorization: Bearer <token>`.

| Method | Route | Notes |
|---|---|---|
| POST | `/api/auth/register` | name, email, password (8+ chars, letter + number). Creates 4 default categories |
| POST | `/api/auth/login` | returns `{ user, token }` |
| GET | `/api/auth/me` | |
| POST | `/api/auth/logout` | revokes existing tokens |
| PUT | `/api/auth/profile` | name, preferences (timezone, theme, dailyRediscovery, defaultReminderTime) |
| PUT | `/api/auth/password` | currentPassword, newPassword |
| POST | `/api/auth/forgot-password` · `/reset-password` | see limitations |
| GET | `/api/items` | `page, limit, type, priority, category, tags=a,b, status=active\|archived\|deleted, sort, from, to, q` |
| GET | `/api/items/search?q=` | same filters, `q` required |
| POST | `/api/items` | only one of title / content / url required |
| GET/PUT | `/api/items/:id` | |
| PATCH | `/api/items/:id/archive` · `/restore` | restore works from archive or recycle bin |
| DELETE | `/api/items/:id` | moves to recycle bin; `?permanent=true` deletes for good |
| GET/POST/PUT/DELETE | `/api/categories` | deleting a category un-categorises its items |
| POST | `/api/items/:id/attachments` | multipart field `file`; PDF/PNG/JPG/GIF/WebP/plain text, 5 MB, 5 per item. Type is verified from the file's bytes, not its name |
| DELETE | `/api/items/:id/attachments/:attachmentId` | also deletes the stored file |
| GET | `/api/tags` | with usage counts |
| PUT | `/api/tags/:id` | rename across all items; renaming onto an existing tag merges them |
| DELETE | `/api/tags/:id` | removes the tag from all items |
| GET | `/api/items/rediscover` | up to 3 items for today: never-reviewed and oldest first; the set is stable for the user's local day and rotates tomorrow |
| PATCH | `/api/items/:id/dismiss` | hide an item from rediscovery for 7 days |
| GET | `/api/analytics/overview` | totals, reviewed, waiting for review, completion rate |
| GET | `/api/analytics/activity?days=7` | saved/reviewed per local day, empty days included |
| GET | `/api/admin/stats` | admin only, counts only |

Reminders, reviews, timeline, connections, capsules, notifications and analytics endpoints arrive in later phases.

## File uploads (Cloudinary)
Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in `server/.env`. Without them the API answers uploads with `503 File uploads are not configured` and everything else works normally.
- Files are validated on the server by reading their first bytes; the browser's claimed type and the file extension are ignored. SVG, HTML and XML are refused because browsers can run script from them.
- Files are stored under `timecapsule/<userId>/` and removed when you delete the attachment or permanently delete the item.

## Known limitations
- **Cloudinary has not been exercised against a real account.** The upload service is covered by tests with the provider replaced by a fake, which verifies our validation, ownership and bookkeeping but not Cloudinary itself. Do one manual upload with your keys before demoing.
- Uploaded files are served from Cloudinary's public CDN URLs. They are unguessable but not access-controlled; use Cloudinary "authenticated" delivery if files must be strictly private.
- Tags remain (with 0 items) after the last item using them is permanently deleted; delete them from the Categories & tags page.
- The Library's "Reminder date" sort is wired to the API but has no visible effect until reminders exist (Phase 5).
- The top-bar search jumps to the library with your query; it does not show live suggestions.
- The JWT is kept in `localStorage` (simple and works across origins). That trades some XSS exposure for simplicity; the app sanitises rich text and escapes everything it renders, but an httpOnly-cookie session would be the next hardening step.
- The notification bell and Due Today / Upcoming reminders on the dashboard arrive in Phase 5 with the reminder engine. Rediscovery cards currently offer "Hide for a week"; Review and Reschedule arrive with Phases 5-6.
- **Password-reset email is not delivered.** The flow (hashed single-use token, 30-minute expiry, session revocation) is implemented and tested, but no SMTP provider is wired in. In development the reset link prints to the server console (`utils/mailer.js` is the single place to plug a provider in).
- **Search** uses escaped case-insensitive matching by default so it works on any MongoDB. Set `SEARCH_MODE=text` on Atlas for ranked `$text` search; that path is not covered by the automated tests.
- **Transactions** are not used yet; multi-document operations are ordered so a failure leaves consistent data. They will be added in Phase 5/7 where atomicity matters (reminder claiming, symmetric connections).

## Roadmap
1. ✅ Scaffold, config, MongoDB connection, health route
2. ✅ Auth, models, validators, core item APIs, tests
3. ✅ Design system, layouts, sidebar, auth pages, dashboard, settings
4. ✅ Capture, library, search, item pages, rich text, uploads, archive/bin, categories & tags
5. ⬜ Reminders, cron engine, notifications
6. ⬜ Review queue, Memory Rewind, Capsules
7. ⬜ Knowledge graph, analytics
8. ⬜ Full test pass, README polish, Code0 section
