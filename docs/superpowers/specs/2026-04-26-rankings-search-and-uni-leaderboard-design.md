# Rankings, Employer Search & University Leaderboards — Design Specification

**Document ID:** `2026-04-26-rankings-search-and-uni-leaderboard-design`
**Repo:** `mrustamov04/evnt-uz`
**Target phase:** v1 (post-Phase 5.2 Recruiter Features)
**Implementation budget:** ~2 days, team-authored (vibe-coded)
**Status:** DRAFT — awaiting user review
**Authoring context:** Brainstormed via `superpowers:brainstorming` on 2026-04-26

---

## 1. Executive Summary

evnt.uz aggregates youth events, runs a basic recruiter ATS (`SavedCandidate` pipeline + `RecruiterMessage` shipped in Phase 5.2), and stores ranking primitives (`Badge`, `CompetitionResult`, `User.gpa`, `WorkExperience`, `Company`). This spec adds the missing layer: a **subject-wise student ranking engine**, an **employer-tunable candidate search** that consumes it, and a **university leaderboard** rolled up from student outcomes.

The three sections (A, B, C) live in one spec because they share the score-vector data model. The **terminal user stories** this completes:

- `US-PROFILE-004` View My Subject Rankings (re-scoped from "Ranking Percentile")
- `US-PROFILE-005` Event Activity Score (Weighted)
- `US-UNI-009` Best Student Badge (Professor)
- `US-UNI-010..014` Employer Visibility & Interaction
- `US-PROFILE-003` GPA Display & Verification (finishes the partial)

### Core design decisions (locked through brainstorming)

1. **No global student composite percentile** — students rank per QS subject independently. "You can't compare an architect with a med student."
2. **No university selectivity tier or admission-pass-score weighting** — politically incorrect, would block low-tier-uni partnerships. All uni metrics are output-based.
3. **Class-rank percentile is the academic signal**, not raw GPA — zero-sum, inflation-resistant.
4. **Score is a vector, not a scalar.** ~30 dimensions per student; recruiters apply their own weights at query time. The platform's job is to compute clean, comparable, non-gameable dimensions.
5. **University ranking IS cross-subject** (unlike students) because institutions are aggregates. Pillar-weighted, QS-simplified.
6. **Pro tier** gates leaderboard browse, advanced filters, score-vector reads, what-if analysis, and bulk messaging. Free tier remains usable for both students and basic recruiter evaluation.
7. **External ATS integration deferred** to v1.x. v1 enhances the existing internal ATS only.

---

## 2. Goals

- Compute and persist a per-student `ScoreVector` covering academic, competition, certification, professor-badge, event-activity, work-experience, and test-score signals.
- Compute per-subject ranks (global + subcohort) for every student with subject contributions.
- Surface per-subject ranks and rank-history bump charts on student profiles (some Pro-gated).
- Provide a recruiter search UI with hard-gate filters + tunable soft-weights + saved searches.
- Compute and publish per-subject AND overall university leaderboards (output-based, public).
- Provide a what-if simulator for Pro students ("if I won this competition, what would my rank become?").
- Provide alumni rank snapshots (frozen at graduation date) gated to Pro employers.
- Enhance the existing internal ATS (notes timeline, score-aware sort, bulk pipeline moves).

## 3. Non-Goals (Out of Scope for v1)

- High-school student user stories (`US-HS-*`).
- External ATS integrations: CSV export, outbound webhook, Greenhouse/Lever/Ashby/Workday connectors. Defer to v1.x.
- Document-upload (offer letter, payslip) work-experience verification (W3 tier). Defer to v2.
- Direct issuer-API verification beyond Credly (CFA Institute, ACCA, GARP, AICPA, RHCSA, etc.). v1 uses manual queue for non-Credly certs.
- Vocational / trade / aviation / maritime / music certifications.
- Subject-tag alias layer (Tag → Subject is hard-mapped in v1).
- Billing-provider wiring (Stripe / payment flow). Pro-tier *gate logic* is in scope; payment processing is a separate spec.
- University grade-distribution publication.
- University selectivity tiers, admission-pass-score capture, grade-inflation discounts. Explicitly rejected.

---

## 4. Architecture Overview

```
                  ┌──────────────────────────────────────────────────┐
                  │  CONTRIBUTION WRITES                             │
                  │  badge issued, competition logged, cert verified,│
                  │  GPA updated, work entry changed, event attended │
                  └────────────────────┬─────────────────────────────┘
                                       │ event-triggered
                                       ▼
        ┌──────────────────────────────────────────────────────────────┐
        │  recompute_user_score_vector(user_id)                        │
        │   → upsert user_score_vectors (per-user JSON state, ~30 dims)│
        │   → enqueue affected subjects for reconciliation             │
        └──────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
        ┌──────────────────────────────────────────────────────────────┐
        │  NIGHTLY (00:00 UTC) and WEEKLY JOBS                         │
        │  • nightly_rank_reconcile()                                  │
        │      sort users per subject by subjects.{S}.score, write     │
        │      global_rank + subcohort ranks → subject_rankings        │
        │  • nightly_university_metrics()                              │
        │      per (uni × subject): top_decile_share, median_pct…      │
        │      compute overall pillars + rank → university_metric_…    │
        │  • weekly_user_rank_snapshot() (Sundays 02:00 UTC)           │
        │      writes user_rank_snapshots row per user × subject       │
        │  • verify_credly_certification_queue() (every 15 min)        │
        │  • snapshot_alumni_on_graduation(user_id) (triggered)        │
        └──────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
        ┌──────────────────────────────────────────────────────────────┐
        │  READ SURFACES                                               │
        │  • Student profile: rank stack + bump chart (Pro)            │
        │  • Recruiter search: gates+weights → projection sort         │
        │  • University leaderboard: per-subject + overall, public     │
        │  • Uni-admin dashboard: own ranks, trend, peer comparison    │
        │  • What-if simulator (Pro student): in-memory vector delta   │
        │  • Alumni rank snapshots (Pro employer)                      │
        └──────────────────────────────────────────────────────────────┘
```

