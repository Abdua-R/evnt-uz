# User Account — Full Flow Testing Plan

**Date:** February 24, 2026
**Last tested:** March 8, 2026 — All sections completed (except 13 & 14: coming soon features)
**Scope:** Regular user (type: `user` / `student`) — all features accessible from signup through daily usage
**Based on:** us-iter3.md spec + us-status.md implementation status + actual frontend routes

---

## How to Use This Plan

- Test each section **in order** — the flow is sequential (you can't test profile editing without an account)
- Mark each item: **PASS**, **FAIL (describe bug)**, or **SKIP (not implemented)**
- Use a fresh incognito/private window to start from a clean state
- Test on both desktop and mobile (phone via `http://192.168.4.21:3000`)

---

## 1. GUEST EXPERIENCE (No Account)

> Ref: US-GUEST-001, US-NAV-001 to US-NAV-004

### 1.1 Landing Page
- [x] Home page (`/`) loads with hero section, event flow, ecosystem, "why choose", pipeline, trusted organizers, final CTA
- [x] All sections render without layout breaks
- [x] CTA buttons ("Get Started", "Sign Up") are visible and clickable
- [x] Footer shows with navigation links (About Us, Contact Us)

### 1.2 Browse Events Without Account
- [x] Navigate to All Events (`/allevents`) — events load and display
- [x] Each event card shows: title, date, location, short description, organizer
- [x] Clicking an event card opens Event Detail page
- [x] Event detail shows full info: description, date/time, location, map, speakers, agenda, ticket types, prizes
- [x] Share button works (copies link)

### 1.3 Search & Filter (Guest)
- [x] Search bar is visible — typing a keyword filters events
- [x] Filter options work: date range, event type, domain/field, price (free/paid), format (in-person/virtual/hybrid)
- [x] Multiple filters can be applied simultaneously
- [x] "Clear All" resets filters
- [x] Result count updates as filters change

### 1.4 Auth-Gated Actions (Guest)
- [x] Clicking "Register" on an event shows login prompt modal
- [x] Clicking Jobs, Connections, Engagement, My Tickets in nav shows login prompt
- [x] Login prompt has "Log In" and "Sign Up" buttons that navigate correctly
- [x] Guest cannot access `/profile`, `/connections`, `/myevents`, `/mytickets`, `/notifications`

### 1.5 Info Pages
- [x] About Us page loads and displays content
- [x] Contact Us page loads and form renders
- [x] Terms of Service page loads

---

## 2. REGISTRATION (US-AUTH-001, US-AUTH-002, US-AUTH-004)

### 2.1 Sign Up — Student (University)
- [x] Navigate to `/signup`
- [x] Form shows: First Name, Last Name, Email, Password, Confirm Password
- [x] User type selection visible: Student, Professional, Host/Organizer, Corporate categories
- [x] Select **Student** category
- [x] University dropdown appears — select a university (CAU, Webster, or WIUT)
- [x] "My university is not listed" option exists — selecting it shows text field for custom university name
- [x] Year of study dropdown shows: 1st Year through 6th Year, Master's, PhD
- [x] Major field is available
- [x] Terms of Use checkbox is required — form won't submit without it
- [x] Privacy Policy / GDPR consent checkbox required
- [x] Password validation: minimum 8 chars, mixed case, number
- [x] Confirm password must match
- [x] Submit → success message about verification email sent
- [x] **Email verification**: check email inbox for verification link
- [x] Clicking verification link opens `/verify-email` page and verifies account
- [x] Cannot login before email is verified (error message: "Please verify your email")
- [x] "Resend verification email" link works

### 2.2 Sign Up — Professional
- [x] Select **Professional** category
- [x] Form shows: Name, Email, Password fields
- [x] Company name field (optional)
- [x] Job title field (optional)
- [x] Industry dropdown or text field
- [x] Terms acceptance required
- [x] Submit and verify email → account created with `user_type: user`

### 2.3 Sign Up — Validation Errors
- [x] Empty required fields → show inline error messages
- [x] Invalid email format → error
- [x] Password too short → error
- [x] Passwords don't match → error
- [x] Already registered email → appropriate error message
- [x] Submitting with terms unchecked → error

---

## 3. LOGIN (US-AUTH-006)

### 3.1 Standard Login
- [x] Navigate to `/login`
- [x] Enter email + password → successful login
- [x] Redirected to `/allevents` (for regular user/student)
- [x] Header shows user avatar/name, notifications bell, profile icon
- [x] Sidebar shows: All Events, Jobs, Connections, Engagement, Achievements, My Tickets

### 3.2 Login Error States
- [x] Wrong password → error: "Invalid password" or similar (401)
- [x] Non-existent email → error: "Account not found" or similar (404)
- [x] Unverified email → error: "Please verify your email" (403) with resend option
- [x] Deactivated account → error message (403)

### 3.3 Google OAuth Login
- [x] "Sign in with Google" button visible
- [x] Clicking it opens Google OAuth flow
- [x] Successful Google auth → logged in, email auto-verified

### 3.4 Session Management
- [x] After login, refresh the page → stays logged in (token persisted)
- [x] Token refresh works silently (no forced logout during session)
- [x] Close browser, reopen → still logged in (within session duration)

---

## 4. PASSWORD RECOVERY (US-AUTH-007)

- [x] Click "Forgot password" on login page → navigates to `/forgot-password`
- [x] Enter registered email → success message about reset link sent
- [x] Enter non-registered email → appropriate error
- [x] Check email for reset link
- [x] Click reset link → opens `/reset-password` page
- [x] Enter new password (meets security criteria) → success
- [x] Login with new password works
- [x] Old password no longer works

---

## 5. ALL EVENTS PAGE (Logged In)

> Ref: US-NAV-001 to US-NAV-004, US-UNI-004

### 5.1 Event Feed
- [x] `/allevents` shows all public events
- [x] Events sorted by upcoming first (default)
- [x] Each card shows: title, date, location, type/domain tags, organizer, price indicator
- [x] Clicking a card navigates to event detail with correct eventId

### 5.2 Search
- [x] Search bar filters events by keyword (title, description, organizer)
- [x] Search updates results dynamically
- [x] Clearing search restores full list

### 5.3 Filters
- [x] Date range filter works
- [x] Event type filter (Hackathon, Workshop, Conference, etc.)
- [x] Domain/field filter (Technology, Business, etc.)
- [x] Price filter (Free / Paid / All)
- [x] Format filter (In-person / Virtual / Hybrid)
- [x] Active filters shown as removable chips
- [x] Multiple filters combine correctly
- [x] "Clear All Filters" button resets everything

---

## 6. EVENT DETAIL PAGE

> Ref: US-NAV-005 to US-NAV-008, US-HS-004

### 6.1 Event Information Display
- [x] Full event title, description (rich text)
- [x] Date/time displayed correctly
- [x] Location with interactive map (Leaflet)
- [x] Organizer info displayed with link
- [x] Event type and domain tags visible
- [x] Capacity and spots remaining shown (if applicable)

### 6.2 Ticket Information (US-NAV-005)
- [x] Ticket types displayed (Free, Standard, etc.)
- [x] Price shown for each tier
- [x] "Register" button visible and clickable

### 6.3 Speakers
- [x] Speaker section shows name, title, company, bio, photo
- [x] Multiple speakers displayed if applicable

### 6.4 Agenda/Schedule (US-NAV-008)
- [x] Agenda section shows sessions chronologically
- [x] Each session: time, title, speaker, location, type (session/break/keynote/etc.)

### 6.5 Event Registration
- [x] Click "Register" → confirmation modal/flow
- [x] For free events: immediate registration
- [x] For events with approval: status shows "Pending Approval"
- [x] Registration success: confirmation message
- [x] Event appears in "My Events" / Engagement page
- [x] Ticket generated and appears in "My Tickets"
- [x] If event is full: "Join Waitlist" option (if implemented)
- [x] If already registered: button changes to "Registered" / "Cancel Registration"

### 6.6 Subscribe / Notify Me (US-NAV-006)
- [x] "Notify Me" button visible for events user hasn't registered for
- [x] Clicking toggles subscription (visual feedback)
- [x] Unsubscribe works

### 6.7 Comments
- [x] Comments section visible on event detail
- [x] Can post a comment (text)
- [x] Comment appears immediately
- [x] Can delete own comment
- [x] Can see other users' comments

### 6.8 Share
- [x] Share button copies event link to clipboard
- [x] Confirmation toast/message shown

### 6.9 Report
- [x] Report button/option available on event
- [x] Report modal opens with reason selection
- [x] Submit report → confirmation

---

## 7. ENGAGEMENT / MY EVENTS (US-UNI-015)

> Route: `/myevents`

- [x] Shows events the user has registered for
- [x] Tabs or sections: Upcoming, Past
- [x] Each event shows: title, date, registration status
- [x] Clicking an event navigates to event detail
- [x] Cancel registration option works (for free events)
- [x] Cancelled registration removes event from list

---

## 8. MY TICKETS (US-QR-002)

> Route: `/mytickets`

- [x] Shows all tickets for registered events
- [x] Each ticket shows: event name, date, ticket type, QR code
- [x] QR code is visible and can be expanded
- [x] Download QR code as image works
- [x] Ticket verification URL in QR code is correct format: `/ticket/verify/{registration_id}`
- [x] Past event tickets still visible but distinguished

---

## 9. PROFILE (US-AUTH-008, US-AUTH-009)

### 9.1 Profile Hub (`/profile`)
- [x] Profile tools/hub page loads
- [x] Shows links to: My Profile, Settings, Devices, Achievements, Student Affiliation, etc.
- [x] Profile picture displayed
- [x] Quick info visible (name, email, user type)

### 9.2 My Profile (`/myprofile`)
- [x] Full profile page displays all info
- [x] Name, bio, university, major, year of study visible
- [x] Profile photo shown
- [x] Skills/interests displayed
- [x] Work experience section visible
- [x] Event participation history (events attended)
- [x] Badges/achievements section (if any)

### 9.3 Edit Profile (US-AUTH-008)
- [x] Can edit: first name, last name, bio, skills, interests
- [x] Can update profile photo (upload + crop)
- [x] Can add/remove portfolio links
- [x] Changes save successfully with confirmation
- [x] Refreshing page shows updated data

### 9.4 Work Experience (US-AUTH-009)
- [x] Can add work experience entry: company, title, start date, end date, description, location
- [x] Can mark as "Current" (no end date)
- [x] Can edit existing entries
- [x] Can delete entries
- [x] Entries sorted by date (most recent first)
- [x] Saved entries persist after refresh

### 9.5 View Other User's Profile (US-PROFILE-002)
- [x] Navigate to another user's profile via search or connections
- [x] Profile displays: name, photo, bio, university, interests, event activity
- [x] "Connect" button visible (if not already connected)
- [x] "Block" button/option available
- [x] "Report" option available
- [x] Blocked user cannot view your profile (test from other account)

---

## 10. SETTINGS (`/settings`)

### 10.1 Account Settings
- [x] Settings page loads with tabs/sections
- [x] Can change username (with cooldown/restriction if applicable)
- [x] Can change email (with verification flow)
- [x] Can change password (old password required)
- [x] Password change requires meeting security criteria

### 10.2 Privacy / Blocking (US-PROFILE-001)
- [x] Block user feature accessible from settings
- [x] Blocked users list visible
- [x] Can unblock users
- [x] Blocked users can't see your profile or send connection requests

### 10.3 Notification Preferences (US-COMM-002)
- [x] Navigate to notification preferences (`/notificationpreferences`)
- [x] Email notification toggles: events, connections, marketing
- [x] In-app notification toggles
- [x] Save preferences → confirmation
- [x] Preferences persist after refresh

### 10.4 Devices / Sessions
- [x] Navigate to devices page (`/devices`)
- [x] Shows active sessions: device type, browser, location, last active
- [x] Can terminate other sessions
- [x] Current session marked distinctly

---

## 11. CONNECTIONS & NETWORKING

> Ref: US-PROFILE-002, US-HS-014

### 11.1 Search People (`/searchpeople`)
- [x] Search by name works
- [x] Search by skills works (if implemented)
- [x] Results show: name, photo, university, user type
- [x] Clicking a result opens their profile

### 11.2 Send Connection Request
- [x] On another user's profile, click "Connect"
- [x] Connection request sent → button changes to "Pending"
- [x] Other user receives notification (in-app)
- [x] Cannot send duplicate request

### 11.3 Manage Connections (`/connections`)
- [x] Tabs: Connections, Pending, Suggestions (or similar)
- [x] Pending tab shows incoming requests
- [x] Can Accept or Decline incoming requests
- [x] Accepted connection moves to Connections tab
- [x] Can remove an existing connection
- [x] Connection count updates correctly

### 11.4 Blocked Users
- [x] Block a user from their profile
- [x] Confirmation dialog shown before blocking
- [x] Blocked user disappears from connections
- [x] Blocked user can't send you connection requests
- [x] Can unblock from Settings

---

## 12. NOTIFICATIONS (US-COMM-001)

> Route: `/notifications`

### 12.1 Notification Display
- [x] Notification page loads
- [x] Shows all notifications chronologically
- [x] Each notification: icon, message, timestamp
- [x] Unread notifications visually distinct (bold, dot, etc.)

### 12.2 Notification Types
- [x] Event registration confirmation notification
- [x] Connection request received
- [x] Connection request accepted
- [x] Event update/cancellation notification
- [x] Event reminder notification

### 12.3 Notification Actions
- [x] Clicking a notification navigates to relevant page (event detail, connections, etc.)
- [x] Mark as read (clicking or explicit action)
- [x] Bell icon in header shows unread count
- [x] Count updates when new notification arrives

---

## 13. JOBS PAGE — SKIP (Coming Soon)

> Route: `/jobs`
> **Status:** Feature not yet implemented — coming soon

- [ ] ~~Jobs page loads~~ SKIP
- [ ] ~~Job listings displayed (if any exist)~~ SKIP
- [ ] ~~Filter/search options (type, location, industry)~~ SKIP
- [ ] ~~Clicking a job shows details~~ SKIP
- [ ] ~~"Apply" or "Save" action works~~ SKIP
- [ ] ~~Saved jobs page (`/myjobs`) shows bookmarked jobs~~ SKIP

---

## 14. ACHIEVEMENTS (`/achievements`) — SKIP (Coming Soon)

> **Status:** Feature not yet implemented — coming soon

- [ ] ~~Achievements page loads~~ SKIP
- [ ] ~~Shows badges earned (event participation, competition results)~~ SKIP
- [ ] ~~Badge details: event name, type, date, organizer~~ SKIP
- [ ] ~~Competition results displayed with placement~~ SKIP
- [ ] ~~Empty state shown if no achievements yet~~ SKIP

---

## 15. STUDENT AFFILIATION (`/student_affiliation`)

- [x] Page loads showing current affiliation status
- [x] If not affiliated: can request affiliation to a university
- [x] University dropdown with available options
- [x] Submit request → pending status
- [x] If affiliated: shows university name with verified/pending badge
- [x] GPA field visible (self-reported as "Unverified" if manually entered)

---

## 16. PERSONAL QR CODE (US-QR-001)

- [x] "My QR Code" option accessible from profile
- [x] QR code modal displays
- [x] QR code contains profile URL
- [x] Download QR code as image works
- [x] Scanning QR code (from another phone) opens user profile

---

## 17. EXTERNAL LINKS & NAVIGATION

### 17.1 External Link Modal
- [x] Clicking an external link (in event detail, profiles, etc.) shows confirmation modal
- [x] Modal shows the URL being navigated to
- [x] "Continue" opens the link
- [x] "Cancel" stays on current page

### 17.2 Sidebar Navigation (Desktop)
- [x] All sidebar items navigate correctly: All Events, Jobs, Connections, Engagement, Achievements, My Tickets
- [x] Active item highlighted in red
- [x] Sidebar collapses to icons on smaller screens (< 900px)

### 17.3 Bottom Tab Bar (Mobile)
- [x] Bottom nav shows on mobile: All Events, Jobs, Connections, Profile
- [x] Each tab navigates correctly
- [x] Active tab highlighted
- [x] No overlap with page content

### 17.4 Header
- [x] Logo clickable → navigates to `/allevents` (for logged-in users)
- [x] Notifications bell icon with unread count
- [x] Profile/avatar clickable → navigates to profile
- [x] Navigation consistent across all pages

---

## 18. LOGOUT

- [x] Logout option accessible (from header or profile)
- [x] Clicking logout → redirected to home page (`/`)
- [x] Token cleared from localStorage
- [x] Cannot access protected pages after logout
- [x] Pressing back button doesn't return to authenticated pages

---

## 19. EDGE CASES & ERROR HANDLING

### 19.1 Network Errors
- [x] Turning off backend → frontend shows "Network error" message (not blank screen)
- [x] Slow API response → loading states shown (spinners, skeletons)

### 19.2 Invalid URLs
- [x] Navigating to `/nonexistent` → redirects to home (guest) or allevents (logged in)
- [x] `/eventdetail` without eventId → doesn't crash (shows "Event Not Found" page)
- [x] `/eventdetail?eventId=not-a-uuid` → no crash, no console errors, shows "Event Not Found"
- [x] `/eventdetail?eventId=00000000-0000-0000-0000-000000000000` → no crash, shows "Event Not Found"

### 19.3 Concurrent Sessions
- [x] Login on two browsers → both work
- [x] Logout on one doesn't force logout on other (unless session terminated from devices page)

### 19.4 Mobile Responsiveness
- [x] All pages render properly on phone-sized screen
- [x] No horizontal scroll
- [x] Touch targets large enough (44px minimum)
- [x] Forms usable on mobile keyboard
- [x] Modals don't overflow screen

---

## Bug Report Template

When you find a bug, note it in this format:

```
### BUG: [Short title]
- **Section:** [Which section above]
- **Steps to reproduce:**
  1. ...
  2. ...
- **Expected:** ...
- **Actual:** ...
- **Screenshot:** (if applicable)
- **Device:** Desktop / Mobile (which browser)
```

---

## Summary Checklist

| Section | Items | Status |
|---------|-------|--------|
| 1. Guest Experience | 16 | DONE |
| 2. Registration | 18 | DONE |
| 3. Login | 11 | DONE |
| 4. Password Recovery | 7 | DONE |
| 5. All Events | 13 | DONE |
| 6. Event Detail | 22 | DONE |
| 7. Engagement / My Events | 6 | DONE |
| 8. My Tickets | 5 | DONE |
| 9. Profile | 20 | DONE |
| 10. Settings | 13 | DONE |
| 11. Connections | 12 | DONE |
| 12. Notifications | 10 | DONE |
| 13. Jobs | 5 | SKIP (Coming Soon) |
| 14. Achievements | 4 | SKIP (Coming Soon) |
| 15. Student Affiliation | 5 | DONE |
| 16. Personal QR Code | 4 | DONE |
| 17. Navigation | 11 | DONE |
| 18. Logout | 5 | DONE |
| 19. Edge Cases | 10 | DONE |
| **TOTAL** | **197** | **188 done, 9 skipped (Coming Soon)** |
