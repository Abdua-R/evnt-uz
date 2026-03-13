# **Event Aggregator Platform \- Combined User Stories Specification**

## **Document Information**

**Version:** 3.0 **Date:** January 8, 2026 **Purpose:** Technical specification for IT development team **Scope:** Youth event aggregation platform connecting high schoolers, university students, professionals, educational institutions, and employers **GDPR Compliance:** https://gdpr.eu/compliance-checklist/

---

## **Platform Overview**

### **Core Value Proposition**

Event participation data signals interest and capability. The more events a user attends in a field, the stronger the signal of genuine interest. Combined with outcomes (competition wins, professor badges), this creates a rich candidate profile for employers.

### 

### **┌─────────────────────────────────────────────────────────────────────────────────┐**

### **│                           USER STORY QUICK INDEX                                                                                                                                    │**

### **└─────────────────────────────────────────────────────────────────────────────────┘**

### 

### **NAVIGATION & DISCOVERY (US-NAV)**

### **├── US-NAV-001: View All Events on Main Page**

### **├── US-NAV-002: Events Dropdown Navigation**

### **├── US-NAV-003: Filter Events**

### **├── US-NAV-004: Search Events**

### **├── US-NAV-005: View Ticket Information**

### **├── US-NAV-006: Subscribe to Event Notifications**

### **├── US-NAV-007: View Event Venue Map**

### **└── US-NAV-008: View Event Schedule/Agenda**

### 

### **AUTHENTICATION (US-AUTH)**

### **├── US-AUTH-001: User Registration with Terms**

### **├── US-AUTH-002: Student Registration (University)**

### **├── US-AUTH-003: Student Registration (High School)**

### **├── US-AUTH-004: Professional Registration**

### **├── US-AUTH-005: Individual Payment Option**

### **├── US-AUTH-006: User Login**

### **├── US-AUTH-007: Password Recovery**

### **├── US-AUTH-008: Edit Profile Information**

### **└── US-AUTH-009: Add Work Experience**

### 

### **PROFILE & PRIVACY (US-PROFILE)**

### **├── US-PROFILE-001: Profile Visibility Settings**

### **├── US-PROFILE-002: View Other User Profiles**

### **├── US-PROFILE-003: GPA Display and Verification**

### **├── US-PROFILE-004: View My Ranking Percentile**

### **└── US-PROFILE-005: Event Activity Score (Weighted)**

### 

### **HIGH SCHOOL STUDENT (US-HS)**

### **├── US-HS-001 to US-HS-002: Registration**

### **├── US-HS-003 to US-HS-004: Event Discovery**

### **├── US-HS-005 to US-HS-008: Event Registration**

### **├── US-HS-009 to US-HS-013: Event Attendance**

### **├── US-HS-014 to US-HS-015: Networking & Dashboard**

### **└── US-HS-016 to US-HS-017: University Advertising**

### 

### **UNIVERSITY STUDENT (US-UNI)**

### **├── US-UNI-001 to US-UNI-003: Registration**

### **├── US-UNI-004 to US-UNI-005: Event Discovery**

### **├── US-UNI-006 to US-UNI-008: Ticket Privileges**

### **├── US-UNI-009: Professor Badges**

### **├── US-UNI-010 to US-UNI-014: Employer Interaction**

### **└── US-UNI-015: Dashboard**

### 

### **PROFESSIONAL (US-PRO)**

### **├── US-PRO-001: Registration**

### **├── US-PRO-002: Browse Public Events**

### **├── US-PRO-003: Register for Events**

### **└── US-PRO-004: Profile Management**

### 

### **PRIVATE SCHOOL ADMIN (US-SCH)**

### **├── US-SCH-001 to US-SCH-002: Setup**

### **├── US-SCH-003 to US-SCH-005: Student Management**

### **├── US-SCH-006 to US-SCH-009: Event Management**

### **└── US-SCH-010 to US-SCH-011: Analytics**

### 

### **STUDENT ADMIN (US-SADM)**

### **├── US-SADM-001: Role Assignment**

### **├── US-SADM-002: Expanded Event View**

### **├── US-SADM-003 to US-SADM-006: Event Creation**

### **├── US-SADM-007 to US-SADM-012: Event Management**

### **└── US-SADM-013: Communication**

### 

### **PROFESSOR (US-PROF)**

### **├── US-PROF-001: SSO Login**

### **├── US-PROF-002 to US-PROF-004: Event Access/Creation**

### **└── US-PROF-005 to US-PROF-008: Badge System**

### 

### **UNIVERSITY STAFF (US-STAFF)**

### **├── US-STAFF-001 to US-STAFF-004: Access & Creation**

### **├── US-STAFF-005 to US-STAFF-008: Analytics & BI**

### **└── US-STAFF-009 to US-STAFF-013: Admin Functions**

### 

### **UNIVERSITY SUPER ADMIN (US-ADMIN)**

### **├── US-ADMIN-001 to US-ADMIN-002: User Management**

### **├── US-ADMIN-003 to US-ADMIN-005: Configuration**

### **└── US-ADMIN-006 to US-ADMIN-009: Analytics & Compliance**

### 

### **CORPORATE RECRUITER (US-CORP)**

### **├── US-CORP-001 to US-CORP-003: Account Setup**

### **├── US-CORP-004 to US-CORP-008: Candidate Discovery**

### **├── US-CORP-009 to US-CORP-010: AI Recommendations**

### **├── US-CORP-011 to US-CORP-014: ATS & Communication**

### **├── US-CORP-015 to US-CORP-017: Job Posting**

### **├── US-CORP-018 to US-CORP-019: Events & Sponsorship**

### **└── US-CORP-020 to US-CORP-022: Analytics**

### 

### **EVENT ORGANIZER (US-ORG)**

### **├── US-ORG-001: Registration**

### **├── US-ORG-002 to US-ORG-007: Event Creation**

### **├── US-ORG-008 to US-ORG-009: Speaker Management**

### **├── US-ORG-010 to US-ORG-013: Event Management**

### **└── US-ORG-014: Analytics**

### 

### **SPEAKER (US-SPK)**

### **├── US-SPK-001: Registration**

### **├── US-SPK-002 to US-SPK-004: Dashboard & Scheduling**

### **└── US-SPK-005 to US-SPK-007: Logistics & Meetings**

### 

### **ALUMNI (US-ALUM)**

### **├── US-ALUM-001 to US-ALUM-002: Registration & Profile**

### **└── US-ALUM-003 to US-ALUM-004: Event Access**

### 

### **GUEST (US-GUEST)**

### **├── US-GUEST-001: Browse Without Account**

### **└── US-GUEST-002: Create Account**

### 

### **UNIVERSITY ADVERTISING (US-UNI-ADV)**

### **├── US-UNI-ADV-001: Access Advertising**

### **├── US-UNI-ADV-002: Create Campaign**

### **├── US-UNI-ADV-003: Ad Review**

### **├── US-UNI-ADV-004: Track Performance**

### **├── US-UNI-ADV-005: Receive Leads**

### **└── US-UNI-ADV-006: Manage Budget**

### 

### **COMMUNICATION (US-COMM)**

### **├── US-COMM-001: In-App Notifications**

### **└── US-COMM-002: Notification Preferences**

### 

### **QR CODE (US-QR)**

### **├── US-QR-001: Generate Personal QR**

### **├── US-QR-002: Event Ticket QR**

### **└── US-QR-003: Scan QR for Networking**

### 

### **User Types Summary**

| Role | Category | Access Model |
| ----- | ----- | ----- |
| High School Student | Consumer | Freemium (Individual payment if school not subscribed) |
| University Student | Consumer | Freemium (Individual payment if university not subscribed) |
| Professional (Unaffiliated) | Consumer | Free (Public events only) |
| Private School Admin | Institution | B2B SaaS |
| Student Admin (Org Leader) | University User | Via University Subscription |
| Professor | University User | Via University Subscription |
| University Staff | University User | Via University Subscription |
| University Super Admin | Institution | B2B SaaS |
| Corporate Recruiter | Employer | B2B SaaS |
| Event Organizer | Organizer | B2B SaaS or Per-Event |
| Speaker/Expert | Event Participant | Via Event Registration |
| Alumni | Consumer | Freemium (Limited) |
| Guest | Consumer | Free (View Only) |

### **Event Types (Expandable)**

The platform supports an expandable list of event types. Initial types include:

* Hackathon  
* Olympiad  
* Competition  
* Challenge  
* Workshop  
* Forum  
* Conference  
* Career Fair  
* Meetup  
* Panel Discussion  
* Speed Networking  
* Webinar  
* Masterclass  
* Bootcamp  
* *\[Custom types can be added by platform admin\]*

### **Domain/Field Categories (Expandable)**

Initial domains include:

* Technology  
* Business  
* Finance  
* Consulting  
* Science  
* Engineering  
* Arts  
* Social Sciences  
* Law  
* Medicine  
* Marketing  
* Human Resources  
* *\[Custom domains can be added by platform admin\]*

---

## **Event Classification System**

All events must be tagged with:

**Target Level:**

* High School  
* University  
* Professional  
* Open (All Levels)

**Target Audience (for institutional events):**

* Students  
* Professors  
* Staff  
* Corporate  
* Combinations thereof

**Visibility:**

* Public (visible to all users including guests and professionals)  
* Internal (visible only to institution members based on audience tags)  
* Private/Invite-Only (specific people invited by organizer)

**Organizer Type:**

* University  
* Private School  
* Corporation  
* Student Organization  
* Independent Organizer  
* *\[Expandable\]*

**Field/Domain:** *(Expandable list \- see above)*

**Event Type:** *(Expandable list \- see above)*

---

## **Event Visibility Matrix**