All heavy reads (search, leaderboards) hit pre-computed snapshot tables; the only on-the-fly compute is the recruiter's *weighted projection* (cheap, ≤30 dims × pool size after gating).

---

## 5. Section A — Student Ranking Engine

### 5.1 Subject Taxonomy

New `subjects` table seeded with ~50 QS-aligned categories. One canonical taxonomy across users, events, certifications, and courses. Free-form `Tag` is hard-mapped to one or more subjects via `tag_subjects`.

```sql
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,         -- 'ECON', 'CS', 'ACCT_FIN'
  name VARCHAR(255) NOT NULL,               -- 'Economics & Econometrics'
  qs_category_name VARCHAR(255),            -- canonical QS label
  display_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE tag_subjects   (tag_id UUID, subject_id UUID, PRIMARY KEY (tag_id, subject_id));
CREATE TABLE course_subjects (course_id UUID, subject_id UUID, PRIMARY KEY (course_id, subject_id));
```

Seed list (~50 entries) committed in the same migration. Subject mapping for certifications lives on the `certifications` reference table (5.3).

### 5.2 ScoreVector Data Model

Per student, persisted nightly + on-write to `user_score_vectors`. JSON column for fast iteration; some hot dimensions promoted to columns for indexing.

```sql
CREATE TABLE user_score_vectors (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  -- promoted hot dims for index/filter (see Section B gates):
  academic_class_rank_pct DOUBLE PRECISION,           -- 0..1
  academic_has_cosignal BOOLEAN DEFAULT false,
  competitions_weighted_points DOUBLE PRECISION,
  competitions_gold INT DEFAULT 0,
  competitions_silver INT DEFAULT 0,
  competitions_bronze INT DEFAULT 0,
  prof_badges_count INT DEFAULT 0,
  prof_badges_weighted_sum DOUBLE PRECISION,
  events_attended_count INT DEFAULT 0,
  events_weighted_attendance_pts DOUBLE PRECISION,
  work_total_months INT DEFAULT 0,
  work_verified_months INT DEFAULT 0,
  work_role_seniority_pts DOUBLE PRECISION,
  -- per-subject sums and certificates: JSON
  subjects JSONB,            -- { "ECON": { "score": 412.5 }, "CS": {...} }
  certifications JSONB,      -- [{code, tier, subjects, verified, score_band}, ...]
  test_scores JSONB,         -- { "GMAT": { percentile: 95 }, ... }
  computed_at TIMESTAMP DEFAULT now(),
  CONSTRAINT subject_scores_valid CHECK (jsonb_typeof(subjects) = 'object')
);

CREATE INDEX idx_usv_class_rank ON user_score_vectors(academic_class_rank_pct DESC);
CREATE INDEX idx_usv_subjects_gin ON user_score_vectors USING GIN (subjects);
CREATE INDEX idx_usv_certs_gin ON user_score_vectors USING GIN (certifications);
```

### 5.3 Inputs to the score vector

#### Academic

- **Primary signal:** `academic.class_rank_percentile` — student's position in their cohort (`university × year_of_study × major`), 0..1 where 1 is top.
  - Cohort cascade if <30 students: fall back to `university × year`, then `university`, then platform-wide.
  - Computed nightly from peer GPAs (only verified GPAs count toward computing rank).
- **Co-signal gate:** `academic.has_cosignal` is `true` if user has ≥1 of {verified test score, professor badge, competition placement at any tier}. When `false`, default-lens projections cap academic dim at 0.5 to neuter the "all-A's, no other signal" gaming pattern.
- **Exposed but not in default lens:** `academic.gpa_raw`, `academic.gpa_z_score` (z-score within cohort, when ≥30 students) — recruiters can opt in.
- No university-level multiplier. No grade-inflation discount. No grade-distribution publication.

#### Competitions

Competition score (per result) = `org_tier_multiplier × (1 − (rank − 1)/total_participants) × ln(total_participants)`, where `ln` is the natural log. Summed per result into `competitions_weighted_points` (the unfiltered total) and into each mapped subject's `subjects.{S}.score` (subject-filtered).

- **Schema additions to `competition_results`:**
  ```sql
  ALTER TABLE competition_results ADD COLUMN rank INT;  -- absolute placement
  ALTER TABLE competition_results ADD COLUMN total_participants INT;
  ```
  Existing `placement` enum stays as a human label. `rank` and `total_participants` are required at recording time; the API rejects competition-result writes that omit them.

- **Schema additions to `events` and `companies`:**
  ```sql
  ALTER TABLE events ADD COLUMN organizer_id UUID REFERENCES companies(id);
  ALTER TABLE companies ADD COLUMN prestige_tier INT DEFAULT 3;  -- 1..5
  -- per-event override:
  ALTER TABLE events ADD COLUMN prestige_tier_override INT;     -- nullable
  ```
  `org_tier_multiplier` reads `events.prestige_tier_override` if set, else `companies.prestige_tier`. Tier→multiplier mapping: T5=2.0, T4=1.5, T3=1.0, T2=0.7, T1=0.5.

- **Participation (no rank, just attendance):** scored at `0.05 × org_tier_multiplier × ln(total_participants)` — interest signal, much smaller than placement.

- **Medals (display only):** counts of `placement IN ('1st_place','2nd_place','3rd_place')` summed into `competitions_gold/silver/bronze` columns.

#### Certifications

New reference table seeded with the catalog from brainstorming (see Section 5.3.1 below for catalog summary):

