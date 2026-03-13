# Plan: Content Aggregator Mode — External Events + Jobs

**Created:** 2026-03-08 | **Status:** Not yet implemented | **Branch:** TBD

## Context
The platform faces a chicken-and-egg problem: no audience means no hosts/companies posting, and no content means no audience. The solution is to manually curate events and jobs from external sources (Telegram, university sites, job boards) and present them on the platform as a centralized reference hub. Registration/application buttons redirect users to the original source. Once audience is built, hosts and companies will be invited to post directly.

## Key Decisions
- **Jobs are public** — no login required to browse. Maximizes audience reach.
- **Jobs UI** — LinkedIn-style vertical list (company logo left, details right), not card grid.
- **Admin job form** — Both: SuperAdmin dashboard tab for listing/managing + dedicated `/createjob` page for create/edit.
- **Organizer name** — New `organizer_name` display field on Event and Job. Shown in UI as "Organized by X". The DB `creator_id` points to the curator system account, but the real organizer is displayed via this field.
- **Scraping pipeline** — Out of scope for this implementation. Build platform features (API + UI) first. Scraper (Telegram/web → Gemini → API) is a separate future project. The API endpoints will be ready for both manual admin entry and automated pipeline.
- **Scope** — Platform changes only: external event registration + jobs feature + admin management.

## Ingestion Strategy (Future)
- Scrape events/jobs from Telegram channels, university websites, job boards
- Feed scraped raw content to Gemini LLM to extract structured fields matching DB schema
- POST structured data to platform API using a dedicated curator account (e.g. `curator@evnt.uz`)
- All scraped content has `creator_id` pointing to curator account; real organizer shown via `organizer_name` field
- `source_platform` and `source_url` track content origin for deduplication and attribution

## Overview
Two major changes:
1. **Events** — Add `external_registration_url` field. When set, "Join Event" redirects externally instead of internal registration. Allow super_admins to create events.
2. **Jobs** — Build from scratch as external-only. New model, CRUD endpoints, listing/detail pages. Only super_admins can create jobs (curated content).

---

## Phase 1: External Registration for Events (Backend)

### 1a. Event model — add 4 columns
**File:** `backend/app/models/event.py`
- Add `external_registration_url = Column(String(1000), nullable=True)` after `meeting_link`
- Add `organizer_name = Column(String(255), nullable=True)` — display name of real organizer (e.g. "INHA University", "Google")
- Add `source_platform = Column(String(100), nullable=True)` — e.g. "Telegram", "hh.uz"
- Add `source_url = Column(String(1000), nullable=True)` — original page link

### 1b. Event schemas — expose new fields
**File:** `backend/app/schemas/event.py`
- `EventResponse`: add `external_registration_url`, `organizer_name`, `source_platform`, `source_url` (all `Optional[str] = None`)
- `EventCreate`: add same 4 fields as optional
- `EventUpdate`: add same 4 fields as optional
- `convert_uuids` model_validator (line 144-197): add the 4 fields via `getattr`

### 1c. Event creation endpoint — allow super_admin
**File:** `backend/app/api/endpoints/events.py` (line 244)
- Add `'super_admin'` to allowed user_types list
- Skip verification status check for `super_admin`
- For `super_admin`, make `registration_deadline` and date-in-past checks lenient (allow past deadlines for curated events that are still upcoming)

### 1d. Event service — pass new fields through
**File:** `backend/app/services/event.py`
- In `create_event()`, add the 4 new fields to the `Event()` constructor

### 1e. Migration
- `alembic revision --autogenerate -m "add_external_registration_and_source_to_events"`
- Clean migration to only include the 4 new columns

---

## Phase 2: External Registration for Events (Frontend)

### 2a. Types
**File:** `front-main/types.ts`
- Add to `EventItem`: `externalRegistrationUrl?: string`, `organizerName?: string`, `sourcePlatform?: string`, `sourceUrl?: string`

### 2b. Event service mapping
**File:** `front-main/services/eventService.ts`
- Add `external_registration_url`, `organizer_name`, `source_platform`, `source_url` to `EventResponse` interface
- Map in `mapEventResponse`: `externalRegistrationUrl`, `organizerName`, etc.
- Add same to `CreateEventRequest`
- Map in `mapEventToRequest`