| User Role | Public Events | HS Internal | Uni Student Internal | Uni Professor Internal | Uni Staff Internal | Private/Invite |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| High School Student | Yes | Yes (own school) | No | No | No | If invited |
| University Student | Yes | No | Yes | No | No | If invited |
| Professional | Yes | No | No | No | No | If invited |
| Student Admin | Yes | No | Yes | Yes | No | If invited |
| Professor | Yes | No | Yes | Yes | Yes | If invited |
| University Staff | Yes | No | Yes | Yes | Yes | If invited |
| Alumni | Yes | No | No | No | No | If invited |
| Corporate Recruiter | Yes | No | No | No | No | If invited |
| Guest | Yes | No | No | No | No | No |

---

## **Event Creation Permission Matrix**

| User Role | For High Schoolers | For Uni Students | For Professors | For Staff | For Corporate | For Public/Professionals |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| High School Student | No | No | No | No | No | No |
| Private School Admin | Yes (own school) | No | No | No | No | Yes |
| University Student | No | No | No | No | No | No |
| Student Admin | No | Yes | Yes | No | No | Yes |
| Professor | No | Yes | Yes | Yes | No | Yes |
| University Staff | No | Yes | Yes | Yes | No | Yes |
| Corporate Recruiter | Yes (public only) | Yes (public only) | No | No | Yes | Yes |
| Event Organizer | Yes | Yes | No | No | Yes | Yes |

---

## **Competition Outcome Levels**

Standardized outcome levels (expandable by platform admin):

* 1st Place (Winner)  
* 2nd Place (Runner-up)  
* 3rd Place  
* Finalist  
* Semi-finalist  
* Quarter-finalist  
* Honorable Mention  
* Participant  
* *\[Custom levels can be added\]*

---

## **1\. MAIN PAGE & NAVIGATION (All Users)**

### **1.1 View All Events**

**US-NAV-001: View All Events on Main Page** As a visitor, I want to see a list of all upcoming public events on the main page, so that I can browse and find events that interest me.

Acceptance Criteria:

* Main page displays all planned public events  
* Events are categorized by type and domain  
* Each event shows basic information: name, date, location, short description, organizer logo  
* Clicking on an event navigates to its detailed page  
* Default sort: upcoming events first  
* Pagination or infinite scroll for large result sets  
* Filter options visible (see US-NAV-003)

**US-NAV-002: Events Dropdown Navigation** As a visitor, I want to access a dropdown menu in the header showing event categories, so that I can quickly navigate to events by type.

Acceptance Criteria:

* Header contains "Events" dropdown  
* Dropdown organized by: Event type (Hackathons, Competitions, Workshops, etc.), Domain/Field (Technology, Business, etc.), Featured events  
* Clicking a category filters the main event list  
* "View All Events" option at bottom

**US-NAV-003: Filter Events** As a visitor, I want to filter events by multiple criteria, so that I find relevant opportunities quickly.

Acceptance Criteria:

* Filter options: Date range (Today, This Week, This Month, Custom), Event type (expandable list), Field/Domain (expandable list), Price (Free, Paid, All), Format (In-person, Virtual, Hybrid), Location/Region (for in-person events), Target level (High School, University, Professional, Open), Organizer type  
* Multiple filters applied simultaneously  
* Active filters shown as removable chips  
* "Clear All Filters" button  
* Result count updates dynamically  
* Filter state preserved in URL for sharing

**US-NAV-004: Search Events** As a visitor, I want to search for events by keyword, so that I can find specific events.

Acceptance Criteria:

* Search bar prominently placed in header  
* Search queries: event title, description, organizer name, tags, speaker names  
* Real-time search suggestions  
* Search results ranked by relevance  
* Search combined with filters  
* Recent searches saved  
* "No results" state with suggestions

**US-NAV-005: View Ticket Information** As a visitor, I want to click on "Tickets" and see all ticket types for an event, so that I understand pricing and privileges before registering.

Acceptance Criteria:

* Tickets page/section shows all ticket categories for selected event  
* Ticket types may include: Free, Standard, Premium, VIP, Speaker(invite link) (varies by event)  
* Each ticket type displays privileges clearly  
* Pricing shown (with early bird if applicable)  
* "Register" call-to-action button visible  
* Comparison table for multiple ticket types

**US-NAV-006: Subscribe to Event Notifications** As a visitor, I want to subscribe to notifications about new events in my areas of interest, so that I receive alerts when relevant events are added.

Acceptance Criteria:

* "Subscribe" button opens subscription form  
* Form collects: Email address (validated), Interests/domains selection, Event types of interest, Frequency preference (immediate, weekly digest)  
* Confirmation message after successful subscription  
* User receives in-app notifications (not email by default \- see note on paid emails)  
* Unsubscribe option included

**US-NAV-007: View Event Venue Map** As a visitor, I want to view a map of the event venue, so that I can familiarize myself with the location.

Acceptance Criteria:

* "Map" or "Venue" link on event detail page  
* Map is interactive (zoom, pan)  
* Key locations marked: Main halls, Networking areas, VIP zones, Registration desk, Food areas, Restrooms  
* Downloadable PDF option  
* Directions integration (Google Maps, etc.)

**US-NAV-008: View Event Schedule/Agenda** As a visitor, I want to view the event schedule, so that I can plan my attendance.

Acceptance Criteria:

* Schedule/Agenda tab on event detail page  
* Sessions displayed chronologically  
* Each session shows: Time, Duration, Title, Speaker(s), Location/Room, Session type  
* Filter by: Day (for multi-day events), Track/Category, Speaker  
* Add to personal calendar option  
* Printable schedule

---

## **2\. REGISTRATION & AUTHENTICATION**

### **2.1 User Registration**

**US-AUTH-001: User Registration with Terms Acceptance** As a visitor, I want to register on the platform, so that I can access event features and networking.

Acceptance Criteria:

* Registration form includes: Full name (First, Last) \- Required, Email address \- Required, validated, Phone number \- Optional, with country code selector, Password \- Required, meets security criteria (min 8 chars, mixed case, number), Confirm password \- Required, must match, Profile photo \- Optional  
* User type selection: High School Student, University Student, Professional, Other  
* Based on user type, additional fields shown (see type-specific stories)  
* **Terms of Use checkbox \- Required (different terms per user type)**  
* **Privacy Policy / GDPR consent checkbox \- Required**  
* GDPR link: https://gdpr.eu/compliance-checklist/  
* Email verification sent after registration  
* User cannot access full features until email is verified

**US-AUTH-002: Student Registration (University)** As a university student, I want to register and link my university account, so that my academic data is verified.

Acceptance Criteria:

* Option 1: **SSO Login** \- Redirects to university SSO, auto-populates data from LMS, data shown as "Verified by \[University\]"  
* Option 2: **Manual Registration** \- Enter university name, Student email (.edu), Major/Program, Year of study, Data shown as **"Unverified by University"** until verified  
* For manual registration: Student can request verification, University admin can verify student  
* Terms of Use for Students displayed and required

**US-AUTH-003: Student Registration (High School)** As a high school student, I want to register and link my school, so that I can access events.

Acceptance Criteria:

* Option 1: **School Code** \- Enter school code provided by school admin, School name displayed for confirmation  
* Option 2: **Manual Registration** \- Enter school name manually, Data shown as **"Unverified"**  
* For students under 16: Parental consent workflow required  
* Terms of Use for High School Students displayed and required

**US-AUTH-004: Professional Registration** As a professional not affiliated with any institution, I want to register, so that I can access public events.

Acceptance Criteria:

* Registration form includes: Full name, Email, Password, Company name (optional), Job title (optional), Industry (dropdown or custom), Work experience (optional, see US-PROF-015)  
* Access limited to public events only  
* Terms of Use for Professionals displayed and required  
* No institutional verification required

**US-AUTH-005: Individual Payment Option** As a student whose institution has not subscribed to the platform, I want to pay individually, so that I can access premium features.

Acceptance Criteria:

* If user's institution not subscribed: Message displayed: "Your institution is not currently subscribed. You can access basic features for free or upgrade to premium."  
* Premium features unlocked with individual payment: Full event access, Employer visibility, Enhanced profile  
* Payment options: Monthly subscription, Annual subscription, Pay-per-feature  
* Clear pricing displayed  
* Payment confirmation and receipt

**US-AUTH-006: User Login** As a registered user, I want to log in to my account, so that I can access my personal dashboard.

Acceptance Criteria:

* Login options: Email \+ Password, University SSO (if available), Social login (optional: Google, LinkedIn)  
* "Forgot password" link available  
* Successful login redirects to personal dashboard  
* Invalid credentials show appropriate error message  
* Session management with timeout  
* "Remember me" option  
* Two-factor authentication option (optional)

**US-AUTH-007: Password Recovery** As a registered user, I want to recover my password if I forget it, so that I can regain access to my account.

Acceptance Criteria:

* "Forgot password" link on login page  
* User enters email address  
* Password reset link sent (valid for 24 hours)  
* User can set new password meeting security criteria  
* Confirmation of successful reset  
* Old sessions invalidated

**US-AUTH-008: Edit Profile Information** As a registered user, I want to edit my profile information, so that I can keep my data up to date.

Acceptance Criteria:

* User can access profile settings from dashboard  
* Editable fields: Name, Phone, Profile photo, Bio, Interests, Skills, Work experience, Portfolio links  
* Non-editable fields: Email (requires verification process to change), Verified academic data (managed by institution)  
* Changes saved with confirmation  
* Profile photo can be updated or removed  
* Preview how profile appears to others

**US-AUTH-009: Add Work Experience** As a user, I want to add my work experience to my profile, so that employers and others can see my professional background.

Acceptance Criteria:

* Work experience section in profile  
* Add multiple positions with: Company name, Job title, Start date, End date (or "Current"), Description (optional), Location  
* Edit or delete entries  
* Sort by date (most recent first)  
* LinkedIn import option (optional)  
* Visible to profile viewers based on privacy settings

---

## **3\. PROFILE & PRIVACY**

**US-PROFILE-001: Profile Visibility Settings** As a user, I want to control who can see my profile, so that I manage my privacy.

Acceptance Criteria:

* Privacy settings section  
* Profile visibility options: **Public** \- Anyone can view (including other students, professionals, employers), **Limited** \- Only registered users can view, **Employers Only** \- Only verified employers can view, **Private** \- Only visible to self and platform admins  
* Granular controls for specific sections: Basic info, Event activity, Competition results, Academic data, Work experience, Contact information  
* Preview feature: "See how your profile looks to others"  
* Changes take effect immediately

**US-PROFILE-002: View Other User Profiles** As a user, I want to view other users' profiles (if their settings allow), so that I can network and learn about them.

Acceptance Criteria:

* Search for users by name  
* View profiles that are set to Public or Limited (for registered users)  
* Profile displays: Name, Photo, Bio, University/School (with verification badge if verified), Interests, Event activity summary, Competition outcomes, Badges, Work experience (if shared)  
* "Connect" or "Message" option (based on event context)  
* Report inappropriate profile option

**US-PROFILE-003: GPA Display and Verification** As a university student, I want my GPA to be accurately displayed and verified, so that employers see trusted academic data.

Acceptance Criteria:

* GPA handling hierarchy: **Option 1:** Automatically synced from LMS (if available) \- shown as "Verified via LMS", **Option 2:** If LMS unavailable, confirmed by university admin once, then tracked via LMS \- shown as "Verified by University", **Option 3:** If LMS continuously unavailable, university confirms each time student or employer requests \- shown as "Verified by University on \[date\]"  
* Student can choose to hide GPA from profile  
* Employers see verification status alongside GPA  
* Manual entry by student shown as "Self-reported (Unverified)"

**US-PROFILE-004: View My Ranking Percentile** As a student, I want to see my ranking percentile based on my activity and achievements, so that I understand how I compare to peers and what employers see.

Acceptance Criteria:

* Dashboard shows "Your Ranking" section  
* Ranking displayed as percentile: e.g., "Top 15% in Technology events", "Top 8% overall"  
* Breakdown by: Overall ranking, Ranking per domain/field, Ranking for competition outcomes  
* Explanation of how ranking is calculated  
* Ranking visible to employers (if privacy settings allow)  
* Updated weekly or after significant activity

**US-PROFILE-005: Event Activity Score (Weighted by Sector)** As a student, I want my event activity to be weighted fairly across different sectors, so that my engagement is accurately represented regardless of sector size.

Acceptance Criteria:

* Activity score calculated using **relative weighting by sector**  
* Methodology: Each sector has different event volume (e.g., IT has 10 events, Economics has 100), Score based on standard deviations within each sector, A student who attends 8/10 IT events is weighted comparably to one who attends 80/100 Economics events  
* Score displayed as: Raw count (events attended), Relative score (percentile within sector), Overall engagement score  
* Explanation available: "How is this calculated?"  
* Weights not pre-assigned \- calibrated after launch based on data (see Note)

**Note on AI Weights:** Specific weights for the AI matching algorithm will be determined post-launch based on real usage data. The system will collect data, and weights will be calibrated accordingly.

---

## **4\. HIGH SCHOOL STUDENT**

### **4.1 Registration & Onboarding**

**US-HS-001: School-Based Registration** As a high school student whose school is on the platform, I want to register using my school's invitation or code, so that my identity is verified.

Acceptance Criteria:

* Registration options: Invitation link from school admin, School code entry  
* Student enters: Name, Email, Password, Grade level  
* Terms of Use (High School Student version) acceptance required  
* If under 16: Parental consent workflow triggered  
* Upon completion: Account linked to school, Status: "Verified by School"  
* If school not on platform: Manual registration with "Unverified" status

**US-HS-002: Individual Registration (No School on Platform)** As a high school student whose school is not on the platform, I want to register individually, so that I can still discover and attend events.

Acceptance Criteria:

* Student selects "My school is not listed"  
* Manual entry: Name, Email, Password, School name (unverified), Grade level  
* Terms of Use acceptance required  
* Parental consent if under 16  
* Account created with "Unverified School" status  
* Prompt to invite school to platform  
* Option for individual premium payment (US-AUTH-005)

### **4.2 Event Discovery**

**US-HS-003: Browse Available Events** As a high school student, I want to browse all events I have access to, so that I can discover opportunities.

Acceptance Criteria:

* Event feed shows: All public events, Internal events from my school (if school on platform), Events tagged for "High School" or "Open" levels  
* Does NOT show: University-only internal events, Corporate-only events (unless public)  
* Events display: Title, Date, Location, Type, Organizer, Price indicator  
* Filter and search options (per US-NAV-003, US-NAV-004)

**US-HS-004: View Event Details** As a high school student, I want to view full details of an event, so that I can decide whether to register.

Acceptance Criteria:

* Event detail page includes: Title, Description (rich text), Date/Time with timezone, Location with map or virtual platform info, Organizer information, Event type and domain tags, Ticket types and pricing, Capacity and spots remaining, Registration deadline, Agenda/Schedule, Speakers/Judges, Prizes (for competitions), Requirements/Prerequisites, Media gallery, FAQ  
* "Register" button (primary CTA)  
* "Save to Favorites" option  
* "Share" option

### **4.3 Event Registration**

**US-HS-005: Register for Free Event** As a high school student, I want to register for a free event, so that I can secure my spot.

Acceptance Criteria:

* Click "Register" on free event  
* Select ticket type (if multiple free tiers)  
* Confirmation modal with event summary  
* "Confirm Registration" button  
* Success message with: View ticket (QR code), Add to calendar, Share options  
* In-app notification confirming registration  
* Event added to "My Events"  
* If full: Option to join waitlist

**US-HS-006: Register for Paid Event** As a high school student, I want to pay for and register for a paid event, so that I can attend premium events.

Acceptance Criteria:

* Click "Register" on paid event  
* Select ticket type (Standard, Networking, VIP, etc.)  
* Payment summary: Ticket price, Platform fee, Discounts (early bird, student), Total  
* Discount code field  
* Payment methods: Credit/Debit card, PayPal, Regional options  
* For under-18: Parental payment acknowledgment  
* On success: Confirmation with QR code, Receipt, Event added to "My Events"  
* On failure: Clear error, Retry option  
* Refund policy displayed

**US-HS-007: Join Waitlist** As a high school student, I want to join a waitlist for full events, so that I can attend if spots open.

Acceptance Criteria:

* "Join Waitlist" button when event at capacity  
* Confirmation of waitlist position  
* Notification when spot available (24-hour window to confirm)  
* If not confirmed, spot goes to next person  
* Option to leave waitlist

**US-HS-008: Cancel Registration** As a high school student, I want to cancel my registration, so that I can free my spot if plans change.

Acceptance Criteria:

* Cancel option in "My Events"  
* For free events: Immediate cancellation  
* For paid events: Refund policy displayed, Refund processed per policy  
* Spot released to waitlist  
* Confirmation notification

### **4.4 Event Attendance**

**US-HS-009: View Event Ticket (QR Code)** As a registered high school student, I want to access my event ticket with QR code, so that I can check in.

Acceptance Criteria:

* Ticket in "My Events" section  
* QR code displayed prominently  
* Ticket shows: Event name, Date/Time, Location, Attendee name, Ticket type, Ticket number  
* Add to mobile wallet option  
* Downloadable/printable  
* Works offline once loaded

**US-HS-010: Check In at Event** As a high school student, I want to check in using my QR code, so that my attendance is recorded.

Acceptance Criteria:

* Present QR code at event  
* Organizer scans, system validates  
* Marked as "Attended"  
* Attendance recorded in activity history  
* Used for competition outcome eligibility  
* Manual check-in available if QR fails

**US-HS-011: Record Competition Outcome** As a high school student who participated in a competition, I want my results recorded, so that my achievements are visible.

Acceptance Criteria:

* Organizer records outcomes after competition  
* Outcome levels: 1st Place, 2nd Place, 3rd Place, Finalist, Semi-finalist, Quarter-finalist, Honorable Mention, Participant  
* Student notified when outcome recorded  
* Outcome displayed on profile with: Competition name, Date, Organizer, Placement, Verification badge  
* **Badges awarded based on organizer settings** (see US-HS-012)  
* Visible to employers and other users (per privacy settings)  
* Student cannot edit outcomes

**US-HS-012: Receive Event Participation Badge** As a high school student, I want to receive badges for competition achievements, so that my accomplishments are recognized.

Acceptance Criteria:

* Event organizers can configure badge awards: Number of badges to award, Badge weight/prestige level, Criteria (1st place only, top 3, finalists, etc.)  
* Badges automatically awarded based on recorded outcomes  
* Badge displayed on profile with: Event name, Badge type/level, Date, Organizer verification  
* Multiple badges can be earned  
* Badge weight affects AI matching algorithm

**US-HS-013: Rate and Review Event** As a high school student who attended an event, I want to rate and review it, so that I can share feedback.

Acceptance Criteria:

* Review prompt after event (in-app notification)  
* Rating: 1-5 stars  
* Written review: optional  
* Submit within 14 days  
* Reviews visible on organizer profile  
* Anonymous option  
* Organizer can respond

### **4.5 Networking (Event-Specific)**

**US-HS-014: Scan QR Code for Networking** As a high school student at an event, I want to scan another attendee's QR code, so that I can connect with them.

Acceptance Criteria:

* QR scanner in app  
* Scanning shows attendee's limited profile: Name, School, Interests  
* Option to: Start text chat, Save contact  
* Contact saved to networking list  
* Chat history stored  
* Feature available based on ticket type

**US-HS-015: View My Activity Dashboard** As a high school student, I want to see my activity dashboard, so that I understand my engagement.

Acceptance Criteria:

* Dashboard shows: Events attended (total, by category), Upcoming events, Competition outcomes, Badges earned, Ranking percentile (overall and by sector), Profile completion percentage  
* Activity trend over time  
* Tips to improve ranking

### **4.6 University Advertising**

**US-HS-016: View University Advertisements** As a high school student, I want to see relevant university advertisements, so that I learn about educational opportunities.

Acceptance Criteria:

* University ads in designated spaces: Banners, Sponsored sections, Between event listings  
* Ads relevant to interests (if consent given)  
* Clear "Sponsored" label  
* Click leads to university info or event  
* "Not interested" option to hide specific ad  
* Frequency capping