```sql
CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,         -- 'CFA_CHARTER', 'AWS_SA_PRO', 'ACCA'
  name VARCHAR(255) NOT NULL,
  issuer VARCHAR(255),
  domain VARCHAR(50),                       -- one of 13 MECE career-track domains
  default_tier INT NOT NULL CHECK (default_tier BETWEEN 1 AND 5),
  default_subject_codes TEXT[],             -- e.g. ARRAY['ACCT_FIN','ECON']
  is_stackable BOOLEAN DEFAULT false,       -- true for IELTS scores; false for charters
  supersedes_codes TEXT[],                  -- e.g. CFA_CHARTER supersedes CFA_L1/L2/L3
  verification_method VARCHAR(50),          -- 'credly' | 'regex' | 'manual'
  verification_pattern VARCHAR(255),        -- regex for code structure
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE user_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  certification_id UUID REFERENCES certifications(id),
  evidence_url VARCHAR(1000),               -- Credly badge URL or PDF
  evidence_code VARCHAR(255),               -- cert code if applicable
  score_band VARCHAR(50),                   -- 'IELTS 7.5', null for non-banded
  issued_at DATE,
  verified BOOLEAN DEFAULT false,
  verified_by_id UUID REFERENCES users(id),
  verified_at TIMESTAMP,
  verification_method VARCHAR(50),
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE (user_id, certification_id)        -- with supersedes_codes logic
);
```

- **Score per cert:** T5=80, T4=50, T3=30, T2=15, T1=5. Sums into `certifications.score_subject.{S}` per mapped subject.
- **Supersedes rule:** when a user holds CFA Charter, `CFA L1/L2/L3` user_certifications are automatically marked `superseded=true` (new column) and don't add to score. Same for FRM Part I/II → Certified, AWS Associate → Pro.
- **Unverified certs** (`verified=false`) shown on profile as "Self-reported · Pending" but **excluded from score** until verified.
- **IELTS / TOEFL / language scores** — `score_band` field captures the band. Tier derived from score_band: e.g., IELTS 6.0=T2, 6.5=T2, 7.0=T3, 7.5=T4, 8.0+=T5.

##### 5.3.1 Certification catalog (~120 entries, seeded in migration)

Domains (13, MECE on career track):
1. Languages
2. Academic admissions tests
3. Finance & Accounting
4. Quantitative Finance & Risk
5. Business & Project Management
6. HR & Marketing
7. IT, Cloud & DevOps
8. Cybersecurity
9. Data, Analytics & AI/ML
10. Engineering & Architecture
11. Healthcare
12. Law
13. Design & Creative

Seed examples per tier (full list in `seed_certifications.py`):

- **T5** (multi-year + experience required, <40% pass rate, globally recognized senior): CFA Charter, ACCA, CPA, ACA, CIMA Chartered, FRM Certified, CQF, CCIE, AWS SA-Pro, GCP Pro Cloud Architect, AZ-305, CISSP, OSCP, PMP, PgMP, PRINCE2 Practitioner, LSS Black Belt, PE, USMLE Step 3, SHRM-SCP
- **T4** (single hard exam, ~50-60% pass): CFA L3 pass, CFA L2 pass, CMA, CFP, CIA, CFE, CAIA, FRM Part II, PRM, ERP, SCR, CCNP, AWS SA-Associate, AZ-104/204/500, CKA/CKAD/CKS, RHCE, PMI-ACP, PMI-PBA, CAPM, PRINCE2 Foundation+Agile, LSS Green Belt (with project), CBAP, GIAC GSEC/GCIH, Security+ (Sec+ CE), CySA+, GCP Pro ML/Data, Tableau Cert Associate, MS Data Analyst Associate, LEED AP, Autodesk Cert Pro, SHRM-CP, SPHR, PHR, GPHR, ISO Lead Auditor
- **T3** (entry-level professional with proctored exam): CFA L1 pass, CIMA Operational, EA, Series 7/79/24, CISI Diploma, FRM Part I, CIPM, CCNA, AWS CCP, RHCSA, CompTIA Network+/Linux+, Salesforce Admin/Dev I, CSM, CSPO, PSM I, SAFe Agilist, ITIL Foundation, LSS Green Belt (cert only), CIS, HubSpot Inbound, Google Ads, GA4 (GAIQ), Meta Cert Media Buying, Adobe Cert Pro, AutoCAD Cert User, ACLS/PALS, BLS instructor, Adobe Cert Pro suite
- **T2** (self-paced bundle, low barrier): CFI bundle (BIDA + FMVA + CMSA + FPWMP all 4), IMC, CB, Series 63/65/66, AZ-900/AI-900/DP-900, CompTIA A+, vendor fundamentals, LSS Yellow Belt, single Google/HubSpot/Meta cert, Tableau Desktop Specialist
- **T1** (single MOOC / single-course): FMVA alone, BIDA alone, single Coursera cert, generic intro modules

#### Professor Badges

Existing `Badge` model gains:
```sql
ALTER TABLE badges ADD COLUMN subject_id UUID REFERENCES subjects(id);  -- required for BEST_STUDENT
ALTER TABLE badges ADD COLUMN professor_name_visible BOOLEAN DEFAULT false;
ALTER TABLE badges ADD COLUMN comment TEXT;                               -- prof's rationale
ALTER TABLE badges ADD COLUMN course_section_id UUID REFERENCES courses(id);
```

**API constraints (enforced server-side, not just UI):**

1. **Subject gate:** `Badge.subject_id` must be in the professor's `Course.subject_ids` for the course in which the badge is given. Cross-subject badging rejected.
2. **Top-5% supply cap per Course-section per semester:** professor can issue at most `ceil(0.05 × course_section.enrollment_count)` BEST_STUDENT badges. Hard ceiling at the API. UI should disable "Award badge" once cap reached.
3. **Same-semester stacking allowed:** if a professor teaches two distinct courses (Microecon + Labor Econ) and the same student is in both, the student can receive 2 badges in that semester — one per course-subject. This is intentional.
4. **Public display:**
   - Always visible: `🏅 Best Student · {Subject}`
   - Visible only when `professor_name_visible=true`: prof name, comment
   - Comment displayed only when name is visible (avoid anonymous attacks via comment).
5. **Score contribution:** `Badge.weight × 15` points to the `subjects.{badge.subject_id}.score`. Cap = **150 pts per subject** from prof-badges (not a global cap). A student can have prof-badge contributions in multiple subjects, each capped at 150. The `prof_badges_weighted_sum` column on `user_score_vectors` is the unfiltered, uncapped sum across all the user's badges (informational; not used directly in subject-score math).

#### Event Activity (`US-PROFILE-005`)

