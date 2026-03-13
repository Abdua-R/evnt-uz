# Implementation Phases

**Last Updated:** February 13, 2026
**Current Phase:** Phase 5.2 COMPLETED (Recruiter Features)
**Status:** 104 Done | 1 Partial | 79 Not Done

### Phase 5.2 — Corporate Recruiter Features (Feb 13, 2026)
- [x] Company model (name, industry, size, website, logo, verification_status, etc.)
- [x] SavedCandidate model with PipelineStage enum (sourced→hired/rejected/on_hold)
- [x] RecruiterMessage model for recruiter-to-candidate messaging
- [x] User.company_id FK for recruiter-company association
- [x] Alembic migration: companies, saved_candidates, recruiter_messages tables + users.company_id
- [x] `require_recruiter` guard (user_type='recruiter' + verification_status='verified')
- [x] 14 recruiter API endpoints (candidate discovery, pipeline ATS, messaging, dashboard, company)
- [x] Auto-create Company on recruiter signup (in auth.py)
- [x] Super admin: pending_recruiters stat + recruiter in valid user types
- [x] Frontend: recruiterService.ts with all 14 API methods
- [x] Frontend: RecruiterDashboard with 4 tabs (Overview, Candidates, Pipeline, Messages)
- [x] Frontend: "Corporate" category in signup flow with recruiter role + company fields
- [x] Frontend: App.tsx routing, sidebar, restricted pages for recruiter
- [x] Frontend: Header.tsx recruiter nav integration
- [x] Seed script: 12 sample candidates for testing (seed_candidates.py)