**US-HS-017: Express Interest in University** As a high school student, I want to express interest in a university, so that I can receive more information.

Acceptance Criteria:

* "I'm Interested" button on university ads/profiles  
* Interest shared with university (if visibility enabled)  
* Confirmation message  
* Manage interests in settings  
* Option to withdraw interest

---

## **5\. UNIVERSITY STUDENT**

### **5.1 Registration & Onboarding**

**US-UNI-001: University SSO Login** As a university student, I want to log in using my university SSO, so that my identity is automatically verified.

Acceptance Criteria:

* Select university from list  
* Redirect to university SSO  
* Upon success: Profile created/updated from LMS, Data synced (name, email, major, year, courses, GPA), "Verified by \[University\]" status  
* Redirected to dashboard  
* Terms of Use (University Student version) on first login

**US-UNI-002: Manual Registration (Without SSO)** As a university student whose university doesn't have SSO integration, I want to register manually, so that I can access the platform.

Acceptance Criteria:

* Manual registration with: University name, Student email (.edu preferred), Major/Program, Year of study  
* Terms of Use acceptance required  
* Account created with **"Unverified by University"** status  
* Can request verification from university admin  
* Upon verification: Status changes to "Verified"  
* Option for individual premium payment if university not subscribed

**US-UNI-003: Complete Profile** As a university student, I want to complete my profile, so that I'm matched with opportunities.

Acceptance Criteria:

* Auto-populated from LMS (if SSO): Name, University, Major, Year, GPA  
* Student-editable: Photo, Bio, Skills, Interests, Career goals, Resume upload, Portfolio links, Work experience, Employment preferences  
* Profile completion percentage shown  
* Tips for improving profile

### **5.2 Event Discovery**

**US-UNI-004: Browse All Accessible Events** As a university student, I want to see all events I can access, so that I discover opportunities.

Acceptance Criteria:

* Event feed shows: All public events (including for professionals), Internal university events tagged for "Students"  
* Does NOT show: Professor-only internal events, Staff-only internal events, Other universities' internal events  
* Filter by: Event type, Domain, Date, Price, Format, Organizer type  
* Clear tagging: "University Event" vs "Public Event"

**US-UNI-005: View Sessions and Schedule** As a university student registered for an event, I want to view all sessions, so that I can plan my attendance.

Acceptance Criteria:

* Sessions displayed chronologically  
* Filter options: Upcoming only (default), All sessions (past/upcoming distinguished)  
* Session details: Time, Location, Speaker, Topic, Capacity  
* Add individual sessions to personal calendar  
* For multi-track events: Track filtering

### **5.3 Event Registration & Attendance**

All registration stories from High School (US-HS-005 through US-HS-013) apply with identical acceptance criteria.

### **5.4 Ticket Tiers and Privileges**

**US-UNI-006: Standard Ticket Privileges** As a university student with a Standard ticket, I want to access basic event features, so that I can participate in sessions.

Acceptance Criteria:

* View all sessions and panel discussions  
* Check in and attendance tracking  
* Basic networking via QR scan (text chat only)  
* No meeting scheduling with speakers  
* No VIP zone access

**US-UNI-007: Networking Ticket Privileges** As a university student with a Networking ticket, I want to schedule meetings and join networking sessions, so that I can maximize connections.

Acceptance Criteria:

* All Standard ticket features plus:  
* Schedule meetings with other participants: Search by name or badge ID, Select date, Select available networking space, Send meeting request, Invitee confirms/declines, Confirmed meetings in calendar  
* Join Speed Networking sessions  
* Join group discussions  
* Register for networking panels (capacity-limited)

**US-UNI-008: VIP Ticket Privileges** As a university student with a VIP ticket, I want to book meetings with speakers and access exclusive areas, so that I get premium value.

Acceptance Criteria:

* All Networking ticket features plus:  
* Book personal meetings with speakers: View available speaker slots, Book one slot per speaker, Speaker confirms meeting, Meeting added to both calendars  
* Access VIP zones (verified via QR)  
* Access closed/exclusive sessions  
* Priority support channel  
* VIP badge displayed on profile during event

### **5.5 Professor Badges**

**US-UNI-009: Receive Best Student Badge** As a university student, I want to receive recognition badges from professors, so that my academic excellence is verified.

Acceptance Criteria:

* Professor awards badge at end of course  
* **Badge criteria: Top 1% of students only**  
* Badge type: "Best Student Overall" (single criteria)  
* Number of badges calculated based on class size (e.g., class of 200 \= 2 badges max)  
* Student notified when badge awarded  
* Badge on profile: Course name, Professor name, University, Date, Professor's note (optional)  
* Badge visible to employers  
* Student cannot edit or remove badge

### **5.6 Employer Interaction**

**US-UNI-010: Employer Visibility Settings** As a university student, I want to control whether employers can discover me, so that I manage my job search.

Acceptance Criteria:

* Master toggle: "Allow employers to discover my profile"  
* Granular controls: Event activity, Academic info, Competition results, Allow messages, Appear in AI recommendations  
* "What employers see" preview

**US-UNI-011: Receive Messages from Employers** As a university student, I want to receive messages from employers, so that I explore opportunities.

Acceptance Criteria:

* Inbox in navigation  
* New message notification (in-app)  
* Message shows: Company, Recruiter, Subject, Content, Date  
* Reply within platform  
* Conversation threading  
* Block company option  
* Report inappropriate message

**US-UNI-012: Respond to Interview Requests** As a university student, I want to respond to interview requests, so that I advance in recruitment.

Acceptance Criteria:

* Interview requests as special message type  
* Request includes: Company, Role, Format, Proposed times  
* Response options: Accept (select slot), Decline, Propose alternatives  
* Confirmed interview: Added to calendar, Reminders set  
* Reschedule option

**US-UNI-013: View and Apply to Job Listings** As a university student, I want to browse job listings and apply, so that I find employment.

Acceptance Criteria:

* Job board in navigation  
* Listings show: Title, Company, Location, Type, Posted date, Deadline  
* Filter by: Type, Location, Industry, Posted date  
* Search by keyword  
* Job detail page with full description  
* "Apply" button: Apply via platform (submit profile/resume), OR Apply via external link  
* Save jobs to favorites  
* Track application status  
* "Recommended Jobs" based on profile

**US-UNI-014: Receive Job Proposals from Employers** As a university student, I want to receive job proposals from employers, so that I'm aware of opportunities.

Acceptance Criteria:

* Employers can "Propose to Apply" for a job  
* Student receives notification: "Company X invites you to apply for \[Position\]"  
* Proposal includes: Job details, Why you're a match, Apply button  
* Student can: View job and apply, Decline proposal, Save for later  
* Proposal does not guarantee interview

### **5.7 Profile & Dashboard**

**US-UNI-015: View Personal Activity Dashboard** As a university student, I want to see my activity dashboard, so that I understand my engagement.

Acceptance Criteria:

* Dashboard shows: Events attended (total, by category), Upcoming events, Competition outcomes, Badges (professor \+ event), Ranking percentile (overall and by sector), Profile views by employers (if enabled), Messages received, Job applications status, Profile completion  
* Activity trend charts  
* Comparison to peers (anonymized)  
* Tips to improve visibility

---

## **6\. PROFESSIONAL (Unaffiliated)**

### **6.1 Registration & Access**

**US-PRO-001: Professional Registration** As a professional, I want to register without institutional affiliation, so that I can access public events.

Acceptance Criteria:

* Registration form: Name, Email, Password, Company (optional), Job title (optional), Industry, Work experience  
* Terms of Use (Professional version) acceptance required  
* Account created  
* **Access limited to public events only**  
* No access to internal university/school events  
* No employer matching features (consumer only)

### **6.2 Event Discovery**

**US-PRO-002: Browse Public Events** As a professional, I want to browse all public events, so that I can find relevant opportunities.

Acceptance Criteria:

* Event feed shows **only public events**  
* Includes: Business events, Open conferences, Public workshops, Career fairs, Networking events  
* Filter and search same as other users  
* Clear indication this is a public event

### **6.3 Event Registration & Attendance**

**US-PRO-003: Register for Public Events** As a professional, I want to register for public events, so that I can participate.

Acceptance Criteria:

* Full registration flow for public events  
* All ticket types available (Free, Standard, Networking, VIP)  
* Same payment and check-in flow as other users  
* Attendance recorded  
* Can network with other attendees at events

### **6.4 Profile**

**US-PRO-004: Maintain Professional Profile** As a professional, I want to maintain my profile, so that I can network effectively.

Acceptance Criteria:

* Profile fields: Name, Photo, Bio, Company, Job title, Industry, Work experience, Skills, Contact preferences  
* Profile visibility settings (Public, Limited, Private)  
* Viewable by other users at events  
* No employer matching (professional role is for attending events, not job seeking)

---

## **7\. PRIVATE SCHOOL ADMIN**

### **7.1 Onboarding & Setup**

**US-SCH-001: Register School on Platform** As a private school administrator, I want to register my school, so that our students can access events.

Acceptance Criteria:

* School registration form: School name, Address, Country, School type, Website, Admin contact, Logo  
* Verification process: Email domain verification, Documentation review  
* 1-3 business day verification  
* Upon approval: Admin account activated, School profile created, Subscription tier selection  
* Terms of Use (Institution version) acceptance required

**US-SCH-002: Configure School Account** As a private school admin, I want to configure settings, so that the platform aligns with our policies.

Acceptance Criteria:

* Settings: School branding, Unique school code for registration, Student approval workflow, Parental consent requirements, Default privacy settings  
* Save and preview  
* Changes apply to new students

### **7.2 Student Management**

**US-SCH-003: Add Students (Individual and Bulk)** As a private school admin, I want to add students individually or in bulk, so that I can onboard efficiently.

Acceptance Criteria:

* Individual: Add form with name, email, grade  
* Bulk: CSV upload with template, Validation and error handling, Preview before import  
* Invitation sent to students  
* Students complete registration via link  
* Import summary with success/failure counts