- Per attended event (`EventRegistration.attended_at IS NOT NULL`): `5 × org_tier_multiplier` points.
- Tagged to event's subjects → flows into `subjects.{S}.score` per matched subject.
- Cap = **100 pts per subject** from event-activity (anti-farming). The `events_weighted_attendance_pts` column on `user_score_vectors` stores the unfiltered, uncapped total.

#### Work Experience

Existing `work_experience` table gains:
```sql
ALTER TABLE work_experience ADD COLUMN verified BOOLEAN DEFAULT false;
ALTER TABLE work_experience ADD COLUMN verified_method VARCHAR(20);  -- 'corp_email' | 'recruiter_endorsement' | null
ALTER TABLE work_experience ADD COLUMN verified_by_id UUID REFERENCES users(id);
ALTER TABLE work_experience ADD COLUMN verified_at TIMESTAMP;
```

Verification lanes:
- **W1 (default):** self-report, `verified=false`. Profile shows "Self-reported."
- **W2 (corporate email):** student adds `firstname.lastname@employer.com`, system sends verification code, on confirm marks `verified=true, verified_method='corp_email'`.
- **W2 (recruiter endorsement):** if employer's `Company` has a Pro recruiter, recruiter sees endorsement queue, one-click endorses → `verified=true, verified_method='recruiter_endorsement'`.
- **W3 (document upload):** deferred to v2.

Score contribution:
- `work.total_months` = sum of all entries' duration
- `work.verified_months` = sum of verified entries only
- `work.role_seniority_pts` = heuristic from `WorkExperience.title` (intern=1, analyst/junior=2, senior=3, lead/manager=4, director+=5) × duration multiplier (≤3mo: 0.5, 3-12mo: 1.0, >12mo: 1.5)
- Score capped at 80 pts in default lens.
- Recruiters can choose to weight `verified_months` exclusively (filtering self-reported out) via the verification toggle in advanced search.

#### Test Scores

New table:
```sql
CREATE TABLE user_test_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  test_code VARCHAR(20),                    -- 'SAT', 'GRE', 'GMAT', 'LSAT', 'MCAT', 'IELTS', 'TOEFL'
  score VARCHAR(20),                        -- raw score (varies by test)
  percentile DOUBLE PRECISION,              -- 0..1
  taken_at DATE,
  evidence_url VARCHAR(1000),
  verified BOOLEAN DEFAULT false,
  verified_by_id UUID REFERENCES users(id),
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE (user_id, test_code)
);
```
Score contribution capped at 20 pts in default lens (these are admission tests, not career credentials). Per-test thresholds: SAT 1500+ / GRE 330+ / GMAT 700+ / LSAT 170+ → 20; lower percentiles scale linearly.

### 5.4 Per-subject ranks

Nightly job `nightly_rank_reconcile()`:

1. For each Subject S:
   a. SELECT all users with `(subjects->>'S'->'score')::numeric > 0`
   b. ORDER BY that score DESC
   c. Assign `global_rank` (1, 2, …) and persist to `subject_rankings`
   d. For each (year_of_study, university_id, year×university) subcohort with ≥30 members, repeat the sort and assign subcohort ranks.

```sql
CREATE TABLE subject_rankings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id),
  global_rank INT,
  global_total INT,
  rank_by_year INT,
  total_by_year INT,
  rank_by_university INT,
  total_by_university INT,
  rank_by_year_x_university INT,
  total_by_year_x_university INT,
  computed_at TIMESTAMP DEFAULT now(),
  UNIQUE (user_id, subject_id)
);
```

### 5.5 Verification workflows

#### 5.5.1 GPA verification (finishes `US-PROFILE-003`)

- Student edits `users.gpa` (free-text, validated as numeric ∈ [0, 4.0] or [0, 5.0]).
- Status field added: `users.gpa_verified BOOLEAN DEFAULT false`, `users.gpa_verified_by_id UUID`, `users.gpa_verified_at TIMESTAMP`, `users.gpa_verification_method VARCHAR(50)` ('registrar_system' | 'official_transcript' | 'dean_office' | 'other').
- **Uni admin queue** at `/uni-admin/dashboard/gpa-queue`: pending GPA-verification requests. Uni admin (an evnt.uz-employed intern at each university) pulls grade from official source, marks verified. Audit trail captured.
- Only verified GPAs feed `class_rank_percentile` computation.

#### 5.5.2 Certification verification

Three lanes, prioritized in order:

1. **Credly auto-verify (Lane 1)**: `verification_method='credly'` certs. On submission, async job calls Credly Public API with the badge URL or shared link, parses owner identity vs evnt.uz user identity. On match → auto-verify. ~50% of catalog uses Credly.
2. **Regex format-validation (Lane 2)**: `verification_method='regex'` certs. Submission form regex-validates `evidence_code` against `verification_pattern`. Pass → enters admin queue with "format valid" flag. Fail → rejected at submission with friendly message.
3. **Manual queue (Lane 3)**: `verification_method='manual'` certs (Uzbek-issued, language proficiency PDFs, score reports). Student uploads PDF/image to `evidence_url`. Super-admin reviews via `/super-admin/cert-queue`.

Direct issuer-API integrations (CFA Institute, ACCA, GARP, etc.) — deferred to v1.x. Manual queue covers them in v1.

#### 5.5.3 Work-experience verification

As described in 5.3 above. Student's verify flow:
- Add work entry → marked self-reported.
- Click "Verify with corporate email" → enter `name@employer.com` → email link → confirm → verified.
- OR: if employer is on platform, recruiter (Pro account at that company) sees endorsement queue, one-click endorses.

### 5.6 Refresh cadence

- **Event-triggered (immediate):** any contribution write (`Badge` insert, `CompetitionResult` insert, `UserCertification.verified=true` flip, `User.gpa` update with verified, `WorkExperience` insert/verify, `EventRegistration.attended_at` set) enqueues `recompute_user_score_vector(user_id)`.
- **Nightly (00:00 UTC):** `nightly_rank_reconcile()` for all subjects + subcohorts.
- **Weekly (Sundays 02:00 UTC):** `weekly_user_rank_snapshot()` writes `user_rank_snapshots` row per user × subject for bump-chart history. Retained 1yr at weekly resolution; collapsed to monthly thereafter.
- **Every 15 min:** `verify_credly_certification_queue()` polls submitted Credly certs, verifies async.