### Phase 4.5 — Signup & Admin UX Improvements (Feb 13, 2026)
- [x] "Other" university option in signup (unlisted universities register as attendee)
- [x] Custom university name stored in profile_data for super admin review
- [x] Extended year of study options (1st-6th Year + Master's + PhD) for Uzbekistan programs
- [x] Remove sidebar/bottom nav for uni_admin and super_admin profiles
- [x] Restrict admin navigation to dashboard only (no access to events/jobs/connections pages)
- [x] Dynamic university name in uni admin dashboard header
- [x] Seed scripts for Webster University + WIUT with admin accounts
- [x] Admin accounts skip email verification on login
- [x] Fix seed_cau.py missing email_verified flag

---

## Phase 1: Email Integration & Verification System (COMPLETED)
**Goal:** Complete email functionality across the platform

### 1.1 Email Verification on Registration (COMPLETED)
- [x] Add `email_verified` field to User model (if not exists)
- [x] Add `email_verification_token` and `email_verification_token_expires` fields
- [x] Generate verification token on registration
- [x] Send verification email after registration
- [x] Create `/verify-email` frontend page
- [x] Create `/api/v1/auth/verify-email` backend endpoint
- [x] Block login for unverified users (with resend option)
- [x] Add "Resend verification email" functionality

### 1.2 Event Notification Emails (COMPLETED)
- [x] Email when user registers for an event
- [x] Email reminder before event starts (24h, 1h) - via `/api/v1/system/process-reminders` cron endpoint
- [x] Email when event is cancelled
- [x] Email when event details are updated

### 1.3 Connection/Social Emails (COMPLETED)
- [x] Email when someone sends a connection request
- [x] Email when connection request is accepted

### 1.4 Admin Notification Emails (COMPLETED)
- [x] Email to organizer when someone registers for their event
- [x] Email to user when their account is approved/rejected

**Related User Stories:** US-AUTH-001, US-COMM-001, US-COMM-002, US-NAV-006

---

## Phase 2: Complete Partial Features
**Goal:** Finish all partially implemented features

### 2.1 Profile Visibility Settings (US-PROFILE-001) ✅ COMPLETED
- [x] Add visibility toggle for each profile section
- [x] Backend API for visibility settings (GET/PUT /users/me/privacy)
- [x] Respect visibility when viewing other profiles
- [x] Privacy settings modal in Profile page with:
  - Overall privacy toggle (public/private like Instagram)
  - Granular visibility toggles for: email, bio, work_experience, education, interests, events_attended, connections, gpa, major

### 2.2 GPA Display & Verification (US-PROFILE-003)
- [ ] GPA input field with validation
- [ ] Verification status indicator
- [ ] Admin verification workflow

### 2.3 Event Statistics (US-SADM-008, US-ORG-014) ✅ COMPLETED
- [x] Total registrations graph over time (30-day bar chart)
- [x] Views over time chart
- [x] Attendance tracking (attended_at field, check-in endpoint)
- [x] Attendance rate calculation and display
- [x] Demographics breakdown:
  - User type distribution
  - University distribution (for students)
  - Registration question response aggregation
- [x] Engagement funnel (view→register→attend rates)
- [x] Export statistics as CSV
- [x] Event Analytics Modal with tabs (Overview, Registrations, Demographics)
- [x] Analytics button on Dashboard event cards

### 2.4 Manage Registrations (US-SADM-010) ✅ COMPLETED
- [x] View all registrations for an event (registrations-with-responses endpoint)
- [x] Check-in attendees (via QR or manual)
- [x] Export registrations as CSV (with question responses)
- [x] Approve/reject registrations (event.requires_approval field + endpoints)
- [x] Frontend: Pending registrations approval UI in Dashboard (minimal)
- [ ] Send message to registrants (requires messaging service - Phase 3)
- [ ] Bulk actions for messaging (Phase 3)

### 2.5 Subscribe to Event Notifications (US-NAV-006) ✅ COMPLETED
- [x] "Notify me" button for events user hasn't registered for
- [x] EventSubscription model with preferences (spot_open, event_start, event_update)
- [x] Subscribe/unsubscribe API endpoints
- [x] Subscription status API endpoint
- [x] Frontend "Notify Me" button on EventDetail page
- [x] Visual feedback for subscribed state
- [x] Email notifications for subscribers
  - [x] Notification when spots open up (triggered when someone unregisters)
  - [x] Notification when event is about to start (handled by reminder cron job)

### 2.6 Configure Speakers (US-ORG-005, US-ORG-008) ✅ COMPLETED
- [x] Speaker model (name, email, title, company, bio, photo, social links)
- [x] EventSpeaker model (invitation tracking with status)
- [x] Speaker CRUD API endpoints (list, create, get, update)
- [x] Add speaker to event API (with invitation email)
- [x] Remove speaker from event API
- [x] Speaker invitation email notification
- [x] Sample speakers seed (10 speakers)
- [x] Frontend: Speaker selection in event creation form (minimal)
- [x] Frontend: Speaker profile display on event page (minimal)
- [ ] Speaker photo upload (uses photo_url for now) - deferred

### 2.7 Event Ticket QR (US-QR-001, US-QR-002, US-QR-003, US-SADM-011) ✅ COMPLETED
**Backend - Complete:**
- [x] QR code generation (qrcode library)
- [x] QR code contains URL: `{FRONTEND_URL}/ticket/verify/{registration_id}`
- [x] GET /tickets/my-tickets - Get all user's tickets
- [x] GET /tickets/{id} - Get specific ticket
- [x] GET /tickets/{id}/qr - Get QR code as PNG or base64
- [x] GET /tickets/verify/{id} - Verify ticket (for QR scanning)
- [x] POST /tickets/verify/{id}/check-in - Check in attendee
- [x] GET /tickets/event/{id}/attendees - Get attendees for check-in management
- [x] FRONTEND_URL config for QR URLs (see Deployment Reminders)

**Frontend - Complete:**
- [x] My Tickets page showing QR codes (`/mytickets`)
- [x] Ticket detail with expandable QR display and download
- [x] Ticket verification page (`/ticket/verify/{id}`)
- [x] Check-in button for organizers on verification page
- [x] Header navigation link to My Tickets
- [ ] QR Scanner component for organizers (in-app scanner) - future
- [ ] Check-in management UI for hosts (dedicated page) - future

---

## Phase 3: Core Missing Features
**Goal:** Implement essential missing functionality

### 3.1 Event Schedule/Agenda (US-NAV-008, US-UNI-005) ✅ COMPLETED
- [x] Agenda model (EventAgendaItem with sessions, times, speakers)
- [x] Agenda CRUD API endpoints
- [x] Agenda display on event detail page
- [ ] Session-level registration (optional) - deferred

### 3.2 QR Code System (US-QR-001, US-QR-003) ✅ COMPLETED
- [x] Personal QR code for user profile
- [x] Event ticket QR codes (in Phase 2.7)
- [x] QR verification endpoint
- [ ] Networking QR exchange - deferred to Phase 5

### 3.3 Check-in System (US-SADM-011) ✅ COMPLETED (via Phase 2.7)
- [x] QR scanner via ticket verification page
- [x] Manual check-in option (ticket verify page)
- [x] Check-in status on registrations list
- [x] Check-in statistics (attendance endpoint)

### 3.4 Notification Preferences (US-COMM-002) ✅ COMPLETED
- [x] Settings modal in Profile page
- [x] Email notification toggles (events, connections, marketing)
- [x] In-app notification toggles
- [x] Save preferences via API

### 3.5 Export Attendee List (US-ORG-011) ✅ COMPLETED
- [x] Export as CSV
- [x] Export as PDF (with reportlab)
- [x] Include custom registration answers
- [x] Include check-in status

### 3.6 Send Updates to Attendees (US-ORG-012, US-SADM-013) ✅ COMPLETED
- [x] Message composer API for event organizers
- [x] Send to all registrants
- [x] Send to specific targets (registered, pending, attended)
- [x] Message history

---

## Phase 4: Role-Based Features
**Goal:** Implement role-specific functionality

### 4.1 University Admin Features (US-ADMIN-003 to US-ADMIN-006) ✅ COMPLETED
- [x] University configuration settings (US-ADMIN-003)
- [x] Department/faculty management (US-ADMIN-004)
- [x] Analytics dashboard (US-ADMIN-005)
- [x] Bulk user management (US-ADMIN-006)

**Details:**
- **Bulk Verify/Reject:** `POST /uni-admin/bulk-verify` - select multiple pending users, verify/reject in one action with checkboxes + sticky action bar
- **Settings:** `GET/PUT /uni-admin/settings` - registration toggles, branding colors, welcome message (persisted in university.settings JSON, uses `flag_modified`)
- **Departments:** Full CRUD (`GET/POST/PUT/DELETE /uni-admin/departments`) + `PUT /uni-admin/users/{id}/department` - new `Department` model, user `department_id` FK, inline add/edit/delete UI in Settings tab
- **Analytics:** `GET /uni-admin/analytics?days=N` - summary cards (users, events, registrations, views), user type distribution progress bars, 3 CSS bar charts (user growth, event creation, registration trend), top 5 events table, 7/30/90 day period selector
- **Migration:** `8bb8963ec0fa` - departments table + users.department_id
- **Timezone:** Added `TIMEZONE_OFFSET_HOURS=5` config + `today_local()`/`now_local()` helpers in `config.py`. Analytics uses project timezone (UTC+5) regardless of dev machine location.
- **User growth chart:** Uses `verified_at` (when user was approved into university) instead of `created_at` (original signup). Correctly reflects affiliation approvals.

### 4.2 Professor Features (US-PROF-001 to US-PROF-008) ✅ COMPLETED
- [x] Professor registration flow (unified signup with professor role)
- [x] Assign "Best Student" badges (professor dashboard)
- [x] View student profiles
- [x] Course-related events (course management in professor dashboard)

**Details:**
- **Professor Dashboard** (`ProfessorDashboard.tsx`, 1430 lines): Course management, student roster, badge awarding, event creation
- **Backend:** `professor.py` endpoints (456 lines) — course CRUD, enrollment management, badge awarding
- **Models:** Course, CourseEnrollment, Badge, CompetitionResult
- **Uni Admin:** Professor approval/rejection flow added to dashboard
- **Migration:** `add_courses_badges_competition_results`

### 4.3 Competition & Badges (US-SADM-006, US-SADM-012) ✅ COMPLETED
- [x] Define competition outcomes (competition event type)
- [x] Record winners/placements (competition results)
- [x] Award badges to participants (auto-awarding)
- [x] Badge display on profile

**Details:**
- **Backend:** `badges.py` endpoints (482 lines) — badge CRUD, award/revoke, competition results
- **Models:** Badge (type, criteria, points), CompetitionResult (placement, score)
- **Frontend:** Badge display on user profiles, badge service

### 4.4 Speaker Management (US-ORG-008, US-ORG-009, US-SPK-*) ✅ COMPLETED
- [x] Invite speakers via email
- [x] Speaker acceptance flow
- [x] Speaker dashboard
- [x] Speaker profile linking

**Details:**
- **Speaker Dashboard** (`SpeakerDashboard.tsx`, 633 lines): View assigned events, manage bio/info, accept/decline invitations
- **Backend:** Expanded `speakers.py` (271+ lines added) — invitation management, speaker self-service endpoints
- **Frontend:** `speakerService.ts` with speaker-specific API methods

---

## Phase 5: Advanced Features
**Goal:** Implement advanced and enterprise features

### 5.1 High School Features (US-HS-001 to US-HS-017)
- [ ] High school registration
- [ ] Parent/guardian consent
- [ ] Age-appropriate filtering
- [ ] School admin dashboard

### 5.2 Corporate Recruiter (US-CORP-001 to US-CORP-022) ✅ COMPLETED
- [x] Recruiter registration & verification
- [x] Talent search/filter (by name, major, year, GPA, skills, location)
- [x] Pipeline/ATS management (8 stages: sourced→hired)
- [x] Direct messaging to candidates
- [x] Company profile management
- [x] Recruiter Dashboard (4 tabs: overview, candidates, pipeline, messages)
- [ ] Event sponsorship — deferred to later phase
- [ ] Job posting — deferred to later phase

### 5.3 University SSO (US-UNI-001)
- [ ] SAML/OAuth integration
- [ ] University domain verification
- [ ] Auto-populate profile from SSO

### 5.4 Alumni Features (US-ALUM-001 to US-ALUM-004)
- [ ] Alumni registration
- [ ] Alumni-specific events
- [ ] Mentorship connections

### 5.5 Advertising (US-UNI-ADV-001 to US-UNI-ADV-006)
- [ ] Sponsored events
- [ ] Banner placements
- [ ] Analytics for advertisers

---

## Phase 6: Polish & Scale
**Goal:** Performance, UX, and deployment improvements

### 6.1 Performance
- [ ] Database query optimization
- [ ] Caching layer (Redis)
- [ ] Image optimization/CDN
- [ ] Background job processing

### 6.2 UX Improvements
- [ ] Loading states everywhere
- [ ] Error handling improvements
- [ ] Mobile responsiveness audit
- [ ] Accessibility audit

### 6.3 Testing
- [ ] Unit tests for backend
- [ ] Integration tests
- [ ] E2E tests for critical flows
- [ ] Load testing

---

## Progress Log

| Date | Phase | Task | Status |
|------|-------|------|--------|
| Jan 2026 | Phase 1 | Password recovery email | DONE |
| Jan 2026 | Phase 1 | Email service setup | DONE |
| Jan 24, 2026 | Phase 1.1 | Email verification on registration | DONE |
| Jan 25, 2026 | Phase 1.1 | Fix React StrictMode double verification call | DONE |
| Jan 25, 2026 | Phase 1.1 | Google OAuth auto-verify email | DONE |
| Jan 25, 2026 | Phase 1.1 | Differentiated login error messages (404/401/403) | DONE |
| Jan 26, 2026 | Phase 1.2 | Event registration confirmation email | DONE |
| Jan 26, 2026 | Phase 1.2 | Organizer notification on registration | DONE |
| Jan 26, 2026 | Phase 1.2 | Event cancellation email to registrants | DONE |
| Jan 26, 2026 | Phase 1.2 | Event update notification email | DONE |
| Jan 26, 2026 | Phase 1.2 | Event reminder emails (24h, 1h) + cron endpoint | DONE |
| Jan 26, 2026 | Phase 1.3 | Connection request email notification | DONE |
| Jan 26, 2026 | Phase 1.3 | Connection accepted email notification | DONE |
| Jan 26, 2026 | Phase 1.4 | Account approval/rejection email | DONE |
| Jan 26, 2026 | Phase 1 | **PHASE 1 COMPLETED** | DONE |
| Jan 26, 2026 | Bonus | Platform Super Admin - Backend API | DONE |
| Jan 26, 2026 | Bonus | Platform Super Admin - Dashboard UI | DONE |
| Jan 26, 2026 | Bonus | Platform Super Admin - User Management | DONE |
| Jan 26, 2026 | Bonus | Platform Super Admin - Host Approval Flow | DONE |
| Jan 26, 2026 | Bonus | Header updates for all admin types | DONE |
| Jan 26, 2026 | Phase 2.1 | Profile Visibility Settings - Backend API | DONE |
| Jan 26, 2026 | Phase 2.1 | Profile Visibility Settings - Database migration | DONE |
| Jan 26, 2026 | Phase 2.1 | Profile Visibility Settings - Frontend UI modal | DONE |
| Jan 26, 2026 | Phase 2.1 | **Profile Visibility Settings COMPLETED** | DONE |
| Jan 26, 2026 | Phase 2.3 | Event Statistics - Backend endpoints | DONE |
| Jan 26, 2026 | Phase 2.3 | Event Statistics - Attendance tracking | DONE |
| Jan 26, 2026 | Phase 2.3 | Event Statistics - Demographics breakdown | DONE |
| Jan 26, 2026 | Phase 2.3 | Event Statistics - CSV export | DONE |
| Jan 26, 2026 | Phase 2.3 | Event Statistics - Frontend modal | DONE |
| Jan 26, 2026 | Phase 2.3 | **Event Statistics COMPLETED** | DONE |
| Jan 26, 2026 | Phase 2.4 | Manage Registrations - Partial (view, check-in, export) | DONE |
| Jan 26, 2026 | Phase 2.5 | Event Subscriptions - Model & API | DONE |
| Jan 26, 2026 | Phase 2.5 | Event Subscriptions - "Notify Me" button | DONE |
| Jan 26, 2026 | Phase 2.5 | **Event Subscriptions COMPLETED** | DONE |
| Jan 26, 2026 | Phase 2.6 | Speaker model & EventSpeaker model | DONE |
| Jan 26, 2026 | Phase 2.6 | Speaker CRUD API endpoints | DONE |
| Jan 26, 2026 | Phase 2.6 | Add/remove speaker to event API | DONE |
| Jan 26, 2026 | Phase 2.6 | Speaker invitation email notification | DONE |
| Jan 26, 2026 | Phase 2.6 | Sample speakers seed (10 speakers) | DONE |
| Jan 26, 2026 | Phase 2.6 | **Speakers Backend COMPLETED** (frontend pending) | PARTIAL |
| Jan 26, 2026 | Bonus | Super Admin seed script | DONE |
| Jan 27, 2026 | Phase 2.7 | QR code generation (qrcode library) | DONE |
| Jan 27, 2026 | Phase 2.7 | Ticket API endpoints (my-tickets, get, qr, verify) | DONE |
| Jan 27, 2026 | Phase 2.7 | Check-in API from verification | DONE |
| Jan 27, 2026 | Phase 2.7 | Attendees list for check-in management | DONE |
| Jan 27, 2026 | Phase 2.7 | FRONTEND_URL config for QR URLs | DONE |
| Jan 27, 2026 | Phase 2.7 | **Tickets & QR Backend COMPLETED** (frontend pending) | PARTIAL |
| Jan 27, 2026 | Phase 2.7 | My Tickets page with QR codes | DONE |
| Jan 27, 2026 | Phase 2.7 | Ticket verification page | DONE |
| Jan 27, 2026 | Phase 2.7 | Check-in from verification page | DONE |
| Jan 27, 2026 | Phase 2.7 | Header navigation for My Tickets | DONE |
| Jan 27, 2026 | Phase 2.7 | **Tickets & QR Core Features COMPLETED** | DONE |
| Jan 31, 2026 | Phase 2.4 | Registration approval system (requires_approval field) | DONE |
| Jan 31, 2026 | Phase 2.4 | Approve/reject registration endpoints | DONE |
| Jan 31, 2026 | Phase 2.4 | Registration approval/rejection email notifications | DONE |
| Jan 31, 2026 | Phase 2.5 | Spot opened email notification for subscribers | DONE |
| Jan 31, 2026 | Phase 2.4 | Pending registrations endpoint | DONE |
| Jan 31, 2026 | DB Fix | Added ATTENDED status to registrationstatus enum | DONE |
| Jan 31, 2026 | Phase 2.4 | Frontend: Pending approvals section in Dashboard | DONE |
| Jan 31, 2026 | Phase 2.6 | Frontend: Speaker selection in CreateEvent | DONE |
| Jan 31, 2026 | Phase 2.6 | Frontend: Speakers display on EventDetail | DONE |
| Jan 31, 2026 | Phase 2 | **PHASE 2 COMPLETED** - Ready for Phase 3 | DONE |
| Jan 31, 2026 | Phase 3.5 | PDF export with reportlab | DONE |
| Jan 31, 2026 | Phase 3.1 | EventAgendaItem model + migration | DONE |
| Jan 31, 2026 | Phase 3.1 | Agenda CRUD API endpoints | DONE |
| Jan 31, 2026 | Phase 3.1 | Frontend: Agenda display on EventDetail | DONE |
| Jan 31, 2026 | Phase 3.1 | **Event Schedule/Agenda COMPLETED** | DONE |
| Jan 31, 2026 | Phase 3.4 | NotificationPreferences model + migration | DONE |
| Jan 31, 2026 | Phase 3.4 | Notification preferences API (GET/PUT/Reset) | DONE |
| Jan 31, 2026 | Phase 3.4 | Frontend: Notification settings modal in Profile | DONE |
| Jan 31, 2026 | Phase 3.4 | **Notification Preferences COMPLETED** | DONE |
| Jan 31, 2026 | Phase 3.6 | EventMessage model + migration | DONE |
| Jan 31, 2026 | Phase 3.6 | Message API (send to registrants, history) | DONE |
| Jan 31, 2026 | Phase 3.6 | **Send Updates to Attendees COMPLETED** | DONE |
| Jan 31, 2026 | Phase 3 | **PHASE 3 CORE COMPLETED** (5/6 sections) | DONE |
| Feb 5, 2026 | Phase 3.2 | Personal QR code - Backend endpoint (GET /users/me/qr) | DONE |
| Feb 5, 2026 | Phase 3.2 | Personal QR code - Frontend modal with display & download | DONE |
| Feb 5, 2026 | Phase 3.2 | **Personal QR Code COMPLETED** | DONE |
| Feb 5, 2026 | Phase 3 | **PHASE 3 FULLY COMPLETED** (6/6 sections) | DONE |
| Feb 5, 2026 | Phase 4.1 | Bulk User Management (US-ADMIN-006) - backend + frontend | DONE |
| Feb 5, 2026 | Phase 4.1 | University Configuration Settings (US-ADMIN-003) - backend + frontend | DONE |
| Feb 5, 2026 | Phase 4.1 | Department/Faculty Management (US-ADMIN-004) - model, migration, CRUD, frontend | DONE |
| Feb 5, 2026 | Phase 4.1 | University Analytics Dashboard (US-ADMIN-005) - backend + frontend | DONE |
| Feb 5, 2026 | Phase 4.1 | **PHASE 4.1 COMPLETED** - All 4 features done | DONE |
| Feb 12, 2026 | Phase 4.2 | Professor registration flow (unified signup) | DONE |
| Feb 12, 2026 | Phase 4.2 | Professor Dashboard - courses, badges, students | DONE |
| Feb 12, 2026 | Phase 4.2 | Professor approval in Uni Admin dashboard | DONE |
| Feb 12, 2026 | Phase 4.2 | **PHASE 4.2 COMPLETED** - Professor features done | DONE |
| Feb 12, 2026 | Phase 4.3 | Competition event type + results recording | DONE |
| Feb 12, 2026 | Phase 4.3 | Badge model, CRUD, auto-awarding, profile display | DONE |
| Feb 12, 2026 | Phase 4.3 | **PHASE 4.3 COMPLETED** - Competition & Badges done | DONE |
| Feb 12, 2026 | Phase 4.4 | Speaker invitation + acceptance flow | DONE |
| Feb 12, 2026 | Phase 4.4 | Speaker Dashboard (events, bio, invitations) | DONE |
| Feb 12, 2026 | Phase 4.4 | **PHASE 4.4 COMPLETED** - Speaker Management done | DONE |
| Feb 12, 2026 | Phase 4 | **PHASE 4 FULLY COMPLETED** - All role-based features | DONE |
| Feb 13, 2026 | Signup | Email verification moved before university selection | DONE |
| Feb 13, 2026 | Phase 4.5 | "Other" university option in signup dropdown | DONE |
| Feb 13, 2026 | Phase 4.5 | Extended year of study (1st-6th Year + Master's + PhD) | DONE |
| Feb 13, 2026 | Phase 4.5 | Remove sidebar/nav for admin profiles | DONE |
| Feb 13, 2026 | Phase 4.5 | Restrict admin navigation to dashboard only | DONE |
| Feb 13, 2026 | Phase 4.5 | Dynamic university name in uni admin dashboard | DONE |
| Feb 13, 2026 | Phase 4.5 | Seed scripts: Webster University + WIUT + admins | DONE |
| Feb 13, 2026 | Phase 4.5 | Admin accounts skip email verification on login | DONE |
| Feb 13, 2026 | Phase 5.2 | Company, SavedCandidate, RecruiterMessage models | DONE |
| Feb 13, 2026 | Phase 5.2 | Alembic migration: recruiter tables + users.company_id | DONE |
| Feb 13, 2026 | Phase 5.2 | Auto-create Company on recruiter signup | DONE |
| Feb 13, 2026 | Phase 5.2 | 14 recruiter API endpoints (candidates, pipeline, messaging, company) | DONE |
| Feb 13, 2026 | Phase 5.2 | Super admin: pending_recruiters stat + recruiter user type | DONE |
| Feb 13, 2026 | Phase 5.2 | Frontend: recruiterService.ts (14 API methods) | DONE |
| Feb 13, 2026 | Phase 5.2 | Frontend: RecruiterDashboard (overview, candidates, pipeline, messages) | DONE |
| Feb 13, 2026 | Phase 5.2 | Frontend: "Corporate" signup category + recruiter fields | DONE |
| Feb 13, 2026 | Phase 5.2 | Frontend: App.tsx + Header.tsx recruiter routing | DONE |
| Feb 13, 2026 | Phase 5.2 | Seed script: 12 sample candidates | DONE |
| Feb 13, 2026 | Phase 5.2 | **PHASE 5.2 COMPLETED** - Corporate Recruiter features | DONE |
| | | | |

---

## Notes

- Each phase should be completed before moving to the next
- Mark tasks with [x] when completed
- Update the Progress Log after completing significant tasks
- Update us-status.md when user stories are completed

---

## Deployment Reminders

**IMPORTANT: Before deploying to production, update these settings:**

### 1. QR Code URLs (FRONTEND_URL)
**File:** `backend/app/core/config.py`
**Current:** `FRONTEND_URL: str = "http://localhost:3000"`
**Change to:** `FRONTEND_URL: str = "https://evnt.uz"`

QR codes contain URLs pointing to this domain. QR codes generated on localhost will only work locally.

**Quick command for Claude:** "Change FRONTEND_URL from localhost to evnt.uz for production deployment"

### 2. Seed Database
**Command:** `cd backend && python -m app.db.seed_all`

Seeds all required data: default university, CAU + Webster + WIUT (with admin accounts), super admin, tags, speakers.

| Account | Email | Password |
|---------|-------|----------|
| Super Admin | superadmin@evnt.uz | Superadmin@1234 |
| CAU Admin | admin@centralasian.uz | Admin@1234 |
| Webster Admin | admin@webster.edu | Admin@1234 |
| WIUT Admin | admin@wiut.uz | Admin@1234 |

### 3. Other Settings to Check
- `SECRET_KEY` - Generate new secure key for production
- `DATABASE_URL` - Point to production database
- `SMTP_*` - Verify email settings
- `BACKEND_CORS_ORIGINS` - Add production frontend URL
- `DEBUG` - Set to False