**US-SCH-004: Manage Student Roster** As a private school admin, I want to manage student accounts, so that I keep them current.

Acceptance Criteria:

* Student list with: Name, Email, Grade, Status, Last active  
* Search and filter  
* Actions: Resend invitation, Suspend, Reactivate, Remove  
* Bulk actions  
* Export roster

**US-SCH-005: Approve Student Registrations** As a private school admin, I want to approve student registration requests, so that only legitimate students join.

Acceptance Criteria:

* Approval queue (if enabled)  
* Review student details  
* Approve or reject  
* Bulk approve option  
* Notification on new requests

### **7.3 Event Management**

**US-SCH-006: Create School Event** As a private school admin, I want to create events for students, so that I can organize activities.

Acceptance Criteria:

* Event form with all standard fields  
* Visibility options: Internal (school only), Public, **Private/Invite-Only (select specific students)**  
* Configure ticket types and pricing  
* Configure badge awards for competitions: Number of badges, Badge weight, Criteria for awards  
* Publish or save as draft

**US-SCH-007: Create Private/Invite-Only Event** As a private school admin, I want to create closed events for specific people, so that I can organize exclusive activities.

Acceptance Criteria:

* "Private/Invite-Only" visibility option  
* Invite methods: Select students from roster, Enter email addresses, Import invite list (CSV)  
* Invited users receive notification  
* Only invited users can see and register  
* Manage invite list (add/remove)  
* Track RSVPs

**US-SCH-008: Manage School Events** As a private school admin, I want to manage events, so that I can update or cancel as needed.

Acceptance Criteria:

* Event dashboard with all events  
* Actions: Edit, View registrations, Cancel, Duplicate  
* Record competition outcomes  
* Award badges to winners  
* Export attendee data

**US-SCH-009: Check In Students** As a private school admin, I want to check in students at events, so that attendance is recorded.

Acceptance Criteria:

* Mobile-friendly check-in  
* QR scanner  
* Manual check-in by name  
* Real-time attendance count  
* Offline mode with sync

### **7.4 Analytics**

**US-SCH-010: View School Analytics** As a private school admin, I want to see analytics, so that I measure engagement.

Acceptance Criteria:

* Dashboard: Total events, Total registrations, Attendance rates, Popular event types, Student engagement levels  
* Time range filter  
* Export reports

**US-SCH-011: View University Interest Signals** As a private school admin, I want to see university engagement with our students, so that I track placement potential.

Acceptance Criteria:

* Report: Universities advertising to students (impressions), Student interests expressed (aggregate), Top universities by interest  
* Anonymized (no individual student details)  
* Export report

---

## **8\. STUDENT ADMIN (Student Organization Leader)**

### **8.1 Role & Permissions**

**US-SADM-001: Receive Student Admin Role** As a student organization leader, I want to be granted Student Admin permissions, so that I can create events.

Acceptance Criteria:

* University staff assigns role  
* Role can be: General or Organization-specific  
* Notification with permission summary  
* Role visible on profile  
* Role can be revoked  
* Expires at academic year end (requires renewal)  
* Terms of Use (Student Admin addendum) acceptance required

### **8.2 Event Discovery**

**US-SADM-002: View Expanded Event List** As a Student Admin, I want to see student and professor events, so that I can coordinate.

Acceptance Criteria:

* Feed shows: Public events, Internal student events, Internal professor events  
* Does NOT show: Staff-only events  
* Filter by audience  
* Cannot register for professor-only events unless invited

### **8.3 Event Creation**

**US-SADM-003: Create Event** As a Student Admin, I want to create events for students and professors, so that I can organize activities.

Acceptance Criteria:

* Event form with all fields  
* Target audience: Students only, Professors only, Students and Professors  
* **Cannot select Staff or Corporate**  
* Visibility: Internal, Public, **Private/Invite-Only**  
* Configure competition outcome recording  
* Configure badge awards: Number, Weight, Criteria

**US-SADM-004: Create Private/Invite-Only Event** As a Student Admin, I want to create invite-only events, so that I can organize exclusive activities.

Acceptance Criteria:

* Private event option  
* Invite by: Selecting from university directory, Email addresses, Import list  
* Manage invites  
* Only invited users can see/register

**US-SADM-005: Set Pricing and Discounts** As a Student Admin, I want to set pricing, so that I can cover costs or offer free events.

Acceptance Criteria:

* Free or Paid options  
* Multiple ticket tiers (Standard, Networking, VIP)  
* Early bird pricing with deadline  
* Promo codes for discounts  
* Platform fee displayed  
* Net revenue calculator

**US-SADM-006: Submit for Review** As a Student Admin, I want to submit events for review, so that they can be published.

Acceptance Criteria:

* "Publish" triggers compliance check  
* Auto-checks: Content, Required fields, Valid date  
* Pass: Event goes live  
* Flag: Queued for staff review  
* Edit and resubmit if flagged

### **8.4 Event Management**

**US-SADM-007: View Events Dashboard** As a Student Admin, I want to see my events dashboard, so that I can manage them.

Acceptance Criteria:

* Dashboard shows own events only: Upcoming, Past, Drafts  
* Card with: Title, Date, Registrations, Status  
* Quick actions: Edit, View registrations, Cancel, Duplicate

**US-SADM-008: View Event Statistics** As a Student Admin, I want to see event statistics, so that I measure success.

Acceptance Criteria:

* Per-event stats: Registrations over time, Check-in rate, Audience breakdown, Revenue  
* Aggregate stats: Total events, Total attendees, Average attendance  
* Export to CSV/Excel  
* Date filter

**US-SADM-009: Edit and Cancel Events** As a Student Admin, I want to edit or cancel events, so that I can manage changes.

Acceptance Criteria:

* Edit all fields  
* Date/location changes notify attendees  
* Cancel with reason  
* Cancellation triggers refunds  
* Cancelled events visible with status

**US-SADM-010: View and Export Attendees** As a Student Admin, I want to see and export attendees, so that I can plan.

Acceptance Criteria:

* Attendee list: Name, Email, Registration date, Ticket type, Check-in status  
* Search and filter  
* Export to CSV  
* Message all attendees

**US-SADM-011: Check In Attendees** As a Student Admin, I want to check in attendees, so that attendance is recorded.

Acceptance Criteria:

* Mobile check-in interface  
* QR scanner  
* Manual check-in  
* Real-time count  
* Offline mode

**US-SADM-012: Record Competition Results and Award Badges** As a Student Admin, I want to record results and award badges, so that achievements are captured.

Acceptance Criteria:

* "Record Results" option after event  
* Select participants, assign outcomes: 1st, 2nd, 3rd, Finalist, Semi-finalist, Honorable Mention, etc.  
* Badges awarded per event configuration  
* Results published to profiles  
* Participants notified  
* 7-day deadline to record

### **8.5 Communication**

**US-SADM-013: Message Attendees** As a Student Admin, I want to message attendees, so that I can send updates.

Acceptance Criteria:

* "Message Attendees" option  
* Select recipients: All, Checked-in only, Custom  
* Message via platform inbox  
* Message history logged  
* Rate limiting

---

## **9\. PROFESSOR**

### **9.1 Authentication**

**US-PROF-001: University SSO Login** As a professor, I want to log in using SSO, so that my faculty status is verified.

Acceptance Criteria:

* SSO login  
* Profile from LMS: Name, Department, Title, Courses  
* "Professor" role assigned  
* Dashboard access  
* If no SSO: Manual registration with "Unverified" status until admin verifies

### **9.2 Event Access**

**US-PROF-002: View All University Events** As a professor, I want to see all university events, so that I stay informed.

Acceptance Criteria:

* Feed shows: Public events, Student internal, Professor internal, Staff internal  
* Full visibility  
* Filter by audience  
* Can register for any

### **9.3 Event Creation**

**US-PROF-003: Create Event for Any Internal Audience** As a professor, I want to create events for students, professors, or staff, so that I organize activities.

Acceptance Criteria:

* Target audience: Students, Professors, Staff, any combination  
* Cannot create for Corporate (use Public instead)  
* Visibility: Internal, Public, Private/Invite-Only  
* Link to course (optional)  
* Configure badges

**US-PROF-004: Link Event to Course** As a professor, I want to link an event to my course, so that enrolled students are notified.

Acceptance Criteria:

* Select courses from LMS list  
* Enrolled students auto-notified  
* Event in "Course Events" section  
* Optional attendance tracking for credit

### **9.4 Best Student Badge**

**US-PROF-005: Receive Badge Nomination Prompt** As a professor, I want to receive a notification at course end, so that I can recognize top students.

Acceptance Criteria:

* System monitors course end dates  
* Notification sent (in-app) with: Course name, Student count, Link to nomination  
* Reminder after 7 days if no action  
* Can dismiss if no nominations

**US-PROF-006: Award Best Student Badge** As a professor, I want to select top 1% of students for badges, so that they receive verified recognition.

Acceptance Criteria:

* Nomination interface shows enrolled students  
* **Badge criteria: Top 1% only (Best Student Overall)**  
* Number of badges auto-calculated: Class of 50 \= 1 badge max, Class of 200 \= 2 badges max, etc.  
* Optional personalized note  
* Review before submission

**US-PROF-007: Confirm and Award Badges** As a professor, I want to confirm selections, so that badges are officially awarded.

Acceptance Criteria:

* Confirmation screen  
* Edit before final  
* "Confirm" button awards badges  
* Students notified immediately  
* Badges appear on profiles  
* Cannot be revoked by professor (admin only)  
* Logged for audit

**US-PROF-008: View Badge History** As a professor, I want to see badges I've awarded, so that I track recognitions.

Acceptance Criteria:

* Badge history: Courses, Students per course, Dates  
* Filter by semester  
* Search by student

### **9.5 Event Management**

Same as Student Admin (US-SADM-007 through US-SADM-013), scoped to professor's events.

---

## **10\. UNIVERSITY STAFF**

### **10.1 Authentication**

**US-STAFF-001: University SSO Login** As a staff member, I want to log in using SSO, so that my role is verified.