---

## 6. Section B — Employer Search, Profile Surfaces, Pro Tier

### 6.1 Three-layer recruiter filter UI

**Layer 1 — Standard filters (always visible, free):**
| Filter | Source dimension |
|---|---|
| University | `users.university_id` (multi-select) |
| Major | `users.major` (free-text) + `users.department_id` |
| Year of study | `users.year_of_study` |
| Subject score | `user_score_vectors.subjects->>'<S>'->'score'` ≥ X |
| Subject rank | `subject_rankings.global_rank` ≤ N (e.g. "Top 50 in Finance") |
| Verified GPA | `users.gpa` + `users.gpa_verified=true` ≥ X |
| Has certification | `user_certifications` join with `verified=true` |
| Skills / interests | existing `interests` table |
| Graduation year | computed from `year_of_study` + `university_id` |

**Layer 2 — "More filters" (collapsible side sheet, Pro-only):**
| Category | Filters |
|---|---|
| Achievements | medal counts (gold/silver/bronze ≥ N), prof badge count, top X% in S, test scores (SAT/GRE/GMAT/LSAT/MCAT/IELTS/TOEFL with band) |
| Experience | work months ≥, verified months ≥, past companies, past job titles, role seniority |
| Background | languages spoken (with proficiency), coursework keywords, organizations from event participation |
| Subject-deep | per-subject contribution gates ("≥1 competition + ≥1 cert in Finance") |
| Verification | only verified contributions toggle, GPA verified, cert verified, work verified |
| Preferences | location preferences, job-type interests, industry interests |
| Resume | has public resume |

**Layer 3 — Engagement filters (Pro-only):**
- Followed our `Company` page
- Viewed our event/job posts
- Registered for / attended our events
- Previously messaged by our team
- Saved by our team
- In our pipeline (any `SavedCandidate.pipeline_stage`)

### 6.2 Soft weights — Quick + Advanced

**Quick mode** — 7 sliders (free, but only over Layer 1 dims):
- Academic, Competitions, Certifications, Professor Badges, Event Activity, Work Experience, Test Scores. Each 0-100.

**Advanced mode** (Pro-only):
- Per-dimension sliders (~30 dims).
- Per-subject focus selector ("weight `subjects.Finance.score` at 80, all others at 0").
- Cohort-context selector (rank by cohort_percentile vs subcohort vs raw).
- Toggle: "include unverified" (default off).
- Negative weights allowed.

Both modes store same underlying weight vector. Recruiter can flip between modes mid-search.

### 6.3 Saved searches

```sql
CREATE TABLE recruiter_saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,                    -- 'Junior IB Hire'
  gates_json JSONB,                              -- hard gate spec
  weights_json JSONB,                            -- soft weight vector
  is_shared_with_company BOOLEAN DEFAULT false,  -- visible to teammates
  last_run_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

Pro-employer feature only (free employers do not have access to saved searches; the `RecruiterFilterBuilder` UI for free employers omits the save button). Recruiter creates → opt-in share to `Company` teammates (`is_shared_with_company=true`) → teammates with active employer_pro subscription see in their saved-searches list.

### 6.4 Search result display

- Default sort: by recruiter's `computed_score` projection desc.
- Each row: `[name] [profile pic] [year/uni/major] [match %] [top-3 contributing dims]`.
- Match % normalized so the top result of the current pool = 100%.
- 50/page; result-set hash-cached by `hash(gates + weights + pool_version)`.

### 6.5 Student profile surfaces

#### Public student profile (free, visible to all logged-in users)
- Subject ranks stack (`#1 of 412 in Economics`, `#2 of 893 in Business`, …).
- For each subject: subcohort breakdown ("#1 of 87 among juniors").
- "From:" attribution per subject (top-3 driving contributions).
- Medal strip (`🥇×2 🥈×1 🥉×1`).
- Verified GPA, major, year.
- Badge list with subject + (optional) prof name + comment.
- Verified work experience timeline.

#### Pro student profile (own)
- Bump chart of rank history (last 12mo, all active subjects).
- What-if simulator (see 6.6).
- Cross-student visibility to subject leaderboards (see 6.7).

#### Pro employer view of student
- Full score-vector dump.
- Alumni rank snapshot (if graduated, see 6.8).
- Bump chart of student's rank history.
- All verification provenance.

### 6.6 What-if simulator (Pro student)

```
POST /me/score-simulate
{
  "deltas": [
    { "type": "competition", "event_id": "...", "hypothetical_rank": 1 },
    { "type": "certification", "cert_code": "CFA_L1" },
    { "type": "gpa", "value": 3.85 }
  ]
}
→ {
  "current": { "Economics": { rank: 143, total: 1847 }, ... },
  "hypothetical": { "Economics": { rank: 98, total: 1847 }, ... }
}
```

Implementation: load user's current `user_score_vectors`, apply deltas in-memory, recompute affected `subjects.{S}.score`, binary-search the persisted `subject_rankings` global-rank index for hypothetical position. Cached in-session, never persisted.

Limit: ≤5 hypothetical deltas per simulation. Pro-gated.

### 6.7 Subject leaderboards (Pro)

- Per-subject leaderboard page: top 100 globally + window of 10 around the viewer's position.
- Free students: see only their own position number, not the leaderboard.
- Pro students: see leaderboard, but only for subjects they themselves contribute to (≥1 contribution to subject S unlocks subject S leaderboard view).

### 6.8 Alumni rank snapshots

```sql
CREATE TABLE user_alumni_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  graduation_year INT,
  subject_id UUID REFERENCES subjects(id),
  rank INT,
  total_in_cohort INT,
  score DOUBLE PRECISION,
  snapshot_taken_at TIMESTAMP DEFAULT now(),
  UNIQUE (user_id, graduation_year, subject_id)
);
```