### 2c. EventDetail — external redirect button + organizer display
**File:** `front-main/components/Pages/Events/EventDetail.tsx`
- In `handleAttend`: if `event.externalRegistrationUrl` is set, open `ExternalLinkModal` instead of internal registration flow
- Change button label to "Register" with `ExternalLink` icon when external URL is present
- If `event.organizerName` is set, show "Organized by {organizerName}" instead of creator username
- Keep likes, wishlists, comments, view tracking working normally

### 2d. CreateEvent — external URL field
**File:** `front-main/components/Pages/Events/CreateEvent.tsx`
- Add optional "External Registration URL" input (near meeting link field)
- When filled, show info note: "Users will be redirected to this URL to register"
- Add `organizer_name`, `source_platform` and `source_url` fields visible only for super_admins (admin metadata)

### 2e. EventCard — external indicator
**File:** `front-main/components/Pages/Events/EventCard.tsx` (or equivalent)
- Small `ExternalLink` icon or "External" badge when `externalRegistrationUrl` is set

---

## Phase 3: Jobs Backend (New Feature)

### 3a. Job model
**New file:** `backend/app/models/job.py`
```
Job:
  id               UUID PK
  created_by       FK → users.id
  title            String(200), required
  description      Text, required
  company_name     String(255), required
  company_logo_url String(500), nullable
  location         String(500), required
  job_type         Enum: full_time, part_time, internship, contract, freelance
  category         Enum: TECHNOLOGY, BUSINESS, MARKETING, DESIGN, FINANCE,
                   ENGINEERING, EDUCATION, HEALTHCARE, SALES, HR, OPERATIONS, OTHER
  salary_range     String(200), nullable (text like "$500-$800" or "Negotiable")
  application_url  String(1000), required (external link — always external initially)
  deadline         DateTime, nullable
  source_platform  String(100), nullable
  source_url       String(1000), nullable
  status           Enum: draft, published, closed, expired
  view_count       Integer, default 0
  created_at       DateTime
  updated_at       DateTime
```

### 3b. Register model
**File:** `backend/app/models/__init__.py` — import Job + enums

### 3c. Job API endpoints
**New file:** `backend/app/api/endpoints/jobs.py`
- `GET /jobs/` — Public list with filters (search, category, job_type, location, skip, limit)
- `GET /jobs/{job_id}` — Public detail, increments view_count
- `POST /jobs/` — super_admin only (creates curated job)
- `PUT /jobs/{job_id}` — super_admin only
- `DELETE /jobs/{job_id}` — super_admin only

### 3d. Register router
**File:** `backend/app/api/api.py` — add `jobs.router` with prefix `/jobs`

### 3e. Migration
- `alembic revision --autogenerate -m "add_jobs_table"`

---

## Phase 4: Jobs Frontend

### 4a. Job service
**New file:** `front-main/services/jobService.ts`
- `getJobs(filters)` — list with search/filter/pagination
- `getJob(id)` — single job detail
- `createJob(data)` — admin create
- `updateJob(id, data)` — admin update
- `deleteJob(id)` — admin delete

### 4b. Types
**File:** `front-main/types.ts`
- Add `'jobdetail'` and `'createjob'` to `PageType`

### 4c. Jobs listing page — LinkedIn-style list
**File:** `front-main/components/Pages/Jobs/Jobs.tsx` (replace placeholder)
- Search bar at top
- Category filter chips + job type filter (full-time, part-time, etc.)
- **Vertical list layout** (not card grid): each row has company logo on left, job title + company + location + job type badge + salary on right
- Clicking a row navigates to job detail
- Pagination or "Load more"

### 4d. Job list item component
**New file:** `front-main/components/Pages/Jobs/JobCard.tsx`
- Horizontal row layout: company logo/placeholder (left), title + company name + location + job type badge + salary + deadline (right)
- Click navigates to job detail
- "Apply" button on the right that opens ExternalLinkModal directly (quick-apply without visiting detail)