Acceptance Criteria:

* SSO login  
* Profile from directory  
* "Staff" role assigned  
* Department noted  
* Dashboard access

### **10.2 Event Access**

**US-STAFF-002: View All University Events** As a staff member, I want to see all events, so that I coordinate activities.

Acceptance Criteria:

* Full visibility: Public, Student, Professor, Staff events  
* Same as professor visibility  
* Administrative view

### **10.3 Event Creation**

**US-STAFF-003: Create Event for Any Audience** As a staff member, I want to create events for any internal audience, so that I organize university activities.

Acceptance Criteria:

* Target: Students, Professors, Staff, any combination  
* Public option for external  
* **Corporate as target for career/recruitment events**  
* Private/Invite-Only option  
* "Official University Event" flag for prominence

**US-STAFF-004: Create Private/Invite-Only Event** As a staff member, I want to create closed events, so that I organize exclusive activities.

Acceptance Criteria:

* Private visibility  
* Invite from: University directory, Email addresses, External contacts, Import list  
* Manage invites  
* Track RSVPs

### **10.4 University-Wide Analytics**

**US-STAFF-005: View University Event Dashboard** As a staff member, I want to see all university events, so that I monitor activity.

Acceptance Criteria:

* Dashboard shows ALL events (not just own)  
* Filter by: Audience, Organizer, Date, Status, Category  
* Search by event or organizer

**US-STAFF-006: View Statistics by Event Type** As a staff member, I want to see statistics by audience type, so that I assess engagement.

Acceptance Criteria:

* Summary: Student Events stats, Professor Events stats, Staff Events stats  
* Combined totals  
* Trends over time  
* Top events by attendance  
* Category breakdown  
* Period comparison

**US-STAFF-007: Generate Reports** As a staff member, I want to generate reports, so that I share with leadership.

Acceptance Criteria:

* Report builder: Date range, Event types, Audience filter, Organizer filter  
* Output: PDF, Excel, CSV  
* Schedule recurring reports  
* Distribution list

**US-STAFF-008: Marketing Funnel BI** As a staff member, I want to see marketing funnel analytics, so that I understand conversion.

Acceptance Criteria:

* Funnel visualization: Event page views → Registrations → Attendance → Engagement  
* Conversion rates at each stage  
* Breakdown by: Event type, Marketing channel (if tracked), Audience segment  
* Trend over time  
* Export for external BI tools

### **10.5 Administrative Functions**

**US-STAFF-009: Review Flagged Events** As a staff member, I want to review flagged events, so that I approve or reject.

Acceptance Criteria:

* Flagged events queue  
* Event details and flag reasons  
* Actions: Approve, Reject with reason, Request edit  
* Decision logged  
* SLA tracking

**US-STAFF-010: Manage Student Organizations** As a staff member, I want to approve student organizations, so that legitimate orgs can create events.

Acceptance Criteria:

* Approval queue  
* Application details  
* Approve (assigns Student Admin role) or Reject  
* Organization directory  
* Annual renewal  
* Suspend option

**US-STAFF-011: Manage User Roles** As a staff member, I want to manage user roles, so that the right people have access.

Acceptance Criteria:

* User search  
* View profile and role  
* Assign: Student Admin, Staff roles  
* Revoke with reason  
* Cannot modify Professor (LMS-controlled)  
* Audit log

**US-STAFF-012: Feature Events** As a staff member, I want to mark events as "Featured," so that important events get visibility.

Acceptance Criteria:

* "Feature" option on events  
* Featured appear in: Carousel, Featured section, Priority search  
* Limit on concurrent features  
* Duration setting

**US-STAFF-013: Send Announcements** As a staff member, I want to send announcements, so that important events reach users.

Acceptance Criteria:

* Announcement composer  
* Link to event  
* Target audience selection  
* Delivery: In-app notification  
* Schedule option  
* Rate limiting  
* History log

---

## **11\. UNIVERSITY SUPER ADMIN**

### **11.1 User Management**

**US-ADMIN-001: Manage All Users** As a Super Admin, I want to manage all accounts, so that I ensure proper access.

Acceptance Criteria:

* Full directory access  
* Search by name, email, ID, role  
* View any profile and activity  
* Actions: Modify roles, Suspend, Ban, Reset credentials  
* Suspension reasons logged  
* Cannot delete (data retention)

**US-ADMIN-002: Review User Reports** As a Super Admin, I want to review reported users, so that I handle violations.

Acceptance Criteria:

* Reported users queue  
* Report details  
* Actions: Dismiss, Warn, Suspend, Ban  
* Communication templates  
* Appeal management  
* All actions logged

### **11.2 Platform Configuration**

**US-ADMIN-003: Configure University Settings** As a Super Admin, I want to configure platform settings, so that it aligns with policies.

Acceptance Criteria:

* Settings: Branding (logo, colors), Registration settings, Event approval workflow, Event categories (expandable), Privacy defaults, Integrations

**US-ADMIN-004: Manage LMS Integration** As a Super Admin, I want to manage LMS integration, so that data syncs correctly.

Acceptance Criteria:

* Connection status  
* Sync frequency  
* Manual sync trigger  
* Sync logs with errors  
* Field mapping  
* Test/dry-run mode

**US-ADMIN-005: Manage Expandable Lists** As a Super Admin, I want to manage event types and domains, so that the platform stays relevant.

Acceptance Criteria:

* Manage Event Types list: Add new, Edit, Disable  
* Manage Domains/Fields list: Add new, Edit, Disable  
* Changes apply platform-wide  
* Audit log

### **11.3 Analytics & Compliance**

**US-ADMIN-006: Access Full Analytics** As a Super Admin, I want comprehensive analytics, so that I report to leadership.

Acceptance Criteria:

* All staff metrics plus: User growth, Employer engagement, Revenue breakdown, System usage, Adoption by department  
* Custom dashboard  
* Export all data  
* API access for BI tools

**US-ADMIN-007: View Marketing Funnel BI** As a Super Admin, I want detailed marketing funnel analytics, so that I optimize conversion.

Acceptance Criteria:

* Complete funnel: Awareness → Registration → Activation → Engagement → Retention  
* Conversion rates  
* Cohort analysis  
* Attribution (if tracked)  
* Export to external BI

**US-ADMIN-008: Manage Data Compliance** As a Super Admin, I want to manage compliance, so that we adhere to regulations.

Acceptance Criteria:

* Data compliance dashboard  
* Data export requests (GDPR)  
* Data deletion requests  
* Consent management  
* Retention policy settings  
* Compliance reports: GDPR, FERPA  
* Audit log access  
* GDPR link: https://gdpr.eu/compliance-checklist/

**US-ADMIN-009: Override Any Event** As a Super Admin, I want to edit or cancel any event, so that I handle emergencies.

Acceptance Criteria:

* Edit any event  
* Cancel with refunds  
* Transfer ownership  
* Change visibility  
* All actions logged

---

## **12\. CORPORATE RECRUITER**

### **12.1 Account Setup**

**US-CORP-001: Register Corporate Account** As a corporate recruiter, I want to register my company, so that we can access talent.

Acceptance Criteria:

* Registration: Company name, Industry, Size, Website, Logo, Primary contact  
* Verification: Business email, Website, Documentation  
* Review (1-3 days)  
* Upon approval: Account activated, Subscription selection  
* Terms of Use (Corporate version) acceptance required

**US-CORP-002: Select Subscription Plan** As a corporate admin, I want to select a subscription, so that we have appropriate access.

Acceptance Criteria:

* Plan comparison with features  
* Tiers: Starter, Growth, Enterprise (details per configuration)  
* Features include: Recruiter seats, Candidate views, Messages, AI recommendations, Job postings, Events, API  
* Monthly/Annual options  
* Payment setup

**US-CORP-003: Add Team Members** As a corporate admin, I want to add team members, so that multiple recruiters use the platform.

Acceptance Criteria:

* Team management  
* Invite by email  
* Roles: Admin, Recruiter, Viewer  
* Seats per subscription  
* Manage members

### **12.2 Candidate Discovery**

**US-CORP-004: Browse Candidate Profiles** As a recruiter, I want to browse candidates, so that I identify potential hires.

Acceptance Criteria:

* Candidate browser  
* Only users who enabled visibility shown  
* Profile cards: Name, University, Major, Year, Skills, Activity level, Badge count  
* Click for full profile  
* Pagination

**US-CORP-005: Filter Candidates** As a recruiter, I want to filter candidates, so that I find matches.

Acceptance Criteria:

* Filters: University, Major, Graduation year, Skills, Event activity level: Very Active, Active, Moderate, New, Has professor badges, Competition wins, Location preference, Employment preference  
* Save filter presets

**US-CORP-006: View Candidate Event Activity** As a recruiter, I want to see candidates' event participation, so that I understand their interests.

Acceptance Criteria:

* Activity section: Events attended, Categories breakdown, Activity by field, **Relative activity score (weighted by sector)**, Competition outcomes  
* Activity score considers sector size (US-PROFILE-005)

**US-CORP-007: View Candidate Academic Data** As a recruiter, I want to see academic info, so that I assess qualifications.

Acceptance Criteria:

* Academic section: University (with verification status), Major, GPA (with verification source \- see US-PROFILE-003), Professor badges (Best Student Overall)  
* Combined with activity for holistic view

**US-CORP-008: View Candidate Competition Outcomes and Badges** As a recruiter, I want to see competition results and badges, so that I identify achievers.

Acceptance Criteria:

* Achievements section: Competition outcomes (1st/2nd/3rd/Finalist/etc.), Event participation badges, Professor badges (Top 1%)  
* Each shows: Event/Course, Date, Organizer, Outcome, Badge weight  
* Verification badge  
* Sort by date or prestige

### **12.3 AI Recommendations**

**US-CORP-009: Receive AI Candidate Recommendations** As a recruiter, I want AI recommendations, so that I discover relevant candidates.

Acceptance Criteria:

* "Recommended" section on dashboard  
* AI considers: Company industry, Job requirements, Candidate skills, Event activity (weighted by sector), Competition wins, Professor badges  
* **Note: Weights not pre-assigned \- calibrated post-launch**  
* Match explanation shown  
* Recommendations refresh daily

**US-CORP-010: Provide Feedback on Recommendations (AI Self-Learning)** As a recruiter, I want to rate recommendations, so that AI improves over time.

Acceptance Criteria:

* **Star rating on each recommendation: 5 stars \- Perfect match, 4 stars \- Good match, 3 stars \- Okay match, 2 stars \- Poor match, 1 star \- Zero match**  
* "Not interested" with reason  
* Positive signals: Save, Message, Interview, Hire  
* AI model learns from feedback  
* **AI is self-learning \- weights calibrated based on feedback data**

### **12.4 Applicant Tracking System (Pipeline)**

**US-CORP-011: Manage Applicant Tracking System** As a recruiter, I want to track candidates through our pipeline, so that I manage the recruitment process.

Acceptance Criteria:

* **ATS (Applicant Tracking System)** dashboard  
* Pipeline stages: Sourced → Contacted → Applied → Screening → Interview → Offer → Hired, (Also: Rejected, Withdrawn, On Hold)  
* Drag-and-drop between stages  
* Add notes to candidates  
* Filter by: Stage, Date, University, Job position  
* **Multiple pipelines for different roles**  
* Export pipeline  
* Pipeline analytics: Time in each stage, Conversion rates, Bottleneck identification

**US-CORP-012: Chat Folders by Job Position** As a recruiter, I want chat folders organized by job position, so that I manage candidate communications efficiently.

Acceptance Criteria:

* **Chat interface with folders (Telegram-style)**  
* Folder per open job position: e.g., "Software Engineer Intern", "Business Analyst"  
* Within each folder: All candidate conversations for that role, Filters: Unread, Awaiting response, By pipeline stage, Date range  
* Global inbox for all messages  
* Search across all folders  
* Move conversations between folders  
* Archive folders when position filled

**US-CORP-013: Message Candidates** As a recruiter, I want to message candidates, so that I introduce opportunities.

Acceptance Criteria:

* Message from profile or ATS  
* Compose: Subject, Body  
* Templates with personalization tokens  
* Track: Delivered, Opened, Replied  
* Conversation in relevant job folder  
* Message limits per tier

**US-CORP-014: Send Interview Requests** As a recruiter, I want to send interview requests, so that I advance candidates.

Acceptance Criteria:

* Interview request from message or ATS  
* Include: Position, Format, Time slots  
* Candidate responds: Accept, Decline, Reschedule  
* Confirmed added to calendars  
* Tracked in ATS

### **12.5 Job Posting**

**US-CORP-015: Create Job Listing** As a recruiter, I want to post jobs, so that candidates can discover and apply.

Acceptance Criteria:

* Job form: Title, Description, Requirements, Location, Type, Salary (optional), Deadline, Application method  
* Target universities or open  
* Domain/Field tags  
* Preview and publish

**US-CORP-016: Manage Job Listings** As a recruiter, I want to manage jobs, so that I keep them current.

Acceptance Criteria:

* Jobs dashboard: Status (Draft, Active, Paused, Closed)  
* Edit, Duplicate, Close  
* View applicants  
* Job analytics: Views, Saves, Applications

**US-CORP-017: Search Candidates and Propose Jobs** As a recruiter, I want to search candidates and propose they apply, so that I proactively recruit.

Acceptance Criteria:

* Search candidates  
* "Propose to Apply" button on candidate profile  
* Select job to propose  
* Candidate receives notification  
* Track proposals in ATS  
* Candidate can: Apply, Decline, Save

### **12.6 Event Creation**

**US-CORP-018: Create Corporate Event** As a corporate admin, I want to create events, so that we engage with candidates.

Acceptance Criteria:

* Event types: Public recruitment event, In-house (internal only)  
* Public events: Full creation flow, Company branding, Platform moderation, Target by university or open  
* In-house: Not visible externally

**US-CORP-019: Sponsor University Events** As a corporate admin, I want to sponsor events, so that our brand is visible.

Acceptance Criteria:

* Browse sponsorable events  
* Packages: Logo, Booth, Speaking, Materials  
* Request sponsorship  
* Organizer approves  
* Payment via platform  
* Track impressions

### **12.7 Analytics**

**US-CORP-020: View Recruitment Dashboard** As a corporate admin, I want a recruitment dashboard, so that I measure ROI.

Acceptance Criteria:

* Metrics: Candidates viewed, Saved to ATS, Messages sent, Response rate, Interviews, Offers, Hires, Pipeline conversion, Cost per hire  
* Trends  
* Filter by recruiter, role, period

**US-CORP-021: View Marketing Funnel BI** As a corporate admin, I want marketing funnel analytics, so that I optimize recruitment.

Acceptance Criteria:

* Funnel: Job views → Applications → Screening → Interview → Offer → Hire  
* Conversion rates  
* By job position, source, university  
* Export for BI tools

**US-CORP-022: Generate Reports** As a corporate admin, I want to generate reports, so that I share with leadership.

Acceptance Criteria:

* Report: Date range, Metrics, University breakdown, Team activity, ROI  
* Export: PDF, Excel  
* Schedule recurring  
* Distribution list

---

## **13\. EVENT ORGANIZER (Independent)**

### **13.1 Account Setup**

**US-ORG-001: Register as Event Organizer** As an independent event organizer, I want to register, so that I can create and manage events.

Acceptance Criteria:

* Registration: Organization name, Type (Company, Non-profit, Individual), Website, Contact, Logo  
* Verification: Email, Documentation (optional for faster approval)  
* Review process  
* Upon approval: Account activated, Subscription or per-event pricing  
* Terms of Use (Organizer version) acceptance required

### **13.2 Event Creation**

**US-ORG-002: Create Public Event** As an organizer, I want to create public events, so that anyone can attend.

Acceptance Criteria:

* Event form: Title, Description (rich text), Date/Time with timezone, Location (physical or virtual), Event type (from expandable list), Domain/Field (from expandable list), Target level (High School, University, Professional, Open), Ticket types and pricing, Capacity, Registration deadline, Schedule/Agenda, Speakers, Prizes (for competitions), Media  
* Visibility: Public  
* Preview and publish

**US-ORG-003: Create Private/Invite-Only Event** As an organizer, I want to create invite-only events, so that I control attendance.

Acceptance Criteria:

* Private visibility option  
* Invite by: Email addresses, Import list, Platform user search  
* Only invited can see/register  
* Manage invites  
* Track RSVPs

**US-ORG-004: Configure Ticket Types** As an organizer, I want to configure ticket types, so that I offer different access levels.

Acceptance Criteria:

* Create ticket types: Free, Standard, Networking, VIP, Speaker, Custom  
* Per type: Name, Price, Privileges, Capacity, Sales period  
* Early bird pricing  
* Promo codes

**US-ORG-005: Configure Competition Outcomes and Badges** As an organizer, I want to configure outcome recording and badge awards, so that achievements are properly recognized.

Acceptance Criteria:

* For competition events: Enable outcome recording  
* Outcome levels available (from standardized list)  
* **Badge configuration: Number of badges to award, Badge weight/prestige (1-5 scale), Criteria (1st only, Top 3, Finalists, etc.)**  
* Badge weight affects AI matching visibility

**US-ORG-006: Manage Schedule and Sessions** As an organizer, I want to create and manage sessions, so that participants know the program.

Acceptance Criteria:

* Create session slots: Date, Time, Duration, Location  
* Assign speakers  
* Set capacity  
* Categorize: Main, Panel, Workshop, VIP-only  
* Publish schedule  
* Update and notify attendees

**US-ORG-007: Manage Networking Spaces** As an organizer, I want to define networking spaces, so that participants can book meetings.

Acceptance Criteria:

* Create networking spaces: Name, Capacity, Availability times  
* Spaces appear in meeting scheduler dropdown  
* Track usage  
* Edit or remove spaces

### **13.3 Speaker Management**

**US-ORG-008: Manage Speaker Applications** As an organizer, I want to manage speaker applications, so that I control who speaks.

Acceptance Criteria:

* Speaker applications queue  
* View: Speaker details, Topic, Bio, Experience  
* Actions: Approve, Decline, Request more info  
* Assign approved speakers to slots  
* Notification to speakers

**US-ORG-009: Create User/Speaker Manually** As an organizer, I want to manually add speakers or VIPs, so that I can register them directly.

Acceptance Criteria:

* "Create User" function  
* Fill in: Name, Email, Role (Speaker, VIP, Staff)  
* Assign ticket type  
* User receives credentials via email  
* Appears in appropriate lists

### **13.4 Event Management**

**US-ORG-010: Edit Event Details** As an organizer, I want to edit events, so that I keep information current.

Acceptance Criteria:

* Edit any field  
* Version history  
* Major changes notify attendees  
* Changes reflect immediately

**US-ORG-011: View and Export Attendees** As an organizer, I want to see and export attendees, so that I plan accordingly.

Acceptance Criteria:

* Attendee list: Name, Email, Ticket type, Registration date, Check-in status  
* Search and filter  
* Export to CSV  
* Send messages to attendees

**US-ORG-012: Check In Attendees** As an organizer, I want to check in attendees, so that attendance is recorded.

Acceptance Criteria:

* Mobile check-in  
* QR scanner  
* Manual check-in  
* By ticket type  
* VIP zone verification  
* Real-time count  
* Offline mode

**US-ORG-013: Record Competition Results and Award Badges** As an organizer, I want to record results and award badges, so that achievements are captured.

Acceptance Criteria:

* "Record Results" after event  
* Assign outcomes per configuration  
* Badges auto-awarded per configuration  
* Results on participant profiles  
* Notifications sent  
* 7-day deadline

### **13.5 Analytics**

**US-ORG-014: View Event Analytics** As an organizer, I want to see analytics, so that I measure success.

Acceptance Criteria:

* Dashboard: Registrations, Revenue, Attendance rate, Session attendance, Ticket breakdown  
* Marketing funnel: Views → Registrations → Attendance  
* Export reports

---

## **14\. SPEAKER/EXPERT**

### **14.1 Registration**

**US-SPK-001: Speaker Registration** As a speaker, I want to register as an expert, so that I can submit presentations.

Acceptance Criteria:

* Register with: Name, Email, Password, Bio, Expertise, Photo, Company/Affiliation, Social/Website links  
* Terms of Use (Speaker version) acceptance required  
* Submit speaker application (if open call)  
* OR receive direct invitation from organizer

### **14.2 Dashboard**

**US-SPK-002: View Speaker Status** As a speaker, I want to see my verification status, so that I know if I'm approved.

Acceptance Criteria:

* Dashboard shows status: "Application Pending", "Verified/Approved", "Declined"  
* Clear indication of what each means  
* Next steps for pending

**US-SPK-003: Select Speaking Slots** As a verified speaker, I want to select available slots, so that I schedule my presentation.

Acceptance Criteria:

* Available only after approval  
* View available slots by date  
* Duration options  
* Select preferred slot  
* Slot reserved upon selection  
* Confirmation received

**US-SPK-004: Submit Presentation Details** As a verified speaker, I want to submit my topic and description, so that attendees know what to expect.

Acceptance Criteria:

* Topic field  
* Description field (character limit)  
* Preview before submission  
* Requires organizer approval  
* Fields read-only after approval

**US-SPK-005: View Logistics Information** As a verified speaker, I want to see travel and accommodation info, so that I know what's covered.

Acceptance Criteria:

* Travel details (if covered)  
* Accommodation details  
* Payment/compensation info (if applicable)  
* Support contact

**US-SPK-006: Request Personal Assistant** As a verified speaker, I want to request an assistant, so that I have support at the event.

Acceptance Criteria:

* Request button  
* Status: Pending, Approved, Declined  
* Upon approval: Assistant contact displayed  
* Notification on status change

**US-SPK-007: Manage Meeting Requests** As a speaker, I want to manage meeting requests from VIPs, so that I control my schedule.

Acceptance Criteria:

* View all meeting requests  
* Accept or decline  
* Set available time slots  
* View confirmed meetings  
* Notifications for new requests

---

## **15\. ALUMNI**

### **15.1 Registration & Access**

**US-ALUM-001: Alumni Registration** As an alumnus, I want to register, so that I can access relevant events.

Acceptance Criteria:

* Verification: Alumni portal SSO, Alumni email, Manual (graduation proof)  
* 1-3 day verification for manual  
* Upon verification: Alumni role, Graduation info in profile  
* Terms of Use acceptance required  
* **Access: Public events only**

**US-ALUM-002: Profile** As an alumnus, I want to maintain my profile, so that I can network.

Acceptance Criteria:

* Fields: Name, University, Graduation year, Degree, Current employer, Position, Location, Bio, Work experience  
* Privacy settings  
* Visible based on settings

### **15.2 Event Access**

**US-ALUM-003: Browse Public Events** As an alumnus, I want to browse public events, so that I participate in open opportunities.

Acceptance Criteria:

* **Public events only**  
* No internal university events  
* Filter, search as other users

**US-ALUM-004: Access Restrictions** As an alumnus, I want to understand my access limitations, so that I know what I can access.

Acceptance Criteria:

* If internal event link shared: Limited info shown, "For current members only" message, Option to request access  
* "Alumni" badge on profile

---

## **16\. GUEST/PUBLIC USER**

**US-GUEST-001: Browse Without Account** As a guest, I want to browse without registering, so that I explore the platform.

Acceptance Criteria:

* Homepage accessible  
* Public events browsable  
* Event details viewable  
* "Register" prompts login/signup  
* Limited functionality

**US-GUEST-002: Create Account to Register** As a guest, I want to create an account, so that I can register for events.

Acceptance Criteria:

* Registration prompt at registration  
* Options: High School, University, Professional  
* After registration, continue to event registration

---

## **17\. UNIVERSITY ADVERTISING**

### **17.1 Advertising to High Schoolers**

**US-UNI-ADV-001: Access Advertising Platform** As a university marketing admin, I want to access advertising tools, so that we reach prospective students.

Acceptance Criteria:

* Advertising section in admin portal  
* Available based on subscription tier  
* Budget management  
* Campaign interface

**US-UNI-ADV-002: Create Ad Campaign** As a university admin, I want to create campaigns targeting high schoolers, so that we increase awareness.

Acceptance Criteria:

* Campaign: Name, Budget, Date range  
* Creative: Image, Headline, Description, CTA, Landing URL  
* **Targeting: Region, Grade level, Interests, Schools (bulk targeting available)**  
* Preview  
* Submit for review

**US-UNI-ADV-003: Ad Review Process** Ads reviewed before going live.

Acceptance Criteria:

* Queued for platform review  
* Compliance check  
* Approve or reject with feedback  
* Approved go live per schedule

**US-UNI-ADV-004: Track Campaign Performance** As a university admin, I want to track performance, so that I measure effectiveness.

Acceptance Criteria:

* Dashboard: Impressions, Clicks, CTR, Interest conversions, Cost  
* Daily breakdown  
* Benchmarks  
* Export  
* Pause/resume/stop

**US-UNI-ADV-005: Receive Student Leads** As a university admin, I want to receive interested student leads, so that we follow up.

Acceptance Criteria:

* When "I'm Interested" clicked: Lead captured (with consent)  
* Lead info: Name, School, Grade, Interests, Email  
* Export to CRM  
* Real-time refresh

**US-UNI-ADV-006: Manage Budget** As a university admin, I want to manage ad budget, so that we control spend.

Acceptance Criteria:

* Add funds  
* Daily limits  
* Campaign budgets  
* Spending history  
* Invoicing  
* Auto-pause when depleted  
* Low budget alerts

---

## **18\. COMMUNICATION & NOTIFICATIONS**

**US-COMM-001: In-App Notifications** As a user, I want to receive in-app notifications, so that I see updates when using the platform.

Acceptance Criteria:

* Notification bell in header  
* Unread count displayed  
* Click to view list  
* Mark as read  
* Link to relevant page  
* Notification types: Registration confirmations, Event reminders, Meeting requests/confirmations, Competition results, Badge awards, Messages from employers, Job proposals, Admin announcements  
* Notification preferences in settings

**Note on Email Notifications:** Email notifications are not included in the base platform as they incur additional cost. Email integration can be added as an optional premium feature or separate configuration.

**US-COMM-002: Notification Preferences** As a user, I want to control my notifications, so that I receive only what I want.

Acceptance Criteria:

* Notification settings  
* Toggle by category: Event reminders, Messages, Job alerts, Badges/Achievements, System announcements  
* "Pause all" option  
* Essential notifications (security) cannot be disabled

---

## **19\. QR CODE FUNCTIONALITY**

**US-QR-001: Generate Personal QR Code** As a registered participant, I want a personal QR code, so that I can check in and network.

Acceptance Criteria:

* QR generated upon registration  
* Contains: User ID, Event ID, Ticket type  
* Accessible in dashboard  
* Downloadable/printable

**US-QR-002: Event Ticket QR Code** As a registered participant, I want a QR code ticket for each event, so that I can enter.

Acceptance Criteria:

* Event-specific QR  
* Shows event and attendee info  
* Scannable for entry  
* Add to mobile wallet

**US-QR-003: Scan QR for Networking** As a participant, I want to scan others' QR codes, so that I connect with them.

Acceptance Criteria:

* QR scanner in app  
* Scanning shows: Name, Affiliation (limited info)  
* Options: Start chat, Save contact  
* Works based on ticket type (chat for Standard, meeting scheduling for Networking+)

---

## **Appendix A: AI Matching Algorithm Notes**

**NOTE: Learn how other social media recommendations work before doing anything on AI. Everything on AI below might be wrong\!**

**Important:** Specific weights for the AI algorithm will be determined post-launch based on real data. The following are inputs the AI considers:

**Inputs (weights TBD post-launch):**

* Event activity frequency (weighted by sector \- standard deviations)  
* Competition outcomes (1st/2nd/3rd/Finalist/etc.)  
* Event participation badges (weight configurable by organizer)  
* Professor badges (Top 1% \- Best Student Overall)  
* Skills match  
* Profile completeness

**Self-Learning Mechanism:**

* Employer star ratings (1-5) on recommendations  
* Hiring outcomes  
* Message response rates  
* Save/pass actions

---

## **Appendix B: Data Privacy & Compliance**

### **GDPR Compliance**

* Link: https://gdpr.eu/compliance-checklist/  
* Data export within 30 days  
* Data deletion within 30 days (with exceptions)  
* Explicit consent required  
* Right to be forgotten  
* Data minimization

### **FERPA Compliance**

* Student academic data protected  
* Student controls what is shared  
* University verification for academic data

### **All Users**

* Terms of Use specific to user type  
* Privacy Policy acceptance  
* Consent tracking  
* Payment data tokenized (PCI DSS)  
* Encryption at rest and in transit

---

## **Appendix C: User Type Terms of Use**

Each user type has specific Terms of Use that must be accepted before registration:

1. **High School Student Terms** \- includes parental consent provisions  
2. **University Student Terms** \- includes academic data handling  
3. **Professional Terms** \- general platform terms  
4. **Institution (School/University) Terms** \- B2B agreement, data handling  
5. **Corporate/Employer Terms** \- recruitment use, candidate data handling  
6. **Event Organizer Terms** \- event hosting, liability  
7. **Speaker/Expert Terms** \- content ownership, presentation rights  
8. **Student Admin Addendum** \- additional responsibilities for org leaders

---

**End of User Stories Specification**

---

**Document Control:**

* Version 3.0  
* Incorporates CAU/Edvent user stories  
* Addresses all 24 feedback points  
* GDPR link included  
* AI weights deferred to post-launch  
* Email notifications noted as optional/paid  
* Event types and domains expandable  
* Private/invite-only events supported  
* Marketing funnel BI included  
* ATS with chat folders included