Trigger: on `users.graduation_date` set, snapshot all per-subject ranks. Annual fallback: every Jan 1, snapshot rising final-year students.

Profile of an alumnus shows snapshot data:
```
Class of 2024 · WIUT
  Economics    Ranked #143 of 1,847 (top 8%) at graduation
  Finance      Ranked #287 of 2,103 (top 14%) at graduation
```

Paywall: Pro employer to view (free employer sees graduation year only). Pro student can also view alumni rankings.

### 6.9 Bump charts (rank history)

```sql
CREATE TABLE user_rank_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id),
  rank INT,
  total_in_cohort INT,
  score DOUBLE PRECISION,
  snapshot_date DATE NOT NULL,
  UNIQUE (user_id, subject_id, snapshot_date)
);

CREATE INDEX idx_urs_user_subject_date ON user_rank_snapshots(user_id, subject_id, snapshot_date);
```

- Weekly job populates (Sundays 02:00 UTC).
- Retain 1yr at weekly resolution; older rows compressed to month-end only.
- Storage: ~20K students × ~5 subjects × 52wk × ~30B ≈ 156 MB/yr — negligible.

Frontend: bump chart with one line per subject the user has activity in. X = time, Y = rank (1 at top). Rendered with a JS lib (e.g. Recharts).

Gated: Pro for student rank history. Free for university rank history.

### 6.10 Internal ATS upgrades

Phase 5.2 already shipped `SavedCandidate`/`PipelineStage`/`RecruiterMessage`/`RecruiterDashboard`. v1 enhancements:

- **Notes timeline:** new table `saved_candidate_notes (id, saved_candidate_id, author_id, body, created_at)`. Append-only. Displayed in candidate detail panel within recruiter dashboard.
- **Score-vector display:** candidate detail panel now shows full score-vector breakdown alongside the pipeline stage controls.
- **Match % vs saved search:** when viewing a saved candidate, show their match-% under the currently-selected saved search.
- **Bulk pipeline-stage moves (Pro):** select N candidates → "Move all to Screening". Single endpoint `PUT /recruiter/saved-candidates/bulk-stage`.
- **Score-aware sort within pipeline:** sort candidates by `computed_score` of the current saved search, not just `created_at`.

### 6.11 Pro Tier — feature gates

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,                        -- user_id (student) or company_id (employer)
  owner_type VARCHAR(20) NOT NULL,               -- 'user' | 'company'
  plan VARCHAR(40) NOT NULL,                     -- 'free' | 'student_pro' | 'employer_pro'
  status VARCHAR(20) NOT NULL DEFAULT 'active',  -- 'active' | 'cancelled' | 'expired'
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  payment_provider_ref VARCHAR(255),             -- Stripe sub ID, set when billing wires
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_sub_owner ON subscriptions(owner_id, owner_type, status);
```

Decorator on FastAPI endpoints: `@require_subscription('student_pro' | 'employer_pro')`. Returns 402 Payment Required if missing.

Feature matrix:

| Feature | Free Student | Pro Student | Free Employer | Pro Employer |
|---|---|---|---|---|
| See own subject ranks | ✅ | ✅ | — | — |
| See own subcohort breakdowns | ✅ | ✅ | — | — |
| See subject leaderboards (top 100 + window) | ❌ | ✅ | ❌ | ✅ |
| See others' score vectors | ❌ | ✅ (in subjects you contribute to) | ❌ | ✅ |
| What-if analysis (5 deltas) | ❌ | ✅ | — | — |
| Bump chart of own/others' rank history | ❌ | ✅ | ❌ | ✅ |
| Alumni rank snapshots | ❌ | ✅ | ❌ | ✅ |
| Messaging | rate-limited (5/day) | unlimited | — | — |
| Post events / jobs | — | — | ✅ | ✅ |
| Basic candidate browse (L1 filters) | — | — | ✅ (25 profile views/month) | ✅ unlimited |
| L2 "More filters" + L3 engagement filters | — | — | ❌ | ✅ |
| Custom soft-weights (Advanced mode) | — | — | ❌ | ✅ |
| Saved searches | — | — | ❌ | ✅ |
| Pipeline / ATS basic | — | — | ✅ | ✅ |
| Bulk pipeline-stage moves | — | — | ❌ | ✅ |
| Bulk messaging | — | — | ❌ | ✅ (100/mo, 30d cooldown per candidate) |
| Score-vector full read | — | — | ❌ | ✅ |
| API access | — | — | ❌ | ✅ (rate-limited) |

---

## 7. Section C — University Rankings

### 7.1 Per-subject leaderboards (rank-derived)

For each (university × subject), compute nightly:

- `top_decile_share` = (# of uni's students in subject S whose `subject_rankings.global_rank` is in platform-wide top 10%) ÷ (# of uni's students in S)
- `median_percentile_rank` = median of `(1 − rank/total)` across uni's students in S
- `student_count_in_subject` = # students with subject S contribution

Leaderboard sort: `top_decile_share` DESC, `median_percentile_rank` DESC tiebreaker. Insufficient-data gate: `student_count_in_subject < 30` → excluded.

### 7.2 Overall university ranking (QS-simplified, 4 pillars)

```
overall_score =
  0.45 × subject_strength +
  0.30 × employment_outcomes +
  0.20 × achievement_density +
  0.05 × recruiter_demand