### 4e. Job detail page
**New file:** `front-main/components/Pages/Jobs/JobDetail.tsx`
- Full description, company info sidebar, "Apply Now" button → ExternalLinkModal with applicationUrl
- View count tracking on mount

### 4f. Create Job page
**New file:** `front-main/components/Pages/Jobs/CreateJob.tsx`
- Dedicated page for creating/editing jobs (like CreateEvent)
- Fields: title, description, company_name, company_logo_url, location, job_type, category, salary_range, application_url, deadline, source_platform, source_url
- Only accessible by super_admins

### 4g. App routing
**File:** `front-main/App.tsx`
- Import JobDetail + CreateJob, add routes for `'jobdetail'` and `'createjob'`
- Remove `'jobs'` from `authRequiredPages` (line 338) — jobs should be publicly browsable
- Add `'jobdetail'` to public pages as well

---

## Phase 5: Admin Dashboard — Content Management

### 5a. SuperAdmin dashboard — jobs management tab
**File:** `front-main/components/Pages/Admin/SuperAdminDashboard.tsx`
- Add `'jobs'` tab to TabType
- Jobs tab: list all jobs with status/category, edit/delete actions, "Create Job" button → navigates to `/createjob`
- Overview tab: add total_jobs stat

### 5b. SuperAdmin stats
**File:** `backend/app/api/endpoints/super_admin.py`
- Add `total_jobs` to platform stats endpoint

---

## Critical Files Summary

**Backend — modify:**
- `backend/app/models/event.py` — 4 new columns
- `backend/app/schemas/event.py` — expose new fields in 3 schemas + validator
- `backend/app/api/endpoints/events.py` — super_admin permission, lenient validation
- `backend/app/services/event.py` — pass fields through
- `backend/app/models/__init__.py` — import Job
- `backend/app/api/api.py` — register jobs router
- `backend/app/api/endpoints/super_admin.py` — add total_jobs stat

**Backend — create:**
- `backend/app/models/job.py` — Job model + enums
- `backend/app/api/endpoints/jobs.py` — CRUD endpoints
- 2 Alembic migrations

**Frontend — modify:**
- `front-main/types.ts` — EventItem fields + jobdetail/createjob PageType
- `front-main/services/eventService.ts` — map new fields
- `front-main/components/Pages/Events/EventDetail.tsx` — external redirect logic + organizer display
- `front-main/components/Pages/Events/CreateEvent.tsx` — external URL + organizer_name fields
- `front-main/components/Pages/Jobs/Jobs.tsx` — replace placeholder with LinkedIn-style list
- `front-main/App.tsx` — job routing, remove jobs from authRequired
- `front-main/components/Pages/Admin/SuperAdminDashboard.tsx` — jobs tab

**Frontend — create:**
- `front-main/services/jobService.ts`
- `front-main/components/Pages/Jobs/JobCard.tsx`
- `front-main/components/Pages/Jobs/JobDetail.tsx`
- `front-main/components/Pages/Jobs/CreateJob.tsx`

**Existing to reuse:**
- `front-main/components/Modals/ExternalLinkModal.tsx` — already exists, use for both event external registration and job application redirects
- `backend/app/api/deps.py` → `require_super_admin` — existing guard for admin-only endpoints
- Seed script pattern from `backend/app/db/seed_events.py`

---

## Verification

1. **Backend:** Run migrations, verify tables created. Test CRUD endpoints with curl/Postman.
2. **Events:** Create an event with `external_registration_url` set → verify EventDetail shows redirect button → verify clicking opens ExternalLinkModal → verify external URL opens in new tab.
3. **Events:** Create a normal event (no external URL) → verify internal registration still works unchanged.
4. **Jobs:** Create a job via admin endpoint → verify it appears on /jobs listing → verify detail page renders → verify "Apply Now" redirects externally.
5. **Jobs public access:** Visit /jobs without logging in → should be accessible.
6. **Admin dashboard:** Verify jobs tab appears, can create/edit/delete jobs.
7. **TypeScript:** `npx tsc --noEmit` — no new errors in modified files.