```

Each pillar normalized 0-100 against the platform-wide distribution.

- **Subject strength:** `Σ over subjects S of (top_decile_share[S] × ln(student_count_in_S))   ÷   Σ over S of ln(student_count_in_S)`, where `ln` is the natural log and only subjects with `student_count_in_S ≥ 30` are summed. A uni climbs by its students *outranking peers*, not by accumulating activity.
- **Employment outcomes:** verified employment rate × avg `Company.prestige_tier` of alumni's verified work entries.
- **Achievement density:** `(Σ over uni's students of Σ over user's verified certs of cert.tier_pts) ÷ active_student_count` + `(Σ over uni's students of competitions_weighted_points) ÷ active_student_count`. Cert tier_pts use the same T5=80…T1=5 scale defined in 5.3.
- **Recruiter demand:** distinct recruiters who saved or contacted students from this uni in last 12 months.

Insufficient-data gate: skip universities with <30 active students from the overall ranking.

### 7.3 Snapshot table

```sql
CREATE TABLE university_metric_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID REFERENCES universities(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) NULL,        -- null = overall
  metric_code VARCHAR(50),                              -- 'top_decile_share' | 'employment_rate' | 'overall'
  value DOUBLE PRECISION,
  rank INT,                                             -- among universities for this (subject, metric)
  total_universities INT,
  computed_at TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_ums_uni_subj_metric_date ON university_metric_snapshots(university_id, subject_id, metric_code, computed_at);
```

### 7.4 Surfaces

#### Public leaderboard `/universities/leaderboard`
- Default view: overall ranking (cross-subject). Top N.
- Subject filter: `?subject=Economics` → per-subject leaderboard.
- Bump chart of top-10 unis' rank history per subject.
- Fully public — no login required. Marketing surface for the platform.

#### Uni-admin dashboard `/uni-admin/dashboard/metrics`
- Their own ranks per subject + overall.
- Trend charts (12mo bump chart of their rank).
- Distribution histograms (their student score-vector distributions per subject).
- Anonymized peer comparison: "you vs other 4 unis with similar size/subject mix".
- Per-subject student leaderboards within their uni (sorted top student first).

### 7.5 Graduation date tracking

```sql
ALTER TABLE users ADD COLUMN graduation_date DATE NULL;
```
- Set by uni admin when student is marked graduated.
- Triggers `snapshot_alumni_on_graduation(user_id)` → populates `user_alumni_snapshots`.
- Annual snapshot job for Y4+ students who haven't been marked yet (every Jan 1).

---

## 8. Background Jobs Summary

| Job | Frequency | Purpose |
|---|---|---|
| `recompute_user_score_vector(user_id)` | event-triggered | Re-derive score-vector after any contribution write |
| `nightly_rank_reconcile()` | nightly 00:00 UTC | Sort users per subject + subcohorts, persist `subject_rankings` |
| `nightly_university_metrics()` | nightly 00:30 UTC (after rank reconcile) | Compute uni metrics + overall pillars, snapshot |
| `weekly_user_rank_snapshot()` | Sundays 02:00 UTC | Weekly rank snapshots for bump charts |
| `verify_credly_certification_queue()` | every 15 min | Async Credly verification |
| `snapshot_alumni_on_graduation(user_id)` | triggered on `users.graduation_date` set | Freeze rank state for alumnus |
| `annual_grad_year_snapshot()` | Jan 1 yearly | Snapshot Y4+ rising students who haven't been marked graduated |

---

## 9. API Endpoints Summary

### Student-facing
- `GET /me/score-vector` — full vector
- `GET /me/rankings` — subject ranks + subcohort breakdowns
- `GET /me/rank-history?subject=&since=` (Pro)
- `POST /me/score-simulate` (Pro) — what-if
- `GET /me/alumni-rankings` (Pro, if graduated)
- `POST /me/certifications` — add cert
- `POST /me/certifications/{id}/submit-evidence` — upload PDF or Credly URL
- `POST /me/work-experience/{id}/verify-by-email`
- `GET /me/subscription`
- `POST /me/subscription/upgrade`

### Public profile
- `GET /users/{id}/profile` — public data + ranks
- `GET /users/{id}/score-vector` (Pro caller)
- `GET /users/{id}/rank-history?subject=` (Pro caller, subject-overlap rule for Pro students)
- `GET /users/{id}/alumni-rankings` (Pro caller)

### Recruiter
- `POST /recruiter/search` — body: `{ gates: [...], weights: {...}, sort: 'computed_score', page: 0 }`
- `GET/POST/PUT/DELETE /recruiter/saved-searches` — CRUD
- `GET /recruiter/saved-candidates?sort=score&saved_search_id=`
- `POST /recruiter/saved-candidates/{id}/notes`
- `PUT /recruiter/saved-candidates/bulk-stage` — Pro
- `POST /recruiter/work-experience/{id}/endorse`
- `GET /recruiter/endorsement-queue` — Pro recruiters only

### Professor
- `POST /professor/badges` — issue badge (subject + 5%-cap enforced)
- `GET /professor/badge-eligibility?course_section_id=` — returns `remaining_slots`, `enrolled_students`

### Uni admin
- `GET /uni-admin/dashboard/gpa-queue`
- `POST /uni-admin/users/{id}/verify-gpa`
- `POST /uni-admin/users/{id}/mark-graduated`
- `GET /uni-admin/dashboard/metrics`

### Super admin
- `GET /super-admin/cert-queue`
- `POST /super-admin/certifications/{id}/verify`
- `PATCH /super-admin/companies/{id}/prestige-tier`
- `PATCH /super-admin/events/{id}/prestige-tier-override`

### Public
- `GET /universities/leaderboard?subject=&page=` — overall or per-subject
- `GET /universities/{id}/rank-history?subject=`
- `GET /subjects` — list of canonical subjects

---

## 10. Schema-Change Summary

### New tables
- `subjects`
- `tag_subjects` (M:N)
- `course_subjects` (M:N)
- `certifications` (reference, ~120 seeded)
- `user_certifications`
- `user_test_scores`
- `user_score_vectors`
- `subject_rankings`
- `recruiter_saved_searches`
- `subscriptions`
- `university_metric_snapshots`
- `user_alumni_snapshots`
- `user_rank_snapshots`
- `saved_candidate_notes`

### Columns added to existing tables
- `users`: `graduation_date`, `gpa_verified`, `gpa_verified_by_id`, `gpa_verified_at`, `gpa_verification_method`, `is_visible_to_recruiters` (`US-UNI-010` toggle, default true)
- `events`: `organizer_id`, `prestige_tier_override`
- `competition_results`: `rank`, `total_participants`
- `companies`: `prestige_tier`
- `badges`: `subject_id`, `professor_name_visible`, `comment`, `course_section_id`
- `courses`: `enrollment_count`, `term`
- `work_experience`: `verified`, `verified_method`, `verified_by_id`, `verified_at`

### Migrations
One Alembic migration per logical group, in order:
1. `add_subjects_taxonomy_and_mappings`
2. `add_certifications_reference_and_user_certs`
3. `add_user_score_vectors_and_rankings`
4. `extend_competition_results_and_events_for_org_tier`
5. `extend_badges_for_subject_gate_and_visibility`
6. `extend_work_experience_for_verification`
7. `add_subscriptions_and_pro_gates`
8. `add_alumni_snapshots_and_rank_history`
9. `add_university_metric_snapshots`
10. `add_saved_candidate_notes_and_recruiter_saved_searches`
11. `seed_subjects_and_certifications`

---

## 11. Frontend Surface Changes

Reusing existing Next.js conventions in `front-main/`:

### New pages
- `/profile/{userId}` — extended with subject-rank stack, bump chart (Pro), what-if (Pro)
- `/universities/leaderboard` — public
- `/universities/{id}` — public uni profile + per-subject leaderboard
- `/recruiter/search` — extended with L2/L3 filters, weights, saved searches
- `/recruiter/saved-searches` — CRUD page
- `/uni-admin/dashboard/metrics` — uni-admin only
- `/uni-admin/dashboard/gpa-queue` — uni-admin only
- `/super-admin/cert-queue` — super-admin only
- `/professor/badges` — issue / view issued
- `/pro` — upgrade landing page
- `/me/certifications` — add / verify own certs

### New components
- `<SubjectRankStack />` — vertical list of subject ranks
- `<RankBumpChart />` — line chart of rank history (Recharts)
- `<ScoreVectorBreakdown />` — radar or breakdown view
- `<WhatIfSimulator />` — Pro
- `<RecruiterFilterBuilder />` — three-layer filter UI
- `<RecruiterWeightsPanel />` — Quick + Advanced
- `<SavedSearchSelector />`
- `<UniversityLeaderboardTable />`
- `<ProUpgradeGate />` — paywall surface

### Service-layer additions (`front-main/services/`)
- `rankingsService.ts` — `getMyRankings`, `getMyRankHistory`, `simulateScore`
- `recruiterSearchService.ts` — extends existing `recruiterService.ts`
- `subscriptionService.ts` — `getMySubscription`, `upgrade`
- `universityRankingsService.ts` — leaderboard, history

---

## 12. Open Questions / Deferred Items

- **Stripe / billing-provider integration** — gates exist, payment flow not in this spec.
- **Direct issuer-API verification** for CFA Institute, ACCA, GARP, AICPA, RHCSA, etc. — defer to v1.x.
- **External ATS connectors** (Greenhouse, Lever, Ashby, Workday) + outbound webhook + CSV export — defer to v1.x.
- **High-school student pipeline** (`US-HS-*`) — separate spec.
- **Document-upload work-experience verification (W3)** — defer to v2.
- **Subject-tag alias layer** — v1 hard-maps Tag → Subject; alias support is a v2 ergonomics improvement.
- **Vocational / trade / aviation / maritime / music certifications** — out of scope.
- **University grade-distribution publication** — explicitly rejected as politically equivalent to selectivity tiers.
- **Multi-language UI for the rankings surfaces** — follow existing i18n conventions; not a new design point.

---

## 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| **Sparse cohorts producing meaningless ranks** (e.g. one med student at a uni) | Cohort cascade for class-rank percentile; `student_count_in_subject ≥ 30` gate for uni leaderboards; "Insufficient data" placeholders elsewhere |
| **Cert-verification queue backlog** | Credly-auto for ~50% of catalog; per-uni admin queue distributes load; super-admin queue is residual; defer direct issuer-API integrations to v1.x |
| **Recruiter search performance under combinatorial gates + weights** | Hash-cache by `(gates+weights+pool_version)`; promote hot dimensions to indexed columns on `user_score_vectors`; pre-filter by gates *before* scoring |
| **What-if simulation cost** | Binary-search the persisted `subject_rankings` index; never persist hypothetical state; cap at 5 deltas per simulation |
| **Score-formula gaming** | Class-rank zero-sum; co-signal gate; verified-only cert/work in default lens; supersedes-rule across cert levels; per-subject prof-badge supply cap; recruiter-tunable weights mean any one gameable dim can be down-weighted |
| **Pro paywall friction reducing free-tier engagement** | Free students still get their own subject ranks + subcohort breakdowns; free employers still get L1 filters + 25 profile views/mo; paywall is on *advanced/cross-user* features only |
| **Bump-chart storage growth** | ~156 MB/yr at 20K students; weekly resolution; older rows compressed to monthly |
| **Selectivity politics returning under another name** | Spec explicitly forbids: no admission_pass_score, no acceptance_rate, no grade-distribution publication, no university-tier multiplier on academic dim |

---

## 14. Implementation Sequencing (~2 days, team-authored)

The `superpowers:writing-plans` skill will produce the detailed implementation plan from this spec. Proposed coarse sequencing for the team:

**Day 1:**
- Track 1: Migrations 1-6 (taxonomy, certs, score-vector, comp-result extensions, badge extensions, work-exp extensions). Seed data.
- Track 2: Score-vector compute service + nightly reconcile job. Unit tests on the formula.
- Track 3: Frontend `SubjectRankStack`, `ScoreVectorBreakdown`, profile page integration.

**Day 2:**
- Track 1: Migrations 7-11 (subscriptions, alumni, rank history, uni metrics, ATS notes). Pro-gate decorator wired.
- Track 2: Recruiter search endpoint with gates + weights, saved-searches CRUD, bulk-stage endpoint.
- Track 3: Frontend `RecruiterFilterBuilder`, `RecruiterWeightsPanel`, `<RankBumpChart />`, `<WhatIfSimulator />`, `/universities/leaderboard`, uni-admin dashboard extension. Paywall components.

QA buffer + integration smoke test at end of Day 2.

---

*End of spec.*
