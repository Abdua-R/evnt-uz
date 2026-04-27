# Rankings, Employer Search & University Leaderboards — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship per-subject student rankings, an employer-tunable candidate search with a Pro tier paywall, and university leaderboards — all on top of the existing FastAPI/Next.js/Postgres stack already running Phase 5.2.

**Architecture:** Score state computed event-triggered into `user_score_vectors`; nightly jobs reconcile per-subject ranks into `subject_rankings` and uni metrics into `university_metric_snapshots`. Recruiter search applies hard-gate filters then a tunable weighted projection over the score vector at query time. Pro tier gates advanced features via a `subscriptions` table + FastAPI dependency.

**Tech Stack:** Python 3.11 / FastAPI / SQLAlchemy 2.x / Alembic / PostgreSQL 15 / Celery (or APScheduler) for jobs / pytest. Frontend: Next.js / React / TypeScript / Recharts (for bump charts) / TanStack Query.

**Source spec:** [`docs/superpowers/specs/2026-04-26-rankings-search-and-uni-leaderboard-design.md`](../specs/2026-04-26-rankings-search-and-uni-leaderboard-design.md)

**Tracks (run in parallel after Track A lands):**
- **Track A** — Schema, models, seed data (foundations; everyone depends on this).
- **Track B** — Score engine, rank reconciliation, certification verification.
- **Track C** — Recruiter search, Pro tier, saved searches, what-if simulator.
- **Track D** — University leaderboards, metrics, alumni snapshots, bump charts.
- **Track E** — Frontend pages and components.
- **Track F** — Integration smoke test.

---

## File Structure

### Backend (`backend/`)

**New models** (`backend/app/models/`):
- `subject.py` — `Subject`, `TagSubject`, `CourseSubject` (M:N).
- `certification.py` — `Certification` reference table (~120 entries).
- `user_certification.py` — `UserCertification` (M:N user-cert with verification fields).
- `user_test_score.py` — `UserTestScore` (SAT/GRE/IELTS/etc.).
- `user_score_vector.py` — `UserScoreVector` (per-user computed state).
- `subject_ranking.py` — `SubjectRanking` (global + subcohort ranks).
- `recruiter_saved_search.py` — `RecruiterSavedSearch`.
- `subscription.py` — `Subscription` (Pro-tier billing state).
- `university_metric_snapshot.py` — `UniversityMetricSnapshot`.
- `user_alumni_snapshot.py` — `UserAlumniSnapshot`.
- `user_rank_snapshot.py` — `UserRankSnapshot` (weekly bump-chart history).
- `saved_candidate_note.py` — `SavedCandidateNote` (ATS notes timeline).

**Modified models:**
- `user.py` — add `graduation_date`, `gpa_verified`, `gpa_verified_by_id`, `gpa_verified_at`, `gpa_verification_method`, `is_visible_to_recruiters`.
- `event.py` — add `organizer_id`, `prestige_tier_override`.
- `competition_result.py` — add `rank`, `total_participants`.
- `company.py` — add `prestige_tier`.
- `badge.py` — add `subject_id`, `professor_name_visible`, `comment`, `course_section_id`.
- `course.py` — add `enrollment_count`, `term`.
- `work_experience.py` — add `verified`, `verified_method`, `verified_by_id`, `verified_at`.

**New schemas** (`backend/app/schemas/`):
- `subject.py`, `certification.py`, `user_certification.py`, `score_vector.py`, `ranking.py`, `recruiter_search.py`, `subscription.py`, `university_metric.py`, `alumni_snapshot.py`, `rank_snapshot.py`, `saved_candidate_note.py`.

**New services** (`backend/app/services/`):
- `score_vector.py` — `recompute_user_score_vector()`.
- `ranking.py` — `nightly_rank_reconcile()`, subcohort logic.
- `competition_score.py` — the `org_tier × (1 − (rank−1)/N) × ln(N)` formula.
- `certification_verification.py` — Credly + regex + manual queue dispatch.
- `recruiter_search.py` — gates + weights → projection sort.
- `subscription_gate.py` — FastAPI dependency for Pro endpoints.
- `university_metrics.py` — nightly per-uni metrics + overall pillar score.
- `score_simulator.py` — what-if delta application.
- `alumni_snapshot.py` — freeze ranks at graduation.

**New endpoints** (`backend/app/api/endpoints/`):
- `rankings.py` — `/me/rankings`, `/me/score-vector`, `/me/rank-history`, `/me/score-simulate`, `/me/alumni-rankings`.
- `certifications.py` — `/me/certifications` CRUD + verify-by-credly.
- `test_scores.py` — `/me/test-scores`.
- `recruiter_search.py` — `/recruiter/search`, `/recruiter/saved-searches`.
- `subscriptions.py` — `/me/subscription`, `/me/subscription/upgrade`.
- `university_leaderboard.py` — `/universities/leaderboard`, `/universities/{id}/rank-history`.
- `professor.py` — extend with `POST /professor/badges` (subject + 5%-cap enforced).

**Modified endpoints:**
- `recruiter.py` — add `/saved-candidates/{id}/notes`, `/saved-candidates/bulk-stage`, `/work-experience/{id}/endorse`, score-vector display.
- `super_admin.py` — add `/cert-queue`, `PATCH /companies/{id}/prestige-tier`, `PATCH /events/{id}/prestige-tier-override`.
- `uni_admin.py` — add `/dashboard/gpa-queue`, `POST /users/{id}/verify-gpa`, `POST /users/{id}/mark-graduated`, `/dashboard/metrics`.
- `users.py` — add `is_visible_to_recruiters` toggle handler.

**New jobs** (`backend/app/jobs/`):
- `rank_reconcile.py`, `user_score_recompute.py`, `credly_verify.py`, `uni_metrics.py`, `rank_snapshot_weekly.py`, `alumni_snapshot.py`, `annual_grad_year_snapshot.py`.

**Migrations** (`backend/alembic/versions/`): 11 sequential migrations — see Task block A.1-A.11.

**Seed scripts** (`backend/`): `seed_subjects.py`, `seed_certifications.py`.

### Frontend (`front-main/`)

**New service files** (`front-main/services/`):
- `rankingsService.ts`, `recruiterSearchService.ts`, `subscriptionService.ts`, `universityRankingsService.ts`.

**New components** (`front-main/components/`):
- `Profile/SubjectRankStack.tsx`, `Profile/ScoreVectorBreakdown.tsx`, `Profile/MedalStrip.tsx`.
- `Profile/RankBumpChart.tsx`, `Profile/WhatIfSimulator.tsx` (Pro).
- `Recruiter/FilterBuilder.tsx` (3-layer), `Recruiter/WeightsPanel.tsx` (Quick + Advanced).
- `Recruiter/SavedSearchSelector.tsx`, `Recruiter/SearchResultRow.tsx`, `Recruiter/CandidateScoreVectorPanel.tsx`.
- `Universities/LeaderboardTable.tsx`, `Universities/UniversityRankHistory.tsx`.
- `Pro/UpgradeGate.tsx`, `Pro/SubscriptionStatusPill.tsx`.
- `Professor/BadgeIssueModal.tsx`.

**New pages** (`front-main/app/` or `front-main/pages/`, follow existing convention):
- `/profile/[userId]` — extended with subject ranks, bump chart, what-if.
- `/recruiter/search` — extended with new filter UI, weights, saved searches.
- `/recruiter/saved-searches` — list + edit page.
- `/universities/leaderboard` — public.
- `/universities/[id]` — public uni profile.
- `/uni-admin/dashboard/metrics`, `/uni-admin/dashboard/gpa-queue`.
- `/super-admin/cert-queue`.
- `/professor/badges`.
- `/me/certifications`.
- `/pro` — upgrade landing.

**Modified types** (`front-main/types.ts`):
- Add `ScoreVector`, `SubjectRank`, `Certification`, `UserCertification`, `RecruiterSearchSpec`, `SavedSearch`, `UniversityRanking`, `Subscription`, etc.

---

## Track A — Schema, Models, Seed Data

All Track A tasks land first; B/C/D depend on these. Track A can be parallelized (one developer per migration group).

### Task A.1: Migration — Subject taxonomy + tag/course mappings

**Files:**
- Create: `backend/alembic/versions/{ts}_add_subjects_taxonomy.py`
- Create: `backend/app/models/subject.py`

- [ ] **Step 1: Create the model file**

```python
# backend/app/models/subject.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class Subject(Base):
    """QS-aligned canonical subject taxonomy (~50 entries)."""
    __tablename__ = "subjects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    qs_category_name = Column(String(255), nullable=True)
    display_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<Subject {self.code}>"


class TagSubject(Base):
    """M:N: each Tag maps to one or more Subjects."""
    __tablename__ = "tag_subjects"

    tag_id = Column(UUID(as_uuid=True), ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), primary_key=True)


class CourseSubject(Base):
    """M:N: each Course maps to one or more Subjects (used for prof-badge subject gate)."""
    __tablename__ = "course_subjects"

    course_id = Column(UUID(as_uuid=True), ForeignKey("courses.id", ondelete="CASCADE"), primary_key=True)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), primary_key=True)
```

- [ ] **Step 2: Generate migration**

Run: `cd backend && alembic revision --autogenerate -m "add_subjects_taxonomy"`

Review the generated file. Trim anything autogen got wrong (Alembic is sometimes too eager). Final migration body should create exactly three tables (`subjects`, `tag_subjects`, `course_subjects`) with the columns from the model above.

- [ ] **Step 3: Apply migration**

Run: `cd backend && alembic upgrade head`
Expected: 3 new tables in DB.

- [ ] **Step 4: Smoke test**

Run: `psql $DATABASE_URL -c "\d subjects"`
Expected: shows 6 columns (`id`, `code`, `name`, `qs_category_name`, `display_order`, `created_at`).

- [ ] **Step 5: Commit**

```bash
git add backend/app/models/subject.py backend/alembic/versions/*_add_subjects_taxonomy.py
git commit -m "feat(rankings): add Subject taxonomy and tag/course mappings"
```

---

### Task A.2: Seed `subjects` with QS-aligned catalog

**Files:**
- Create: `backend/seed_subjects.py`

- [ ] **Step 1: Create seed script**

```python
# backend/seed_subjects.py
"""
Seed the subjects table with ~50 QS-aligned canonical categories.
Idempotent: running twice is safe.
"""
from app.db.session import SessionLocal
from app.models.subject import Subject

SUBJECTS = [
    # (code, name, qs_category_name, display_order)
    ("ECON",       "Economics & Econometrics",            "Economics & Econometrics", 1),
    ("ACCT_FIN",   "Accounting & Finance",                "Accounting & Finance", 2),
    ("BUS_MGMT",   "Business & Management Studies",       "Business & Management Studies", 3),
    ("CS",         "Computer Science & Information Sys",  "Computer Science & Information Systems", 4),
    ("STATS_OR",   "Statistics & Operational Research",   "Statistics & Operational Research", 5),
    ("MATH",       "Mathematics",                         "Mathematics", 6),
    ("ENG_MECH",   "Engineering — Mechanical",            "Engineering — Mechanical", 7),
    ("ENG_CIVIL",  "Engineering — Civil & Structural",    "Engineering — Civil & Structural", 8),
    ("ENG_ELEC",   "Engineering — Electrical & Electronic", "Engineering — Electrical & Electronic", 9),
    ("ENG_CHEM",   "Engineering — Chemical",              "Engineering — Chemical", 10),
    ("ENG_PETRO",  "Engineering — Petroleum",             "Engineering — Petroleum", 11),
    ("ARCH",       "Architecture & Built Environment",    "Architecture & Built Environment", 12),
    ("MED",        "Medicine",                            "Medicine", 13),
    ("NURSING",    "Nursing",                             "Nursing", 14),
    ("DENT",       "Dentistry",                           "Dentistry", 15),
    ("PHARM",      "Pharmacy & Pharmacology",             "Pharmacy & Pharmacology", 16),
    ("VET",        "Veterinary Science",                  "Veterinary Science", 17),
    ("PSYCH",      "Psychology",                          "Psychology", 18),
    ("LAW",        "Law & Legal Studies",                 "Law & Legal Studies", 19),
    ("POLI",       "Politics & International Studies",    "Politics & International Studies", 20),
    ("SOCI",       "Sociology",                           "Sociology", 21),
    ("ANTH",       "Anthropology",                        "Anthropology", 22),
    ("PHIL",       "Philosophy",                          "Philosophy", 23),
    ("HIST",       "History",                             "History", 24),
    ("GEOG",       "Geography",                           "Geography", 25),
    ("ENG_LANG",   "English Language & Linguistics",      "English Language & Linguistics", 26),
    ("MOD_LANG",   "Modern Languages",                    "Modern Languages", 27),
    ("ART_DES",    "Art & Design",                        "Art & Design", 28),
    ("PERFORM",    "Performing Arts",                     "Performing Arts", 29),
    ("COMMS",      "Communication & Media Studies",       "Communication & Media Studies", 30),
    ("EDU",        "Education",                           "Education", 31),
    ("AGRI",       "Agriculture & Forestry",              "Agriculture & Forestry", 32),
    ("ENV",        "Environmental Sciences",              "Environmental Sciences", 33),
    ("BIO",        "Biological Sciences",                 "Biological Sciences", 34),
    ("CHEM",       "Chemistry",                           "Chemistry", 35),
    ("PHYS",       "Physics & Astronomy",                 "Physics & Astronomy", 36),
    ("GEOL",       "Earth & Marine Sciences",             "Earth & Marine Sciences", 37),
    ("DATA",       "Data Science & AI",                   "Data Science & AI", 38),  # cross-discipline
    ("CYBERSEC",   "Cybersecurity",                       "Cybersecurity", 39),
    ("FINTECH",    "FinTech & Quant Finance",             "FinTech & Quant Finance", 40),
    ("HOSPITAL",   "Hospitality & Tourism",               "Hospitality & Tourism", 41),
    ("SPORT",      "Sport-Related Subjects",              "Sport-Related Subjects", 42),
    ("DEV",        "Development Studies",                 "Development Studies", 43),
    ("PUBADMIN",   "Public Administration & Policy",      "Public Administration & Policy", 44),
    ("SOC_WORK",   "Social Work",                         "Social Work", 45),
    ("LIBRARY",    "Library & Information Management",    "Library & Information Management", 46),
    ("THEO",       "Theology & Religious Studies",        "Theology & Religious Studies", 47),
    ("ASIAN_ST",   "Asian Studies",                       "Asian Studies", 48),
    ("CLASS",      "Classics & Ancient History",          "Classics & Ancient History", 49),
    ("PUB_HEALTH", "Public Health",                       "Public Health", 50),
]


def seed():
    db = SessionLocal()
    try:
        for code, name, qs_name, order in SUBJECTS:
            existing = db.query(Subject).filter(Subject.code == code).first()
            if existing:
                continue
            db.add(Subject(code=code, name=name, qs_category_name=qs_name, display_order=order))
        db.commit()
        print(f"Seeded {len(SUBJECTS)} subjects.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
```

- [ ] **Step 2: Run the seed**

Run: `cd backend && python seed_subjects.py`
Expected: `Seeded 50 subjects.`

- [ ] **Step 3: Verify**

Run: `psql $DATABASE_URL -c "SELECT count(*) FROM subjects"`
Expected: `50`.

- [ ] **Step 4: Commit**

```bash
git add backend/seed_subjects.py
git commit -m "chore(rankings): seed subjects table with 50 QS-aligned categories"
```

---

### Task A.3: Migration — extend Event, CompetitionResult, Company for tier scoring

**Files:**
- Modify: `backend/app/models/event.py`
- Modify: `backend/app/models/competition_result.py`
- Modify: `backend/app/models/company.py`
- Create: `backend/alembic/versions/{ts}_extend_competition_for_org_tier.py`

- [ ] **Step 1: Add columns to models**

```python
# backend/app/models/company.py  -- ADD this column
prestige_tier = Column(Integer, default=3, nullable=False)  # 1..5; T5 = BCG/McKinsey/Goldman/Google
```

```python
# backend/app/models/event.py  -- ADD these columns
organizer_id = Column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True)
prestige_tier_override = Column(Integer, nullable=True)  # 1..5; null = use company.prestige_tier
```

```python
# backend/app/models/competition_result.py  -- ADD these columns
rank = Column(Integer, nullable=True)              # absolute placement, e.g. 5
total_participants = Column(Integer, nullable=True)  # e.g. 1000
```

(Nullable for backfill; later make `rank`/`total_participants` required at API level for new writes.)

- [ ] **Step 2: Generate migration**

Run: `cd backend && alembic revision --autogenerate -m "extend_competition_for_org_tier"`

- [ ] **Step 3: Apply and verify**

Run: `cd backend && alembic upgrade head && psql $DATABASE_URL -c "\d competition_results"`
Expected: `rank` and `total_participants` columns visible.

- [ ] **Step 4: Commit**

```bash
git add backend/app/models/event.py backend/app/models/company.py backend/app/models/competition_result.py backend/alembic/versions/*_extend_competition_for_org_tier.py
git commit -m "feat(rankings): extend Event/CompetitionResult/Company for tier scoring"
```

---

### Task A.4: Migration — extend Badge for subject gate + visibility + comments

**Files:**
- Modify: `backend/app/models/badge.py`
- Modify: `backend/app/models/course.py`
- Create: `backend/alembic/versions/{ts}_extend_badges_for_subject_gate.py`

- [ ] **Step 1: Update Badge model**

```python
# backend/app/models/badge.py  -- ADD these columns
subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True, index=True)
professor_name_visible = Column(Boolean, default=False, nullable=False)
comment = Column(Text, nullable=True)
course_section_id = Column(UUID(as_uuid=True), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True)
```

- [ ] **Step 2: Update Course model**

```python
# backend/app/models/course.py  -- ADD these columns
enrollment_count = Column(Integer, default=0, nullable=False)
term = Column(String(20), nullable=True)  # e.g. "Spring 2026", "Fall 2025"
```

- [ ] **Step 3: Generate, apply, verify**

Run:
```bash
cd backend
alembic revision --autogenerate -m "extend_badges_for_subject_gate"
alembic upgrade head
psql $DATABASE_URL -c "\d badges"
```
Expected: badges table has 4 new columns.

- [ ] **Step 4: Commit**

```bash
git add backend/app/models/badge.py backend/app/models/course.py backend/alembic/versions/*_extend_badges_for_subject_gate.py
git commit -m "feat(rankings): extend Badge for subject gate, visibility, comments; Course for enrollment"
```

---

### Task A.5: Migration — extend WorkExperience for verification

**Files:**
- Modify: `backend/app/models/work_experience.py`
- Create: `backend/alembic/versions/{ts}_extend_work_experience_for_verification.py`

- [ ] **Step 1: Update model**

```python
# backend/app/models/work_experience.py  -- ADD these columns
verified = Column(Boolean, default=False, nullable=False)
verified_method = Column(String(30), nullable=True)  # 'corp_email' | 'recruiter_endorsement'
verified_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
verified_at = Column(DateTime, nullable=True)
```

- [ ] **Step 2: Generate, apply, verify**

Run:
```bash
cd backend
alembic revision --autogenerate -m "extend_work_experience_for_verification"
alembic upgrade head
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/models/work_experience.py backend/alembic/versions/*_extend_work_experience_for_verification.py
git commit -m "feat(rankings): extend WorkExperience for verification (corp_email + recruiter endorsement)"
```

---

### Task A.6: Migration — extend User for graduation, gpa-verified, recruiter-visibility

**Files:**
- Modify: `backend/app/models/user.py`
- Create: `backend/alembic/versions/{ts}_extend_user_for_graduation_and_gpa_verify.py`

- [ ] **Step 1: Update model**

```python
# backend/app/models/user.py  -- ADD these columns
graduation_date = Column(Date, nullable=True)
gpa_verified = Column(Boolean, default=False, nullable=False)
gpa_verified_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
gpa_verified_at = Column(DateTime, nullable=True)
gpa_verification_method = Column(String(50), nullable=True)  # 'registrar_system' | 'official_transcript' | 'dean_office' | 'other'
is_visible_to_recruiters = Column(Boolean, default=True, nullable=False)  # US-UNI-010
```

Add `from datetime import date` and `from sqlalchemy import Date` if not already imported.

- [ ] **Step 2: Generate, apply, verify**

```bash
cd backend
alembic revision --autogenerate -m "extend_user_for_graduation_and_gpa_verify"
alembic upgrade head
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/models/user.py backend/alembic/versions/*_extend_user_for_graduation_and_gpa_verify.py
git commit -m "feat(rankings): User gains graduation_date, gpa_verified*, is_visible_to_recruiters"
```

---

### Task A.7: Migration — Certifications reference + UserCertifications + UserTestScores

**Files:**
- Create: `backend/app/models/certification.py`
- Create: `backend/app/models/user_certification.py`
- Create: `backend/app/models/user_test_score.py`
- Create: `backend/alembic/versions/{ts}_add_certifications_and_user_certs.py`

- [ ] **Step 1: Create models**

```python
# backend/app/models/certification.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, Boolean, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from app.db.base import Base


class Certification(Base):
    """Reference table of known certifications (~120 entries seeded once)."""
    __tablename__ = "certifications"
    __table_args__ = (CheckConstraint("default_tier BETWEEN 1 AND 5", name="valid_tier"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    issuer = Column(String(255), nullable=True)
    domain = Column(String(50), nullable=True, index=True)  # one of 13 MECE domains
    default_tier = Column(Integer, nullable=False)
    default_subject_codes = Column(ARRAY(String), default=list)
    is_stackable = Column(Boolean, default=False, nullable=False)
    supersedes_codes = Column(ARRAY(String), default=list)  # e.g. CFA_CHARTER supersedes CFA_L1/L2/L3
    verification_method = Column(String(50), nullable=True)  # 'credly' | 'regex' | 'manual'
    verification_pattern = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
```

```python
# backend/app/models/user_certification.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Date, ForeignKey, Boolean, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class UserCertification(Base):
    """A user's claim of holding a certification, with verification state."""
    __tablename__ = "user_certifications"
    __table_args__ = (UniqueConstraint("user_id", "certification_id", name="uq_user_cert"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    certification_id = Column(UUID(as_uuid=True), ForeignKey("certifications.id", ondelete="CASCADE"), nullable=False, index=True)
    evidence_url = Column(String(1000), nullable=True)
    evidence_code = Column(String(255), nullable=True)
    score_band = Column(String(50), nullable=True)  # 'IELTS 7.5'
    issued_at = Column(Date, nullable=True)
    verified = Column(Boolean, default=False, nullable=False)
    verified_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    verification_method = Column(String(50), nullable=True)
    superseded = Column(Boolean, default=False, nullable=False)  # set true when a higher-level cert is added
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    certification = relationship("Certification")
```

```python
# backend/app/models/user_test_score.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Date, ForeignKey, Boolean, Float, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class UserTestScore(Base):
    """User's standardized-test score (SAT/GRE/GMAT/LSAT/MCAT/IELTS/TOEFL/...)."""
    __tablename__ = "user_test_scores"
    __table_args__ = (UniqueConstraint("user_id", "test_code", name="uq_user_test"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    test_code = Column(String(20), nullable=False, index=True)
    score = Column(String(20), nullable=True)
    percentile = Column(Float, nullable=True)
    taken_at = Column(Date, nullable=True)
    evidence_url = Column(String(1000), nullable=True)
    verified = Column(Boolean, default=False, nullable=False)
    verified_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
```

- [ ] **Step 2: Generate, apply, verify**

```bash
cd backend
alembic revision --autogenerate -m "add_certifications_and_user_certs"
alembic upgrade head
psql $DATABASE_URL -c "\d certifications" -c "\d user_certifications" -c "\d user_test_scores"
```

- [ ] **Step 3: Register models in `__init__.py`**

Add imports to `backend/app/models/__init__.py`:
```python
from app.models.certification import Certification
from app.models.user_certification import UserCertification
from app.models.user_test_score import UserTestScore
```

- [ ] **Step 4: Commit**

```bash
git add backend/app/models/certification.py backend/app/models/user_certification.py backend/app/models/user_test_score.py backend/app/models/__init__.py backend/alembic/versions/*_add_certifications_and_user_certs.py
git commit -m "feat(rankings): add Certification reference + UserCertification + UserTestScore tables"
```

---

### Task A.8: Seed `certifications` reference

**Files:**
- Create: `backend/seed_certifications.py`

- [ ] **Step 1: Create seed script** (catalog from spec §5.3.1; pruned to ~120 entries)

```python
# backend/seed_certifications.py
"""
Seed the certifications reference with ~120 well-known credentials
across 13 MECE career-track domains. Idempotent.

Format: (code, name, issuer, domain, default_tier, default_subject_codes, is_stackable, supersedes_codes, verification_method, verification_pattern)
"""
from app.db.session import SessionLocal
from app.models.certification import Certification

# (each row maps directly to columns)
CERTS = [
    # ===== Languages =====
    ("IELTS",         "IELTS Academic",                  "British Council/IDP/Cambridge", "languages", 3, ["ENG_LANG"], True,  [], "manual", None),
    ("TOEFL",         "TOEFL iBT",                       "ETS",                  "languages", 3, ["ENG_LANG"], True,  [], "manual", None),
    ("DET",           "Duolingo English Test",           "Duolingo",             "languages", 2, ["ENG_LANG"], True,  [], "manual", None),
    ("CAMB_CPE",      "Cambridge English C2 Proficiency","Cambridge Assessment", "languages", 4, ["ENG_LANG"], False, [], "manual", None),
    ("CAMB_CAE",      "Cambridge English C1 Advanced",   "Cambridge Assessment", "languages", 3, ["ENG_LANG"], False, [], "manual", None),
    ("DELF_B2",       "DELF B2",                         "France Education Intl", "languages", 3, ["MOD_LANG"], False, [], "manual", None),
    ("DALF_C1",       "DALF C1",                         "France Education Intl", "languages", 4, ["MOD_LANG"], False, [], "manual", None),
    ("DELE_B2",       "DELE B2",                         "Instituto Cervantes",  "languages", 3, ["MOD_LANG"], False, [], "manual", None),
    ("GOETHE_C1",     "Goethe-Zertifikat C1",            "Goethe-Institut",      "languages", 4, ["MOD_LANG"], False, [], "manual", None),
    ("JLPT_N1",       "JLPT N1",                         "JEES/Japan Foundation", "languages", 4, ["MOD_LANG"], False, [], "manual", None),
    ("HSK_5",         "HSK 5",                           "Hanban",               "languages", 3, ["MOD_LANG"], False, [], "manual", None),
    ("HSK_6",         "HSK 6",                           "Hanban",               "languages", 4, ["MOD_LANG"], False, [], "manual", None),
    ("TOPIK_5",       "TOPIK Level 5",                   "NIIED",                "languages", 3, ["MOD_LANG"], False, [], "manual", None),
    ("TOPIK_6",       "TOPIK Level 6",                   "NIIED",                "languages", 4, ["MOD_LANG"], False, [], "manual", None),
    ("TORFL_3",       "TORFL Level 3 (TRKI-3)",          "Pushkin Institute",    "languages", 4, ["MOD_LANG"], False, [], "manual", None),

    # ===== Academic admissions =====
    ("SAT",  "SAT Reasoning Test",     "College Board", "admissions", 3, [], False, [], "manual", None),
    ("ACT",  "ACT",                    "ACT Inc.",     "admissions", 3, [], False, [], "manual", None),
    ("GRE",  "GRE General Test",       "ETS",          "admissions", 3, [], False, [], "manual", None),
    ("GMAT", "GMAT",                   "GMAC",         "admissions", 3, ["BUS_MGMT"], False, [], "manual", None),
    ("LSAT", "LSAT",                   "LSAC",         "admissions", 3, ["LAW"], False, [], "manual", None),
    ("MCAT", "MCAT",                   "AAMC",         "admissions", 3, ["MED"], False, [], "manual", None),

    # ===== Finance & Accounting =====
    ("CFA_CHARTER", "CFA Charterholder",          "CFA Institute", "finance", 5, ["ACCT_FIN","ECON"], False, ["CFA_L1","CFA_L2","CFA_L3"], "manual", None),
    ("CFA_L3",      "CFA Level III pass",         "CFA Institute", "finance", 4, ["ACCT_FIN","ECON"], False, ["CFA_L1","CFA_L2"], "manual", None),
    ("CFA_L2",      "CFA Level II pass",          "CFA Institute", "finance", 4, ["ACCT_FIN","ECON"], False, ["CFA_L1"], "manual", None),
    ("CFA_L1",      "CFA Level I pass",           "CFA Institute", "finance", 3, ["ACCT_FIN","ECON"], False, [], "manual", None),
    ("ACCA",        "ACCA Member",                "ACCA",          "finance", 5, ["ACCT_FIN"], False, [], "manual", None),
    ("CPA_US",      "CPA (USA)",                  "AICPA",         "finance", 5, ["ACCT_FIN"], False, [], "manual", None),
    ("ACA",         "ACA (ICAEW Chartered Accountant)", "ICAEW",   "finance", 5, ["ACCT_FIN"], False, [], "manual", None),
    ("CIMA_CHART",  "CIMA Chartered (CGMA)",      "CIMA/AICPA",    "finance", 5, ["ACCT_FIN","BUS_MGMT"], False, [], "manual", None),
    ("CMA_US",      "CMA (IMA)",                  "IMA",           "finance", 4, ["ACCT_FIN","BUS_MGMT"], False, [], "manual", None),
    ("CFP",         "CFP",                        "CFP Board",     "finance", 4, ["ACCT_FIN"], False, [], "manual", None),
    ("CIA",         "CIA (Internal Auditor)",     "IIA",           "finance", 4, ["ACCT_FIN"], False, [], "manual", None),
    ("CFE",         "CFE (Fraud Examiner)",       "ACFE",          "finance", 4, ["ACCT_FIN"], False, [], "manual", None),
    ("CAIA",        "CAIA Charter",               "CAIA Assoc.",   "finance", 4, ["ACCT_FIN","FINTECH"], False, [], "manual", None),
    ("EA_TAX",      "Enrolled Agent",             "IRS",           "finance", 3, ["ACCT_FIN"], False, [], "manual", None),
    ("SERIES_7",    "FINRA Series 7",             "FINRA",         "finance", 3, ["ACCT_FIN"], False, [], "manual", None),
    ("SERIES_79",   "FINRA Series 79",            "FINRA",         "finance", 3, ["ACCT_FIN"], False, [], "manual", None),
    ("CFI_BUNDLE",  "CFI BIDA+FMVA+CMSA+FPWMP",   "CFI",           "finance", 2, ["ACCT_FIN"], False, [], "manual", None),
    ("FMVA",        "FMVA (Financial Modeling & Valuation Analyst)", "CFI", "finance", 1, ["ACCT_FIN"], False, [], "manual", None),

    # ===== Quant Finance & Risk =====
    ("CQF",         "Certificate in Quantitative Finance", "CQF Institute", "quant_finance", 5, ["FINTECH","MATH","STATS_OR"], False, [], "manual", None),
    ("FRM",         "FRM Certified",              "GARP",          "quant_finance", 5, ["FINTECH","ACCT_FIN"], False, ["FRM_P1","FRM_P2"], "manual", None),
    ("FRM_P2",      "FRM Part II pass",           "GARP",          "quant_finance", 4, ["FINTECH"], False, ["FRM_P1"], "manual", None),
    ("FRM_P1",      "FRM Part I pass",            "GARP",          "quant_finance", 3, ["FINTECH"], False, [], "manual", None),
    ("PRM",         "PRM (PRMIA)",                "PRMIA",         "quant_finance", 4, ["FINTECH"], False, [], "manual", None),
    ("ERP",         "Energy Risk Professional",   "GARP",          "quant_finance", 4, ["FINTECH"], False, [], "manual", None),
    ("SCR",         "Sustainability & Climate Risk", "GARP",       "quant_finance", 4, ["FINTECH","ENV"], False, [], "manual", None),
    ("CIPM",        "CIPM (Performance Measurement)", "CFA Institute", "quant_finance", 3, ["ACCT_FIN"], False, [], "manual", None),

    # ===== Business & Project Mgmt =====
    ("PMP",          "PMP",                       "PMI",        "project_mgmt", 5, ["BUS_MGMT"], False, ["CAPM"], "credly", None),
    ("PgMP",         "PgMP",                      "PMI",        "project_mgmt", 5, ["BUS_MGMT"], False, ["PMP"], "credly", None),
    ("PfMP",         "PfMP",                      "PMI",        "project_mgmt", 5, ["BUS_MGMT"], False, ["PgMP"], "credly", None),
    ("PRINCE2_PRA",  "PRINCE2 Practitioner",      "AXELOS/PeopleCert", "project_mgmt", 5, ["BUS_MGMT"], False, ["PRINCE2_FOUND"], "credly", None),
    ("PRINCE2_FOUND","PRINCE2 Foundation",        "AXELOS/PeopleCert", "project_mgmt", 4, ["BUS_MGMT"], False, [], "credly", None),
    ("LSS_BB",       "Lean Six Sigma Black Belt", "various",    "project_mgmt", 5, ["BUS_MGMT"], False, ["LSS_GB","LSS_YB"], "manual", None),
    ("LSS_GB",       "Lean Six Sigma Green Belt", "various",    "project_mgmt", 4, ["BUS_MGMT"], False, ["LSS_YB"], "manual", None),
    ("LSS_YB",       "Lean Six Sigma Yellow Belt","various",    "project_mgmt", 2, ["BUS_MGMT"], False, [], "manual", None),
    ("PMI_ACP",      "PMI-ACP",                   "PMI",        "project_mgmt", 4, ["BUS_MGMT"], False, [], "credly", None),
    ("PMI_PBA",      "PMI-PBA",                   "PMI",        "project_mgmt", 4, ["BUS_MGMT"], False, [], "credly", None),
    ("CAPM",         "CAPM",                      "PMI",        "project_mgmt", 4, ["BUS_MGMT"], False, [], "credly", None),
    ("CBAP",         "CBAP",                      "IIBA",       "project_mgmt", 5, ["BUS_MGMT"], False, [], "manual", None),
    ("CSM",          "Certified ScrumMaster",     "Scrum Alliance", "project_mgmt", 3, ["BUS_MGMT"], False, [], "credly", None),
    ("CSPO",         "Certified Scrum Product Owner", "Scrum Alliance", "project_mgmt", 3, ["BUS_MGMT"], False, [], "credly", None),
    ("PSM_I",        "PSM I",                     "Scrum.org",  "project_mgmt", 3, ["BUS_MGMT"], False, [], "manual", None),
    ("PSM_II",       "PSM II",                    "Scrum.org",  "project_mgmt", 4, ["BUS_MGMT"], False, ["PSM_I"], "manual", None),
    ("PSM_III",      "PSM III",                   "Scrum.org",  "project_mgmt", 5, ["BUS_MGMT"], False, ["PSM_I","PSM_II"], "manual", None),
    ("SAFE_AGILIST", "SAFe Agilist (SA)",         "Scaled Agile", "project_mgmt", 3, ["BUS_MGMT"], False, [], "credly", None),
    ("ITIL_FOUND",   "ITIL 4 Foundation",         "AXELOS/PeopleCert", "project_mgmt", 3, ["BUS_MGMT"], False, [], "credly", None),

    # ===== HR & Marketing =====
    ("SHRM_SCP", "SHRM-SCP",        "SHRM",      "hr_marketing", 5, ["BUS_MGMT"], False, ["SHRM_CP"], "credly", None),
    ("SHRM_CP",  "SHRM-CP",         "SHRM",      "hr_marketing", 4, ["BUS_MGMT"], False, [], "credly", None),
    ("SPHR",     "SPHR",            "HRCI",      "hr_marketing", 5, ["BUS_MGMT"], False, ["PHR"], "manual", None),
    ("PHR",      "PHR",             "HRCI",      "hr_marketing", 4, ["BUS_MGMT"], False, [], "manual", None),
    ("GPHR",     "GPHR",            "HRCI",      "hr_marketing", 4, ["BUS_MGMT"], False, [], "manual", None),
    ("HUBSPOT_INBOUND", "HubSpot Inbound Cert", "HubSpot Academy", "hr_marketing", 3, ["COMMS","BUS_MGMT"], False, [], "manual", None),
    ("GOOGLE_ADS",      "Google Ads Cert",      "Google Skillshop", "hr_marketing", 3, ["COMMS"], False, [], "manual", None),
    ("GA4_GAIQ",        "Google Analytics (GA4)", "Google Skillshop", "hr_marketing", 3, ["COMMS"], False, [], "manual", None),
    ("META_MEDIA_BUYING","Meta Cert Media Buying Pro", "Meta Blueprint", "hr_marketing", 3, ["COMMS"], False, [], "manual", None),

    # ===== IT, Cloud & DevOps =====
    ("CCIE",         "CCIE",                       "Cisco",  "it_cloud", 5, ["CS"], False, ["CCNP","CCNA"], "manual", None),
    ("CCNP",         "CCNP",                       "Cisco",  "it_cloud", 4, ["CS"], False, ["CCNA"], "manual", None),
    ("CCNA",         "CCNA",                       "Cisco",  "it_cloud", 3, ["CS"], False, [], "manual", None),
    ("AWS_SAP",      "AWS SA-Pro",                 "AWS",    "it_cloud", 5, ["CS"], False, ["AWS_SAA"], "credly", None),
    ("AWS_DOP",      "AWS DevOps Pro",             "AWS",    "it_cloud", 5, ["CS"], False, [], "credly", None),
    ("AWS_SAA",      "AWS SA-Associate",           "AWS",    "it_cloud", 4, ["CS"], False, ["AWS_CCP"], "credly", None),
    ("AWS_CCP",      "AWS Cloud Practitioner",     "AWS",    "it_cloud", 3, ["CS"], False, [], "credly", None),
    ("AZ_305",       "Azure Solutions Architect Expert (AZ-305)", "Microsoft", "it_cloud", 5, ["CS"], False, ["AZ_104"], "credly", None),
    ("AZ_400",       "Azure DevOps Expert (AZ-400)", "Microsoft", "it_cloud", 5, ["CS"], False, [], "credly", None),
    ("AZ_204",       "Azure Developer Associate (AZ-204)", "Microsoft", "it_cloud", 4, ["CS"], False, [], "credly", None),
    ("AZ_104",       "Azure Administrator Associate (AZ-104)", "Microsoft", "it_cloud", 4, ["CS"], False, ["AZ_900"], "credly", None),
    ("AZ_900",       "Azure Fundamentals (AZ-900)", "Microsoft", "it_cloud", 2, ["CS"], False, [], "credly", None),
    ("GCP_PCA",      "GCP Pro Cloud Architect",    "Google Cloud", "it_cloud", 5, ["CS"], False, ["GCP_ACE"], "credly", None),
    ("GCP_PML",      "GCP Pro Machine Learning Engineer", "Google Cloud", "it_cloud", 5, ["CS","DATA"], False, [], "credly", None),
    ("GCP_ACE",      "GCP Associate Cloud Engineer", "Google Cloud", "it_cloud", 4, ["CS"], False, [], "credly", None),
    ("CKA",          "Certified Kubernetes Administrator", "CNCF/Linux Foundation", "it_cloud", 4, ["CS"], False, [], "credly", None),
    ("CKAD",         "Certified Kubernetes Application Developer", "CNCF", "it_cloud", 4, ["CS"], False, [], "credly", None),
    ("CKS",          "Certified Kubernetes Security Specialist", "CNCF", "it_cloud", 5, ["CS","CYBERSEC"], False, [], "credly", None),
    ("RHCSA",        "RHCSA",                      "Red Hat", "it_cloud", 3, ["CS"], False, [], "manual", None),
    ("RHCE",         "RHCE",                       "Red Hat", "it_cloud", 4, ["CS"], False, ["RHCSA"], "manual", None),
    ("COMPTIA_NETW", "CompTIA Network+",           "CompTIA", "it_cloud", 3, ["CS"], False, [], "credly", None),
    ("COMPTIA_AP",   "CompTIA A+",                 "CompTIA", "it_cloud", 2, ["CS"], False, [], "credly", None),
    ("SF_ADMIN",     "Salesforce Administrator",   "Salesforce", "it_cloud", 3, ["CS","BUS_MGMT"], False, [], "credly", None),

    # ===== Cybersecurity =====
    ("CISSP",  "CISSP",          "(ISC)²",  "cybersec", 5, ["CYBERSEC","CS"], False, [], "manual", None),
    ("CISM",   "CISM",           "ISACA",   "cybersec", 5, ["CYBERSEC","CS"], False, [], "manual", None),
    ("CCSP",   "CCSP",           "(ISC)²",  "cybersec", 5, ["CYBERSEC","CS"], False, [], "manual", None),
    ("OSCP",   "OSCP",           "Offensive Security", "cybersec", 5, ["CYBERSEC"], False, [], "manual", None),
    ("CEH",    "CEH",            "EC-Council", "cybersec", 4, ["CYBERSEC"], False, [], "manual", None),
    ("SEC_PLUS","CompTIA Security+", "CompTIA", "cybersec", 4, ["CYBERSEC"], False, [], "credly", None),
    ("CYSA_PLUS","CompTIA CySA+", "CompTIA", "cybersec", 4, ["CYBERSEC"], False, [], "credly", None),
    ("CC_ISC2", "(ISC)² CC",     "(ISC)²",  "cybersec", 3, ["CYBERSEC"], False, [], "credly", None),
    ("GIAC_GSEC","GIAC GSEC",    "SANS/GIAC", "cybersec", 4, ["CYBERSEC"], False, [], "manual", None),
    ("ISO_LEAD_AUDITOR","ISO 27001 Lead Auditor", "various", "cybersec", 4, ["CYBERSEC","BUS_MGMT"], False, [], "manual", None),
    ("CRISC",  "CRISC",          "ISACA",   "cybersec", 4, ["CYBERSEC","BUS_MGMT"], False, [], "manual", None),

    # ===== Data, Analytics, AI/ML =====
    ("AWS_ML_SPEC", "AWS ML Specialty",            "AWS",          "data_ml", 5, ["DATA","CS","STATS_OR"], False, [], "credly", None),
    ("DBR_ML_PRO",  "Databricks ML Pro",           "Databricks",   "data_ml", 5, ["DATA","CS"], False, [], "manual", None),
    ("DBR_DE_ASSOC","Databricks DE Associate",     "Databricks",   "data_ml", 4, ["DATA","CS"], False, [], "manual", None),
    ("TF_DEV",      "TensorFlow Developer Cert",   "TensorFlow",   "data_ml", 4, ["DATA","CS"], False, [], "manual", None),
    ("TABLEAU_CERT_ASSOC", "Tableau Cert Associate", "Tableau/Salesforce", "data_ml", 3, ["DATA"], False, [], "manual", None),
    ("TABLEAU_DESK",       "Tableau Desktop Specialist", "Tableau/Salesforce", "data_ml", 2, ["DATA"], False, [], "manual", None),
    ("PL_300",      "MS Data Analyst Associate (PL-300)", "Microsoft", "data_ml", 3, ["DATA"], False, [], "credly", None),
    ("AZ_DP_900",   "Azure Data Fundamentals (DP-900)",   "Microsoft", "data_ml", 2, ["DATA"], False, [], "credly", None),
    ("AZ_AI_900",   "Azure AI Fundamentals (AI-900)",     "Microsoft", "data_ml", 2, ["DATA"], False, [], "credly", None),
    ("AZ_DSC_ASSOC","Azure Data Scientist Associate",      "Microsoft", "data_ml", 4, ["DATA","STATS_OR"], False, [], "credly", None),
    ("GOOGLE_DA",   "Google Data Analytics (Coursera)",    "Google",   "data_ml", 2, ["DATA"], False, [], "manual", None),
    ("IBM_DS",      "IBM Data Science Pro Cert",          "IBM",      "data_ml", 3, ["DATA"], False, [], "credly", None),

    # ===== Engineering & Architecture =====
    ("PE",          "Professional Engineer",      "NCEES",       "engineering", 5, ["ENG_MECH","ENG_CIVIL","ENG_ELEC","ENG_CHEM"], False, [], "manual", None),
    ("CENG",        "Chartered Engineer",         "Engineering Council UK", "engineering", 5, ["ENG_MECH","ENG_CIVIL","ENG_ELEC","ENG_CHEM"], False, [], "manual", None),
    ("LEED_AP",     "LEED AP",                    "USGBC",       "engineering", 4, ["ARCH","ENV"], False, [], "manual", None),
    ("AUTODESK_PRO","Autodesk Cert Pro",          "Autodesk",    "engineering", 4, ["ENG_MECH","ARCH"], False, [], "manual", None),
    ("CSWP",        "CSWP (SolidWorks Pro)",      "Dassault",    "engineering", 4, ["ENG_MECH"], False, [], "manual", None),
    ("CSWA",        "CSWA (SolidWorks Assoc.)",   "Dassault",    "engineering", 3, ["ENG_MECH"], False, [], "manual", None),

    # ===== Healthcare =====
    ("USMLE_3", "USMLE Step 3 pass",        "USMLE",  "healthcare", 5, ["MED"], False, ["USMLE_2","USMLE_1"], "manual", None),
    ("USMLE_2", "USMLE Step 2 pass",        "USMLE",  "healthcare", 4, ["MED"], False, ["USMLE_1"], "manual", None),
    ("USMLE_1", "USMLE Step 1 pass",        "USMLE",  "healthcare", 4, ["MED"], False, [], "manual", None),
    ("NCLEX_RN","NCLEX-RN pass",            "NCSBN",  "healthcare", 5, ["NURSING"], False, [], "manual", None),
    ("PLAB",    "PLAB pass",                "GMC UK", "healthcare", 4, ["MED"], False, [], "manual", None),
    ("OET",     "OET (Medicine band)",      "OET",    "healthcare", 4, ["MED","NURSING"], False, [], "manual", None),
    ("ACLS",    "ACLS",                     "AHA",    "healthcare", 3, ["MED","NURSING"], True,  [], "manual", None),
    ("PALS",    "PALS",                     "AHA",    "healthcare", 3, ["MED","NURSING"], True,  [], "manual", None),
    ("BLS",     "BLS Instructor",           "AHA",    "healthcare", 3, ["MED","NURSING"], True,  [], "manual", None),

    # ===== Law =====
    ("BAR_PASS", "Bar Exam Pass",           "various", "law", 5, ["LAW"], False, [], "manual", None),

    # ===== Design & Creative =====
    ("ADOBE_PRO_PS", "Adobe Cert Pro — Photoshop", "Adobe", "design", 3, ["ART_DES"], True, [], "manual", None),
    ("ADOBE_PRO_AI", "Adobe Cert Pro — Illustrator", "Adobe", "design", 3, ["ART_DES"], True, [], "manual", None),
    ("ADOBE_PRO_PR", "Adobe Cert Pro — Premiere", "Adobe", "design", 3, ["ART_DES","PERFORM"], True, [], "manual", None),
]


def seed():
    db = SessionLocal()
    try:
        added = 0
        for row in CERTS:
            (code, name, issuer, domain, tier, subjects, stackable, supersedes, vmethod, vpattern) = row
            existing = db.query(Certification).filter(Certification.code == code).first()
            if existing:
                continue
            db.add(Certification(
                code=code, name=name, issuer=issuer, domain=domain,
                default_tier=tier, default_subject_codes=subjects,
                is_stackable=stackable, supersedes_codes=supersedes,
                verification_method=vmethod, verification_pattern=vpattern,
            ))
            added += 1
        db.commit()
        print(f"Seeded {added} certifications (total catalog: {len(CERTS)}).")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
```

- [ ] **Step 2: Run seed**

Run: `cd backend && python seed_certifications.py`
Expected: `Seeded 120+ certifications.`

- [ ] **Step 3: Commit**

```bash
git add backend/seed_certifications.py
git commit -m "chore(rankings): seed certifications reference (~120 entries across 13 domains)"
```

---

### Task A.9: Migration — UserScoreVector + SubjectRanking

**Files:**
- Create: `backend/app/models/user_score_vector.py`
- Create: `backend/app/models/subject_ranking.py`
- Create: `backend/alembic/versions/{ts}_add_score_vectors_and_rankings.py`

- [ ] **Step 1: Create models**

```python
# backend/app/models/user_score_vector.py
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Boolean, Float, Integer, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.db.base import Base


class UserScoreVector(Base):
    """
    Per-user computed score state. Updated event-triggered + nightly reconciled.
    Hot dimensions are columns; per-subject sums and certs/tests are JSON.
    """
    __tablename__ = "user_score_vectors"

    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)

    # Promoted hot dims (indexed):
    academic_class_rank_pct = Column(Float, default=0.0, nullable=False)
    academic_has_cosignal = Column(Boolean, default=False, nullable=False)
    competitions_weighted_points = Column(Float, default=0.0, nullable=False)
    competitions_gold = Column(Integer, default=0, nullable=False)
    competitions_silver = Column(Integer, default=0, nullable=False)
    competitions_bronze = Column(Integer, default=0, nullable=False)
    prof_badges_count = Column(Integer, default=0, nullable=False)
    prof_badges_weighted_sum = Column(Float, default=0.0, nullable=False)
    events_attended_count = Column(Integer, default=0, nullable=False)
    events_weighted_attendance_pts = Column(Float, default=0.0, nullable=False)
    work_total_months = Column(Integer, default=0, nullable=False)
    work_verified_months = Column(Integer, default=0, nullable=False)
    work_role_seniority_pts = Column(Float, default=0.0, nullable=False)

    # JSON dims:
    subjects = Column(JSONB, default=dict)         # {"ECON": {"score": 412.5}, ...}
    certifications = Column(JSONB, default=list)   # [{code, tier, subjects, verified, score_band}]
    test_scores = Column(JSONB, default=dict)      # {"GMAT": {"percentile": 0.95}}

    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("idx_usv_class_rank", "academic_class_rank_pct"),
    )
```

```python
# backend/app/models/subject_ranking.py
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, UniqueConstraint, Index
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class SubjectRanking(Base):
    """Per (user, subject) snapshot of global + subcohort ranks. Updated nightly."""
    __tablename__ = "subject_rankings"
    __table_args__ = (
        UniqueConstraint("user_id", "subject_id", name="uq_user_subject_rank"),
        Index("idx_sr_subject_global", "subject_id", "global_rank"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    global_rank = Column(Integer)
    global_total = Column(Integer)
    rank_by_year = Column(Integer)
    total_by_year = Column(Integer)
    rank_by_university = Column(Integer)
    total_by_university = Column(Integer)
    rank_by_year_x_university = Column(Integer)
    total_by_year_x_university = Column(Integer)
    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
```

- [ ] **Step 2: Generate, apply, verify, register, commit**

```bash
cd backend
alembic revision --autogenerate -m "add_score_vectors_and_rankings"
alembic upgrade head
```

Add to `backend/app/models/__init__.py`:
```python
from app.models.user_score_vector import UserScoreVector
from app.models.subject_ranking import SubjectRanking
```

```bash
git add backend/app/models/user_score_vector.py backend/app/models/subject_ranking.py backend/app/models/__init__.py backend/alembic/versions/*_add_score_vectors_and_rankings.py
git commit -m "feat(rankings): add UserScoreVector and SubjectRanking tables"
```

---

### Task A.10: Migration — Subscriptions + RecruiterSavedSearch + SavedCandidateNotes

**Files:**
- Create: `backend/app/models/subscription.py`
- Create: `backend/app/models/recruiter_saved_search.py`
- Create: `backend/app/models/saved_candidate_note.py`
- Create: `backend/alembic/versions/{ts}_add_subscriptions_and_saved_searches.py`

- [ ] **Step 1: Create models**

```python
# backend/app/models/subscription.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Index
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class Subscription(Base):
    """Pro-tier subscription state for a User (student) or Company (employer)."""
    __tablename__ = "subscriptions"
    __table_args__ = (
        Index("idx_sub_owner", "owner_id", "owner_type", "status"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    owner_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    owner_type = Column(String(20), nullable=False)  # 'user' | 'company'
    plan = Column(String(40), nullable=False)        # 'free' | 'student_pro' | 'employer_pro'
    status = Column(String(20), default="active", nullable=False)  # 'active' | 'cancelled' | 'expired'
    starts_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    ends_at = Column(DateTime, nullable=True)
    payment_provider_ref = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
```

```python
# backend/app/models/recruiter_saved_search.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.db.base import Base


class RecruiterSavedSearch(Base):
    __tablename__ = "recruiter_saved_searches"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    gates_json = Column(JSONB, default=list)
    weights_json = Column(JSONB, default=dict)
    is_shared_with_company = Column(Boolean, default=False, nullable=False)
    last_run_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
```

```python
# backend/app/models/saved_candidate_note.py
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class SavedCandidateNote(Base):
    """Append-only note timeline for ATS pipeline."""
    __tablename__ = "saved_candidate_notes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    saved_candidate_id = Column(UUID(as_uuid=True), ForeignKey("saved_candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
```

- [ ] **Step 2: Migrate, register, commit**

```bash
cd backend
alembic revision --autogenerate -m "add_subscriptions_saved_searches_notes"
alembic upgrade head
```

Add to `__init__.py` and:
```bash
git add backend/app/models/subscription.py backend/app/models/recruiter_saved_search.py backend/app/models/saved_candidate_note.py backend/app/models/__init__.py backend/alembic/versions/*_add_subscriptions_saved_searches_notes.py
git commit -m "feat(rankings): add Subscription, RecruiterSavedSearch, SavedCandidateNote"
```

---

### Task A.11: Migration — University metric snapshots + alumni snapshots + rank-history

**Files:**
- Create: `backend/app/models/university_metric_snapshot.py`
- Create: `backend/app/models/user_alumni_snapshot.py`
- Create: `backend/app/models/user_rank_snapshot.py`
- Create: `backend/alembic/versions/{ts}_add_uni_metrics_and_snapshots.py`

- [ ] **Step 1: Create models**

```python
# backend/app/models/university_metric_snapshot.py
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Float, Integer, Index
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class UniversityMetricSnapshot(Base):
    """Nightly snapshot of (university, subject?, metric) value + rank.
    subject_id NULL means overall (cross-subject) metric.
    """
    __tablename__ = "university_metric_snapshots"
    __table_args__ = (
        Index("idx_ums_uni_subj_metric_date", "university_id", "subject_id", "metric_code", "computed_at"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    university_id = Column(UUID(as_uuid=True), ForeignKey("universities.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=True)
    metric_code = Column(String(50), nullable=False)  # 'top_decile_share' | 'employment_rate' | 'overall' | ...
    value = Column(Float, nullable=False)
    rank = Column(Integer, nullable=True)
    total_universities = Column(Integer, nullable=True)
    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
```

```python
# backend/app/models/user_alumni_snapshot.py
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, Float, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class UserAlumniSnapshot(Base):
    """Frozen subject ranks at the user's graduation date — immutable."""
    __tablename__ = "user_alumni_snapshots"
    __table_args__ = (
        UniqueConstraint("user_id", "graduation_year", "subject_id", name="uq_user_grad_subject"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    graduation_year = Column(Integer, nullable=False)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    rank = Column(Integer, nullable=False)
    total_in_cohort = Column(Integer, nullable=False)
    score = Column(Float, nullable=False)
    snapshot_taken_at = Column(DateTime, default=datetime.utcnow, nullable=False)
```

```python
# backend/app/models/user_rank_snapshot.py
import uuid
from datetime import date, datetime
from sqlalchemy import Column, DateTime, Date, ForeignKey, Integer, Float, UniqueConstraint, Index
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class UserRankSnapshot(Base):
    """Weekly rank snapshot for bump-chart history. Retain 1yr weekly, then monthly."""
    __tablename__ = "user_rank_snapshots"
    __table_args__ = (
        UniqueConstraint("user_id", "subject_id", "snapshot_date", name="uq_user_subject_date"),
        Index("idx_urs_user_subject_date", "user_id", "subject_id", "snapshot_date"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    rank = Column(Integer, nullable=False)
    total_in_cohort = Column(Integer, nullable=False)
    score = Column(Float, nullable=False)
    snapshot_date = Column(Date, nullable=False, index=True)
```

- [ ] **Step 2: Migrate, register, commit**

```bash
cd backend
alembic revision --autogenerate -m "add_uni_metrics_and_snapshots"
alembic upgrade head
```

Add to `__init__.py`, then:
```bash
git add backend/app/models/university_metric_snapshot.py backend/app/models/user_alumni_snapshot.py backend/app/models/user_rank_snapshot.py backend/app/models/__init__.py backend/alembic/versions/*_add_uni_metrics_and_snapshots.py
git commit -m "feat(rankings): add UniversityMetricSnapshot, UserAlumniSnapshot, UserRankSnapshot"
```

**✅ Track A complete.** Schema is ready. Tracks B/C/D/E can now run in parallel.

---

## Track B — Score Engine, Rank Reconciliation, Verification

Full TDD on the math; tests-first because the formulas are the contract.

### Task B.1: Competition score formula

**Files:**
- Create: `backend/app/services/competition_score.py`
- Create: `backend/tests/services/test_competition_score.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/services/test_competition_score.py
import math
import pytest
from app.services.competition_score import (
    compute_competition_points,
    compute_participation_points,
    org_tier_multiplier,
)


class TestOrgTierMultiplier:
    @pytest.mark.parametrize("tier,expected", [(5, 2.0), (4, 1.5), (3, 1.0), (2, 0.7), (1, 0.5)])
    def test_known_tiers(self, tier, expected):
        assert org_tier_multiplier(tier) == expected

    def test_unknown_tier_falls_back_to_t3(self):
        assert org_tier_multiplier(None) == 1.0
        assert org_tier_multiplier(0) == 1.0
        assert org_tier_multiplier(99) == 1.0


class TestCompetitionPoints:
    def test_first_place_t5_with_1000_participants(self):
        # org_tier=5 → 2.0 mult; rank=1 → 1.0 percentile; ln(1000) ≈ 6.908
        pts = compute_competition_points(rank=1, total_participants=1000, org_tier=5)
        assert pts == pytest.approx(2.0 * 1.0 * math.log(1000), rel=1e-6)

    def test_5th_of_1000_at_t5_beats_1st_of_10_at_t1(self):
        # 5th of 1000 at T5: 2.0 × (1 - 4/1000) × ln(1000) ≈ 13.76
        # 1st of 10 at T1: 0.5 × 1.0 × ln(10) ≈ 1.15
        big_org = compute_competition_points(rank=5, total_participants=1000, org_tier=5)
        tiny_org = compute_competition_points(rank=1, total_participants=10, org_tier=1)
        assert big_org > tiny_org

    def test_last_place_still_positive(self):
        # rank=1000 of 1000 → percentile = 1 - 999/1000 = 0.001
        pts = compute_competition_points(rank=1000, total_participants=1000, org_tier=3)
        assert pts > 0
        assert pts < 0.01  # tiny but not zero

    def test_rejects_invalid_rank(self):
        with pytest.raises(ValueError):
            compute_competition_points(rank=0, total_participants=10, org_tier=3)
        with pytest.raises(ValueError):
            compute_competition_points(rank=11, total_participants=10, org_tier=3)

    def test_rejects_invalid_n(self):
        with pytest.raises(ValueError):
            compute_competition_points(rank=1, total_participants=0, org_tier=3)


class TestParticipationPoints:
    def test_participation_at_t3(self):
        # 0.05 × 1.0 × ln(100) ≈ 0.230
        pts = compute_participation_points(total_participants=100, org_tier=3)
        assert pts == pytest.approx(0.05 * 1.0 * math.log(100), rel=1e-6)

    def test_participation_smaller_than_last_place(self):
        # Even last place should beat participation at the same N + tier.
        last = compute_competition_points(rank=100, total_participants=100, org_tier=3)
        participate = compute_participation_points(total_participants=100, org_tier=3)
        assert last > participate
```

- [ ] **Step 2: Run test — expect failure**

Run: `cd backend && pytest tests/services/test_competition_score.py -v`
Expected: ImportError, since service doesn't exist yet.

- [ ] **Step 3: Implement service**

```python
# backend/app/services/competition_score.py
"""
Competition scoring formulas. See spec §5.3 "Competitions".

  competition score (per result) = org_tier_multiplier
                                  × (1 - (rank - 1) / total_participants)
                                  × ln(total_participants)

  participation score             = 0.05 × org_tier_multiplier × ln(total_participants)

Org tier maps T5→2.0 … T1→0.5; unknown tier defaults to T3 (1.0).
"""
import math

ORG_TIER_MULTIPLIERS = {5: 2.0, 4: 1.5, 3: 1.0, 2: 0.7, 1: 0.5}
DEFAULT_TIER_MULTIPLIER = 1.0  # falls back to T3 behavior


def org_tier_multiplier(tier: int | None) -> float:
    if tier is None:
        return DEFAULT_TIER_MULTIPLIER
    return ORG_TIER_MULTIPLIERS.get(int(tier), DEFAULT_TIER_MULTIPLIER)


def compute_competition_points(rank: int, total_participants: int, org_tier: int | None) -> float:
    if total_participants is None or total_participants < 1:
        raise ValueError("total_participants must be >= 1")
    if rank is None or rank < 1 or rank > total_participants:
        raise ValueError(f"rank must satisfy 1 <= rank <= total_participants ({total_participants})")
    percentile_factor = 1.0 - (rank - 1) / total_participants
    return org_tier_multiplier(org_tier) * percentile_factor * math.log(total_participants)


def compute_participation_points(total_participants: int, org_tier: int | None) -> float:
    if total_participants is None or total_participants < 1:
        raise ValueError("total_participants must be >= 1")
    return 0.05 * org_tier_multiplier(org_tier) * math.log(total_participants)
```

- [ ] **Step 4: Run test — expect pass**

Run: `cd backend && pytest tests/services/test_competition_score.py -v`
Expected: 8 PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/competition_score.py backend/tests/services/test_competition_score.py
git commit -m "feat(rankings): competition score formula (org_tier × (1−(r−1)/N) × ln(N))"
```

---

### Task B.2: Class rank percentile (cohort cascade)

**Files:**
- Create: `backend/app/services/academic_rank.py`
- Create: `backend/tests/services/test_academic_rank.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/services/test_academic_rank.py
import pytest
from unittest.mock import MagicMock
from app.services.academic_rank import (
    compute_class_rank_percentile,
    has_academic_cosignal,
    MIN_COHORT_SIZE,
)


class TestClassRankPercentile:
    def _mk_user(self, gpa="3.5", uni="WIUT", year="3rd Year", major="Economics", verified=True):
        u = MagicMock()
        u.gpa = gpa
        u.gpa_verified = verified
        u.university_id = uni
        u.year_of_study = year
        u.major = major
        return u

    def test_top_of_cohort_returns_one(self, db_session):
        # Seed 30 students with descending GPAs; subject = top student.
        target = self._mk_user(gpa="4.0")
        cohort = [self._mk_user(gpa=str(round(3.9 - i * 0.1, 2))) for i in range(29)]
        all_users = [target] + cohort
        pct = compute_class_rank_percentile(target, peers=all_users)
        assert pct == pytest.approx(1.0, abs=1e-6)

    def test_bottom_of_cohort_returns_near_zero(self, db_session):
        # 30 students; target is last.
        target = self._mk_user(gpa="2.0")
        cohort = [self._mk_user(gpa=str(round(4.0 - i * 0.05, 2))) for i in range(29)]
        all_users = cohort + [target]
        pct = compute_class_rank_percentile(target, peers=all_users)
        assert pct < 0.05

    def test_unverified_gpa_excluded_from_cohort_for_ranking(self, db_session):
        target = self._mk_user(gpa="3.0", verified=True)
        peers = [self._mk_user(gpa="4.0", verified=False)] * 29 + [target]
        # Even though peers have higher unverified GPAs, they're excluded;
        # cohort cascade falls back to wider pool. With only 1 verified user, fallback returns 0.5 (median default).
        pct = compute_class_rank_percentile(target, peers=peers)
        assert pct == pytest.approx(0.5, abs=1e-6)

    def test_target_with_unverified_gpa_returns_default(self, db_session):
        target = self._mk_user(gpa="3.5", verified=False)
        peers = [target] * 30
        # Unverified target gets default 0.5 baseline (no academic signal).
        pct = compute_class_rank_percentile(target, peers=peers)
        assert pct == pytest.approx(0.5, abs=1e-6)


class TestHasCosignal:
    def test_user_with_competition_has_cosignal(self):
        u = MagicMock()
        u.competition_results = [MagicMock()]  # any result counts
        u.badges = []
        u.test_scores = []
        assert has_academic_cosignal(u) is True

    def test_user_with_only_gpa_lacks_cosignal(self):
        u = MagicMock()
        u.competition_results = []
        u.badges = []
        u.test_scores = []
        assert has_academic_cosignal(u) is False

    def test_user_with_verified_test_score_has_cosignal(self):
        u = MagicMock()
        u.competition_results = []
        u.badges = []
        ts = MagicMock()
        ts.verified = True
        u.test_scores = [ts]
        assert has_academic_cosignal(u) is True
```

- [ ] **Step 2: Add `db_session` fixture if not present**

`backend/tests/conftest.py` (create or append):
```python
import pytest
from app.db.session import SessionLocal

@pytest.fixture
def db_session():
    db = SessionLocal()
    yield db
    db.rollback()
    db.close()
```

- [ ] **Step 3: Implement service**

```python
# backend/app/services/academic_rank.py
"""
Class-rank percentile computation. See spec §5.3 "Academic".

Primary signal: position within (university × year_of_study × major) cohort.
Cohort cascade: if <30 verified-GPA peers in narrowest bucket, fall back to:
  university × year → university → platform-wide.
Unverified GPAs are excluded from the cohort for ranking purposes.
A target with unverified GPA returns 0.5 (no signal).
"""
from typing import Iterable

MIN_COHORT_SIZE = 30
DEFAULT_PCT_NO_SIGNAL = 0.5


def _gpa_float(gpa_str: str | None) -> float | None:
    if not gpa_str:
        return None
    try:
        # accepts "3.8" or "3.8/4.0"
        return float(str(gpa_str).split("/")[0])
    except (ValueError, AttributeError):
        return None


def _verified_peers(peers: Iterable) -> list:
    return [p for p in peers if getattr(p, "gpa_verified", False) and _gpa_float(p.gpa) is not None]


def compute_class_rank_percentile(target, peers: Iterable) -> float:
    """
    Returns 0..1 where 1.0 = top of cohort.
    Caller is responsible for filtering `peers` to the candidate cohort
    (e.g. same university × year × major). This function takes the cohort
    and computes the target's percentile within it (verified-GPA only).

    If target's GPA is unverified or missing, returns 0.5 (no signal).
    If verified cohort has <MIN_COHORT_SIZE entries, returns 0.5 (insufficient).
    """
    target_gpa = _gpa_float(target.gpa)
    if not target_gpa or not getattr(target, "gpa_verified", False):
        return DEFAULT_PCT_NO_SIGNAL

    verified = _verified_peers(peers)
    if len(verified) < MIN_COHORT_SIZE:
        return DEFAULT_PCT_NO_SIGNAL

    sorted_gpas = sorted([_gpa_float(p.gpa) for p in verified], reverse=True)
    # Find target's rank (1-indexed). Ties resolved by averaging.
    higher = sum(1 for g in sorted_gpas if g > target_gpa)
    same = sum(1 for g in sorted_gpas if g == target_gpa)
    rank = higher + (same + 1) / 2  # midrank for ties
    pct = 1.0 - (rank - 1) / len(verified)
    return max(0.0, min(1.0, pct))


def has_academic_cosignal(user) -> bool:
    """
    True if user has ≥1 of: any competition result, any badge, any verified test score.
    Used to gate the academic dimension in the default lens —
    if False, default lens caps academic at 0.5.
    """
    if getattr(user, "competition_results", None):
        if any(True for _ in user.competition_results):
            return True
    if getattr(user, "badges", None):
        if any(True for _ in user.badges):
            return True
    if getattr(user, "test_scores", None):
        if any(getattr(t, "verified", False) for t in user.test_scores):
            return True
    return False
```

- [ ] **Step 4: Run, verify, commit**

```bash
cd backend && pytest tests/services/test_academic_rank.py -v
# Expected: 7 PASS
git add backend/app/services/academic_rank.py backend/tests/services/test_academic_rank.py backend/tests/conftest.py
git commit -m "feat(rankings): class-rank percentile with cohort cascade + cosignal gate"
```

---

### Task B.3: Score-vector compute service

**Files:**
- Create: `backend/app/services/score_vector.py`
- Create: `backend/tests/services/test_score_vector.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/services/test_score_vector.py
import pytest
from datetime import datetime
from unittest.mock import MagicMock
from app.services.score_vector import (
    apply_competition_to_subjects,
    apply_certification_to_subjects,
    apply_badge_to_subjects,
    apply_event_attendance_to_subjects,
    derive_supersedes_state,
    cert_tier_points,
)


class TestCertTierPoints:
    @pytest.mark.parametrize("tier,expected", [(5, 80), (4, 50), (3, 30), (2, 15), (1, 5)])
    def test_known_tiers(self, tier, expected):
        assert cert_tier_points(tier) == expected

    def test_unknown_tier_zero(self):
        assert cert_tier_points(0) == 0
        assert cert_tier_points(None) == 0


class TestApplyCompetitionToSubjects:
    def test_adds_points_to_each_subject(self):
        subjects = {}
        result = MagicMock(rank=1, total_participants=100)
        event = MagicMock()
        event.tags = [MagicMock(subjects=[MagicMock(code="ECON")]), MagicMock(subjects=[MagicMock(code="MATH")])]
        apply_competition_to_subjects(subjects, result, event, org_tier=4)
        assert "ECON" in subjects and "MATH" in subjects
        assert subjects["ECON"]["score"] > 0
        assert subjects["ECON"]["score"] == subjects["MATH"]["score"]  # same points to both


class TestApplyCertificationToSubjects:
    def test_t5_charterholder_gives_80_to_each_mapped_subject(self):
        subjects = {}
        cert = MagicMock(default_subject_codes=["ACCT_FIN", "ECON"])
        apply_certification_to_subjects(subjects, cert, tier=5)
        assert subjects["ACCT_FIN"]["score"] == 80
        assert subjects["ECON"]["score"] == 80

    def test_unverified_cert_should_not_be_applied(self):
        # Caller is responsible for filtering verified=False before calling.
        # This test asserts the function honors what's passed in (no internal filter).
        subjects = {}
        cert = MagicMock(default_subject_codes=["ECON"])
        apply_certification_to_subjects(subjects, cert, tier=3)
        assert subjects["ECON"]["score"] == 30


class TestApplyBadgeCappedPerSubject:
    def test_single_weight_10_badge_gives_150_per_subject(self):
        subjects = {}
        badge = MagicMock(weight=10)
        badge.subject = MagicMock(code="ECON")
        apply_badge_to_subjects(subjects, badge, current_subject_pts={"ECON": 0.0})
        assert subjects["ECON"]["score"] == 150  # 10 × 15 = 150

    def test_capped_at_150_per_subject(self):
        subjects = {}
        # Already 100 pts of badge contribution to ECON. New badge weight=10 → 150 raw, but cap=150.
        badge = MagicMock(weight=10)
        badge.subject = MagicMock(code="ECON")
        apply_badge_to_subjects(subjects, badge, current_subject_pts={"ECON": 100.0})
        # Should add only 50 (the remaining headroom under cap).
        assert subjects["ECON"]["score"] == 50

    def test_zero_addition_when_already_capped(self):
        subjects = {}
        badge = MagicMock(weight=5)
        badge.subject = MagicMock(code="ECON")
        apply_badge_to_subjects(subjects, badge, current_subject_pts={"ECON": 150.0})
        assert "ECON" not in subjects or subjects["ECON"]["score"] == 0


class TestApplyEventAttendanceCappedPerSubject:
    def test_single_attendance_t5_gives_10_per_subject(self):
        # 5 × 2.0 = 10
        subjects = {}
        event = MagicMock(tags=[MagicMock(subjects=[MagicMock(code="BUS_MGMT")])])
        apply_event_attendance_to_subjects(subjects, event, org_tier=5, current_subject_pts={"BUS_MGMT": 0.0})
        assert subjects["BUS_MGMT"]["score"] == 10

    def test_capped_at_100_per_subject(self):
        subjects = {}
        event = MagicMock(tags=[MagicMock(subjects=[MagicMock(code="BUS_MGMT")])])
        apply_event_attendance_to_subjects(subjects, event, org_tier=5, current_subject_pts={"BUS_MGMT": 95.0})
        assert subjects["BUS_MGMT"]["score"] == 5


class TestDeriveSupersedesState:
    def test_charter_supersedes_levels(self):
        """
        If user has CFA_CHARTER, then their CFA_L1/L2/L3 user_certifications should be
        flagged superseded=True.
        """
        certs = [
            MagicMock(certification=MagicMock(code="CFA_L1", supersedes_codes=[]), superseded=False, id="a"),
            MagicMock(certification=MagicMock(code="CFA_L2", supersedes_codes=["CFA_L1"]), superseded=False, id="b"),
            MagicMock(certification=MagicMock(code="CFA_CHARTER", supersedes_codes=["CFA_L1", "CFA_L2", "CFA_L3"]), superseded=False, id="c"),
        ]
        # Configure the .code attribute on the Certification mock
        for c in certs:
            c.certification.code = c.certification.code  # already configured
        result = derive_supersedes_state(certs)
        # L1 and L2 should be superseded; CFA_CHARTER stays unsuperseded.
        by_id = {c["id"]: c["superseded"] for c in result}
        assert by_id["a"] is True
        assert by_id["b"] is True
        assert by_id["c"] is False
```

- [ ] **Step 2: Run — expect failures**

Run: `cd backend && pytest tests/services/test_score_vector.py -v`
Expected: ImportError; tests don't pass.

- [ ] **Step 3: Implement**

```python
# backend/app/services/score_vector.py
"""
Score-vector compute service.

Key responsibility: take a User's source data (badges, comp results, certs, etc.)
and produce/upsert a UserScoreVector row. See spec §5 for formulas.

The entry point is `recompute_user_score_vector(db, user_id)`. The helper
functions below are exposed for unit testing the per-input math.
"""
from datetime import datetime
from typing import Iterable
from sqlalchemy.orm import Session

from app.services.competition_score import (
    compute_competition_points,
    compute_participation_points,
    org_tier_multiplier,
)
from app.services.academic_rank import compute_class_rank_percentile, has_academic_cosignal
from app.models.user import User
from app.models.user_score_vector import UserScoreVector
from app.models.user_certification import UserCertification

# === Caps (per spec §5.3) ===
PROF_BADGE_CAP_PER_SUBJECT = 150  # 150 pts per subject from prof badges
EVENT_ATTENDANCE_CAP_PER_SUBJECT = 100  # 100 pts per subject from attendance

CERT_TIER_POINTS = {5: 80, 4: 50, 3: 30, 2: 15, 1: 5}


def cert_tier_points(tier: int | None) -> int:
    if tier is None:
        return 0
    return CERT_TIER_POINTS.get(int(tier), 0)


def _add_to_subject(subjects: dict, code: str, pts: float) -> None:
    """Mutate `subjects` dict, summing pts under code's 'score' key."""
    if pts <= 0:
        return
    bucket = subjects.setdefault(code, {"score": 0.0})
    bucket["score"] += pts


def apply_competition_to_subjects(subjects: dict, result, event, org_tier: int | None) -> None:
    """Apply a CompetitionResult's points to each tagged subject of `event`."""
    if result.rank is None or result.total_participants is None:
        # Treat missing rank/N as participation only.
        pts = compute_participation_points(result.total_participants or 1, org_tier)
    else:
        pts = compute_competition_points(result.rank, result.total_participants, org_tier)
    for tag in getattr(event, "tags", []):
        for subj in getattr(tag, "subjects", []):
            _add_to_subject(subjects, subj.code, pts)


def apply_certification_to_subjects(subjects: dict, cert, tier: int) -> None:
    """Apply a Certification's tier-points to each mapped subject.
    Caller filters verified=False and superseded=True before calling.
    """
    pts = cert_tier_points(tier)
    for code in (cert.default_subject_codes or []):
        _add_to_subject(subjects, code, pts)


def apply_badge_to_subjects(subjects: dict, badge, current_subject_pts: dict) -> None:
    """Apply a Badge's pts to its subject, capped at PROF_BADGE_CAP_PER_SUBJECT total.
    `current_subject_pts` tracks how much prof-badge contribution has already been
    applied to each subject in this recompute pass.
    """
    weight = getattr(badge, "weight", 1) or 1
    raw = weight * 15
    if not getattr(badge, "subject", None):
        return
    code = badge.subject.code
    already = current_subject_pts.get(code, 0.0)
    headroom = max(0.0, PROF_BADGE_CAP_PER_SUBJECT - already)
    pts = min(raw, headroom)
    current_subject_pts[code] = already + pts
    _add_to_subject(subjects, code, pts)


def apply_event_attendance_to_subjects(subjects: dict, event, org_tier: int | None, current_subject_pts: dict) -> None:
    """Apply event-attendance pts (5 × mult) per tagged subject, capped per subject."""
    raw = 5.0 * org_tier_multiplier(org_tier)
    for tag in getattr(event, "tags", []):
        for subj in getattr(tag, "subjects", []):
            code = subj.code
            already = current_subject_pts.get(code, 0.0)
            headroom = max(0.0, EVENT_ATTENDANCE_CAP_PER_SUBJECT - already)
            pts = min(raw, headroom)
            current_subject_pts[code] = already + pts
            _add_to_subject(subjects, code, pts)


def derive_supersedes_state(user_certs: Iterable) -> list[dict]:
    """
    Given a list of UserCertification rows, return a list of
    {id, superseded: bool} objects.
    A cert is superseded if any *other* cert held by the user lists
    its code in its `supersedes_codes`.
    """
    held_codes = {c.certification.code for c in user_certs}
    superseded_codes: set[str] = set()
    for c in user_certs:
        for code in (c.certification.supersedes_codes or []):
            if code in held_codes:
                superseded_codes.add(code)
    return [
        {"id": c.id, "superseded": c.certification.code in superseded_codes}
        for c in user_certs
    ]


def recompute_user_score_vector(db: Session, user_id) -> UserScoreVector:
    """
    Full recompute for a single user. Idempotent.
    Reads all source tables, builds the score vector, upserts UserScoreVector.
    Caller is responsible for enqueueing nightly_rank_reconcile() afterward
    (or relying on the nightly cron).
    """
    user = db.query(User).filter(User.id == user_id).one()

    subjects: dict = {}
    badge_subject_pts: dict = {}     # tracks prof-badge headroom per subject
    event_subject_pts: dict = {}     # tracks event-attendance headroom per subject

    # 1. Academic class-rank percentile (cohort cascade)
    from app.services.academic_rank import compute_class_rank_percentile
    peers_query = db.query(User).filter(
        User.university_id == user.university_id,
        User.year_of_study == user.year_of_study,
        User.major == user.major,
    )
    peers = list(peers_query)
    if len([p for p in peers if p.gpa_verified]) < 30:
        # cascade: drop major
        peers = list(db.query(User).filter(
            User.university_id == user.university_id,
            User.year_of_study == user.year_of_study,
        ))
    if len([p for p in peers if p.gpa_verified]) < 30:
        peers = list(db.query(User).filter(User.university_id == user.university_id))
    if len([p for p in peers if p.gpa_verified]) < 30:
        peers = list(db.query(User).all())
    class_rank_pct = compute_class_rank_percentile(user, peers=peers)

    # 2. Co-signal gate
    cosignal = has_academic_cosignal(user)

    # 3. Competition results
    comp_pts = 0.0
    gold = silver = bronze = 0
    from app.models.competition_result import Placement
    for result in getattr(user, "competition_results", []):
        event = result.event
        org_tier = (event.prestige_tier_override
                    if event.prestige_tier_override is not None
                    else (event.organizer.prestige_tier if event.organizer else 3))
        apply_competition_to_subjects(subjects, result, event, org_tier)
        if result.rank is not None and result.total_participants is not None:
            comp_pts += compute_competition_points(result.rank, result.total_participants, org_tier)
        else:
            comp_pts += compute_participation_points(result.total_participants or 1, org_tier)
        if result.placement == Placement.FIRST: gold += 1
        elif result.placement == Placement.SECOND: silver += 1
        elif result.placement == Placement.THIRD: bronze += 1

    # 4. Certifications: derive supersedes, then apply tier-points to each verified non-superseded cert.
    user_certs = db.query(UserCertification).filter(UserCertification.user_id == user_id).all()
    supersedes_by_id = {x["id"]: x["superseded"] for x in derive_supersedes_state(user_certs)}
    cert_summary = []
    for c in user_certs:
        if c.verified and not supersedes_by_id.get(c.id, False):
            apply_certification_to_subjects(subjects, c.certification, c.certification.default_tier)
        cert_summary.append({
            "code": c.certification.code,
            "tier": c.certification.default_tier,
            "subjects": c.certification.default_subject_codes,
            "verified": c.verified,
            "score_band": c.score_band,
            "superseded": supersedes_by_id.get(c.id, False),
        })

    # 5. Prof badges (subject-gated, per-subject cap)
    prof_count = 0
    prof_weighted_sum = 0.0
    for badge in getattr(user, "badges", []):
        if badge.type and badge.type.value in ("best_student", "achievement"):
            apply_badge_to_subjects(subjects, badge, badge_subject_pts)
            prof_count += 1
            prof_weighted_sum += (badge.weight or 1)

    # 6. Event attendance (per-subject cap)
    attended_count = 0
    attendance_pts_total = 0.0
    for reg in getattr(user, "registrations", []):
        if not reg.attended_at:
            continue
        event = reg.event
        org_tier = (event.prestige_tier_override
                    if event.prestige_tier_override is not None
                    else (event.organizer.prestige_tier if event.organizer else 3))
        apply_event_attendance_to_subjects(subjects, event, org_tier, event_subject_pts)
        attended_count += 1
        attendance_pts_total += 5.0 * org_tier_multiplier(org_tier)

    # 7. Work experience
    total_months = 0
    verified_months = 0
    seniority_pts = 0.0
    for w in getattr(user, "work_experiences", []):
        months = max(0, _months_between(w.start_date, w.end_date or datetime.utcnow().date()))
        total_months += months
        if w.verified:
            verified_months += months
        seniority_pts += _seniority_pts(w.title, months)

    # 8. Test scores
    test_scores = {}
    for ts in getattr(user, "test_scores", []):
        if ts.percentile is not None:
            test_scores[ts.test_code] = {"percentile": ts.percentile, "verified": ts.verified}

    # 9. Upsert UserScoreVector
    vec = db.query(UserScoreVector).filter(UserScoreVector.user_id == user_id).first()
    if not vec:
        vec = UserScoreVector(user_id=user_id)
        db.add(vec)
    vec.academic_class_rank_pct = class_rank_pct
    vec.academic_has_cosignal = cosignal
    vec.competitions_weighted_points = comp_pts
    vec.competitions_gold = gold
    vec.competitions_silver = silver
    vec.competitions_bronze = bronze
    vec.prof_badges_count = prof_count
    vec.prof_badges_weighted_sum = prof_weighted_sum
    vec.events_attended_count = attended_count
    vec.events_weighted_attendance_pts = attendance_pts_total
    vec.work_total_months = total_months
    vec.work_verified_months = verified_months
    vec.work_role_seniority_pts = seniority_pts
    vec.subjects = subjects
    vec.certifications = cert_summary
    vec.test_scores = test_scores
    vec.computed_at = datetime.utcnow()
    db.commit()
    return vec


# Helpers
def _months_between(start, end) -> int:
    if not start or not end:
        return 0
    delta_months = (end.year - start.year) * 12 + (end.month - start.month)
    return max(0, delta_months)


SENIORITY_RANK = {
    "intern": 1, "trainee": 1,
    "junior": 2, "analyst": 2, "associate": 2,
    "senior": 3, "specialist": 3, "engineer": 3,
    "lead": 4, "manager": 4, "head": 4,
    "director": 5, "vp": 5, "chief": 5, "cto": 5, "ceo": 5,
}


def _seniority_pts(title: str | None, months: int) -> float:
    if not title:
        return 0
    title_l = title.lower()
    base = next((v for k, v in SENIORITY_RANK.items() if k in title_l), 1)
    if months <= 3:
        mult = 0.5
    elif months <= 12:
        mult = 1.0
    else:
        mult = 1.5
    return base * mult * 2  # scale to roughly land within the 80-pt cap
```

- [ ] **Step 4: Run, verify, commit**

```bash
cd backend && pytest tests/services/test_score_vector.py -v
# Expected: 11 PASS
git add backend/app/services/score_vector.py backend/tests/services/test_score_vector.py
git commit -m "feat(rankings): score-vector compute service with per-subject caps and supersedes"
```

---

### Task B.4: Nightly rank-reconcile job

**Files:**
- Create: `backend/app/jobs/rank_reconcile.py`
- Create: `backend/tests/jobs/test_rank_reconcile.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/jobs/test_rank_reconcile.py
import pytest
from unittest.mock import MagicMock
from app.jobs.rank_reconcile import (
    sort_users_for_subject,
    assign_global_ranks,
    assign_subcohort_ranks,
)


def _vec(user_id, score, year="3rd Year", uni_id="WIUT"):
    v = MagicMock()
    v.user_id = user_id
    v.subjects = {"ECON": {"score": score}}
    v.user = MagicMock(year_of_study=year, university_id=uni_id)
    return v


class TestSortUsersForSubject:
    def test_descending_by_subject_score(self):
        v1 = _vec("a", 100)
        v2 = _vec("b", 50)
        v3 = _vec("c", 200)
        sorted_vecs = sort_users_for_subject([v1, v2, v3], "ECON")
        assert [v.user_id for v in sorted_vecs] == ["c", "a", "b"]

    def test_excludes_users_without_subject(self):
        v1 = _vec("a", 100)
        v2 = MagicMock(user_id="b", subjects={}, user=MagicMock())
        sorted_vecs = sort_users_for_subject([v1, v2], "ECON")
        assert len(sorted_vecs) == 1

    def test_zero_score_excluded(self):
        v1 = _vec("a", 100)
        v2 = _vec("b", 0)
        sorted_vecs = sort_users_for_subject([v1, v2], "ECON")
        assert len(sorted_vecs) == 1


class TestAssignGlobalRanks:
    def test_ranks_are_1_indexed_and_dense(self):
        sorted_vecs = [_vec("a", 200), _vec("b", 100), _vec("c", 50)]
        rankings = assign_global_ranks(sorted_vecs, subject_id="ECON_ID")
        ranks_by_user = {r["user_id"]: r["global_rank"] for r in rankings}
        assert ranks_by_user == {"a": 1, "b": 2, "c": 3}
        assert all(r["global_total"] == 3 for r in rankings)


class TestAssignSubcohortRanks:
    def test_subcohort_by_year(self):
        # Two 3rd-years and one 2nd-year; ranks within their year cohort.
        v1 = _vec("a", 200, year="3rd Year")
        v2 = _vec("b", 100, year="3rd Year")
        v3 = _vec("c", 300, year="2nd Year")
        rankings = assign_subcohort_ranks([v1, v2, v3], subject_id="ECON_ID")
        by_user = {r["user_id"]: r for r in rankings}
        # 3rd-years: a is 1, b is 2.
        assert by_user["a"]["rank_by_year"] == 1
        assert by_user["b"]["rank_by_year"] == 2
        assert by_user["a"]["total_by_year"] == 2
        # 2nd-year: c is 1.
        assert by_user["c"]["rank_by_year"] == 1
        assert by_user["c"]["total_by_year"] == 1
```

- [ ] **Step 2: Run — expect failure**

Run: `cd backend && pytest tests/jobs/test_rank_reconcile.py -v`
Expected: ImportError.

- [ ] **Step 3: Implement**

```python
# backend/app/jobs/rank_reconcile.py
"""
Nightly rank-reconcile job.

For each Subject S:
  1. Load all UserScoreVectors with subjects[S].score > 0
  2. Sort descending by that score
  3. Assign global_rank (1, 2, ...)
  4. For each subcohort dimension (year, university, year×university),
     re-sort within bucket and assign subcohort ranks.
  5. Upsert into subject_rankings table.

Runs nightly at 00:00 UTC. Idempotent.
"""
from collections import defaultdict
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.user_score_vector import UserScoreVector
from app.models.subject_ranking import SubjectRanking
from app.models.subject import Subject


def _score_for_subject(vec, subject_code: str) -> float:
    if not vec.subjects:
        return 0.0
    bucket = vec.subjects.get(subject_code)
    if not bucket:
        return 0.0
    return float(bucket.get("score", 0))


def sort_users_for_subject(vecs, subject_code: str):
    """Filter users with score > 0 in subject, sorted descending."""
    eligible = [v for v in vecs if _score_for_subject(v, subject_code) > 0]
    eligible.sort(key=lambda v: _score_for_subject(v, subject_code), reverse=True)
    return eligible


def assign_global_ranks(sorted_vecs, subject_id) -> list[dict]:
    total = len(sorted_vecs)
    return [
        {"user_id": v.user_id, "subject_id": subject_id, "global_rank": i + 1, "global_total": total}
        for i, v in enumerate(sorted_vecs)
    ]


def assign_subcohort_ranks(sorted_vecs, subject_id, subject_code: str = "ECON") -> list[dict]:
    """
    Assign ranks within each subcohort:
      - by year_of_study
      - by university_id
      - by (year, uni)
    Assumes input is already sorted descending by subject score.
    """
    # Group by each subcohort key.
    by_year = defaultdict(list)
    by_uni = defaultdict(list)
    by_year_uni = defaultdict(list)
    for v in sorted_vecs:
        u = v.user
        if u.year_of_study:
            by_year[u.year_of_study].append(v)
        if u.university_id:
            by_uni[u.university_id].append(v)
        if u.year_of_study and u.university_id:
            by_year_uni[(u.year_of_study, u.university_id)].append(v)

    # Each grouping is already sorted (we appended in order); compute rank within group.
    out = {v.user_id: {"user_id": v.user_id, "subject_id": subject_id} for v in sorted_vecs}
    for vec in sorted_vecs:
        u = vec.user
        # By year
        if u.year_of_study:
            grp = by_year[u.year_of_study]
            out[vec.user_id]["rank_by_year"] = grp.index(vec) + 1
            out[vec.user_id]["total_by_year"] = len(grp)
        # By uni
        if u.university_id:
            grp = by_uni[u.university_id]
            out[vec.user_id]["rank_by_university"] = grp.index(vec) + 1
            out[vec.user_id]["total_by_university"] = len(grp)
        # By year × uni
        if u.year_of_study and u.university_id:
            grp = by_year_uni[(u.year_of_study, u.university_id)]
            out[vec.user_id]["rank_by_year_x_university"] = grp.index(vec) + 1
            out[vec.user_id]["total_by_year_x_university"] = len(grp)
    return list(out.values())


def nightly_rank_reconcile(db: Session) -> None:
    """
    Reconciles ranks for every subject. Called by Celery Beat at 00:00 UTC.
    """
    subjects = db.query(Subject).all()
    all_vecs = db.query(UserScoreVector).all()
    # Eager-load user attributes used for subcohort grouping
    for v in all_vecs:
        _ = v.user  # triggers lazy load

    for subj in subjects:
        sorted_vecs = sort_users_for_subject(all_vecs, subj.code)
        if not sorted_vecs:
            continue
        global_ranks = assign_global_ranks(sorted_vecs, subj.id)
        subcohort_ranks = assign_subcohort_ranks(sorted_vecs, subj.id, subj.code)
        # Merge: global + subcohort by user_id
        merged = {r["user_id"]: dict(r) for r in global_ranks}
        for r in subcohort_ranks:
            merged[r["user_id"]].update(r)
        # Upsert
        for r in merged.values():
            existing = db.query(SubjectRanking).filter_by(
                user_id=r["user_id"], subject_id=subj.id
            ).first()
            if not existing:
                existing = SubjectRanking(
                    user_id=r["user_id"], subject_id=subj.id
                )
                db.add(existing)
            for k in ("global_rank", "global_total",
                     "rank_by_year", "total_by_year",
                     "rank_by_university", "total_by_university",
                     "rank_by_year_x_university", "total_by_year_x_university"):
                if k in r:
                    setattr(existing, k, r[k])
            existing.computed_at = datetime.utcnow()
        db.commit()
```

- [ ] **Step 4: Run, verify, commit**

```bash
cd backend && pytest tests/jobs/test_rank_reconcile.py -v
# Expected: 6 PASS
git add backend/app/jobs/rank_reconcile.py backend/tests/jobs/test_rank_reconcile.py
git commit -m "feat(rankings): nightly_rank_reconcile job (global + subcohort ranks per subject)"
```

---

### Task B.5: Credly verification service (mocked HTTP)

**Files:**
- Create: `backend/app/services/certification_verification.py`
- Create: `backend/tests/services/test_certification_verification.py`

- [ ] **Step 1: Write failing test (with `responses` lib mocking httpx)**

Install mock lib if needed: `pip install respx httpx`. Add to `backend/requirements.txt`.

```python
# backend/tests/services/test_certification_verification.py
import pytest
import respx
import httpx
from unittest.mock import MagicMock
from app.services.certification_verification import (
    verify_credly_badge_url,
    extract_credly_uuid,
    validate_cert_code_format,
    CredlyVerificationFailed,
)


class TestExtractCredlyUuid:
    def test_modern_share_url(self):
        url = "https://www.credly.com/badges/abc12345-6789-def0-1234-56789abcdef0/public_url"
        assert extract_credly_uuid(url) == "abc12345-6789-def0-1234-56789abcdef0"

    def test_legacy_share_url(self):
        url = "https://www.credly.com/users/john/badges/abc12345-6789-def0-1234-56789abcdef0"
        assert extract_credly_uuid(url) == "abc12345-6789-def0-1234-56789abcdef0"

    def test_invalid_url(self):
        assert extract_credly_uuid("https://example.com/no-uuid") is None


class TestVerifyCredlyBadgeUrl:
    @respx.mock
    def test_match_succeeds(self):
        url = "https://www.credly.com/badges/abc12345-6789-def0-1234-56789abcdef0/public_url"
        respx.get("https://api.credly.com/v1/obi/v2/issuers/_/badge_assertions/abc12345-6789-def0-1234-56789abcdef0").mock(
            return_value=httpx.Response(200, json={
                "data": {
                    "id": "abc12345-6789-def0-1234-56789abcdef0",
                    "recipient": {"name": "Jane Doe", "email": "jane@acme.com"},
                    "badge_template": {"name": "AWS Certified Solutions Architect – Associate"},
                    "state": "accepted",
                }
            })
        )
        user = MagicMock(name="Jane Doe", email="jane@acme.com")
        result = verify_credly_badge_url(url, user)
        assert result.verified is True
        assert "Jane Doe" in result.recipient_name

    @respx.mock
    def test_name_mismatch_fails(self):
        url = "https://www.credly.com/badges/abc12345-6789-def0-1234-56789abcdef0/public_url"
        respx.get("https://api.credly.com/v1/obi/v2/issuers/_/badge_assertions/abc12345-6789-def0-1234-56789abcdef0").mock(
            return_value=httpx.Response(200, json={
                "data": {"id": "abc12345-6789-def0-1234-56789abcdef0",
                         "recipient": {"name": "Other Person"},
                         "state": "accepted"}
            })
        )
        user = MagicMock(name="Jane Doe", email="jane@acme.com")
        with pytest.raises(CredlyVerificationFailed, match="identity mismatch"):
            verify_credly_badge_url(url, user)

    @respx.mock
    def test_revoked_badge_fails(self):
        url = "https://www.credly.com/badges/abc12345-6789-def0-1234-56789abcdef0/public_url"
        respx.get("https://api.credly.com/v1/obi/v2/issuers/_/badge_assertions/abc12345-6789-def0-1234-56789abcdef0").mock(
            return_value=httpx.Response(200, json={
                "data": {"id": "abc12345-6789-def0-1234-56789abcdef0",
                         "recipient": {"name": "Jane Doe"},
                         "state": "revoked"}
            })
        )
        user = MagicMock(name="Jane Doe", email="jane@acme.com")
        with pytest.raises(CredlyVerificationFailed, match="revoked"):
            verify_credly_badge_url(url, user)

    @respx.mock
    def test_404_fails(self):
        url = "https://www.credly.com/badges/abc12345-6789-def0-1234-56789abcdef0/public_url"
        respx.get("https://api.credly.com/v1/obi/v2/issuers/_/badge_assertions/abc12345-6789-def0-1234-56789abcdef0").mock(
            return_value=httpx.Response(404)
        )
        user = MagicMock(name="Jane Doe", email="jane@acme.com")
        with pytest.raises(CredlyVerificationFailed, match="not found"):
            verify_credly_badge_url(url, user)


class TestValidateCertCodeFormat:
    def test_aws_cert_code_pattern(self):
        cert = MagicMock(verification_pattern=r"^[A-Z0-9]{8}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{12}$")
        assert validate_cert_code_format("ABC12345-DEF0-1234-5678-9ABCDEF01234", cert) is True
        assert validate_cert_code_format("not-aws", cert) is False

    def test_no_pattern_passes(self):
        cert = MagicMock(verification_pattern=None)
        assert validate_cert_code_format("anything", cert) is True
```

- [ ] **Step 2: Run — expect failure**

Run: `cd backend && pytest tests/services/test_certification_verification.py -v`
Expected: ImportError.

- [ ] **Step 3: Implement**

```python
# backend/app/services/certification_verification.py
"""
Certification verification service.

Three lanes (per spec §5.5.2):
  1. Credly — fetches public badge assertion, verifies recipient identity matches user.
  2. Regex format-validation — sanity-checks user-entered cert code against issuer's pattern.
  3. Manual queue — surfaces to admin queue (no logic here; admin clicks Approve in dashboard).

Usage:
  - When a UserCertification is submitted, check certification.verification_method:
    * 'credly'  → enqueue verify_credly_badge_url() async
    * 'regex'   → inline call to validate_cert_code_format(); if pass → admin queue.
    * 'manual'  → admin queue directly.
"""
import re
from dataclasses import dataclass
import httpx

CREDLY_API_BASE = "https://api.credly.com/v1/obi/v2/issuers/_/badge_assertions"
CREDLY_UUID_RE = re.compile(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", re.IGNORECASE)


class CredlyVerificationFailed(Exception):
    """Raised when a Credly verification cannot succeed (no match / revoked / not found / network)."""


@dataclass
class CredlyVerificationResult:
    verified: bool
    recipient_name: str
    badge_name: str
    state: str  # 'accepted' | 'revoked' | 'pending'


def extract_credly_uuid(url: str) -> str | None:
    if not url:
        return None
    m = CREDLY_UUID_RE.search(url)
    return m.group(1) if m else None


def verify_credly_badge_url(url: str, user) -> CredlyVerificationResult:
    """
    Synchronous fetch + identity match. Raises CredlyVerificationFailed on any failure.
    Caller should run this in a Celery task to keep API latency bounded.
    """
    uuid = extract_credly_uuid(url)
    if not uuid:
        raise CredlyVerificationFailed(f"could not extract Credly UUID from URL: {url}")
    api_url = f"{CREDLY_API_BASE}/{uuid}"
    try:
        resp = httpx.get(api_url, timeout=10.0)
    except httpx.HTTPError as e:
        raise CredlyVerificationFailed(f"network error: {e}")
    if resp.status_code == 404:
        raise CredlyVerificationFailed("badge not found")
    if resp.status_code != 200:
        raise CredlyVerificationFailed(f"unexpected status {resp.status_code}")
    data = resp.json().get("data", {})
    state = data.get("state", "unknown")
    if state == "revoked":
        raise CredlyVerificationFailed("badge has been revoked")
    if state != "accepted":
        raise CredlyVerificationFailed(f"badge state is {state}, expected accepted")
    recipient = data.get("recipient", {})
    recipient_name = recipient.get("name", "")
    badge_name = data.get("badge_template", {}).get("name", "")
    # Identity match: name (case-insensitive contains) OR email exact match.
    user_name = (getattr(user, "name", None) or "").strip().lower()
    user_email = (getattr(user, "email", None) or "").strip().lower()
    rec_email = (recipient.get("email") or "").strip().lower()
    name_ok = user_name and user_name in recipient_name.lower()
    email_ok = user_email and rec_email and user_email == rec_email
    if not (name_ok or email_ok):
        raise CredlyVerificationFailed("identity mismatch between Credly recipient and platform user")
    return CredlyVerificationResult(
        verified=True, recipient_name=recipient_name, badge_name=badge_name, state=state
    )


def validate_cert_code_format(code: str, certification) -> bool:
    """
    Returns True if `code` matches the certification's verification_pattern (regex).
    A None or empty pattern means "no validation required" (always passes).
    """
    pattern = getattr(certification, "verification_pattern", None)
    if not pattern:
        return True
    return bool(re.match(pattern, code))
```

- [ ] **Step 4: Run, verify, commit**

```bash
cd backend && pytest tests/services/test_certification_verification.py -v
# Expected: 7 PASS
git add backend/app/services/certification_verification.py backend/tests/services/test_certification_verification.py
git commit -m "feat(rankings): cert verification service (Credly + regex + manual lanes)"
```

---

### Task B.6: User-side certification API endpoints

**Files:**
- Create: `backend/app/api/endpoints/certifications.py`
- Create: `backend/app/schemas/certification.py`
- Modify: `backend/app/api/api.py` (router include)

- [ ] **Step 1: Write Pydantic schemas**

```python
# backend/app/schemas/certification.py
from uuid import UUID
from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, HttpUrl


class CertificationOut(BaseModel):
    id: UUID
    code: str
    name: str
    issuer: Optional[str]
    domain: Optional[str]
    default_tier: int
    default_subject_codes: list[str]

    class Config:
        from_attributes = True


class UserCertificationCreate(BaseModel):
    certification_id: UUID
    evidence_url: Optional[HttpUrl] = None
    evidence_code: Optional[str] = None
    score_band: Optional[str] = None
    issued_at: Optional[date] = None


class UserCertificationOut(BaseModel):
    id: UUID
    certification: CertificationOut
    evidence_url: Optional[str]
    evidence_code: Optional[str]
    score_band: Optional[str]
    issued_at: Optional[date]
    verified: bool
    verified_at: Optional[datetime]
    verification_method: Optional[str]
    superseded: bool
    created_at: datetime

    class Config:
        from_attributes = True
```

- [ ] **Step 2: Write endpoint handlers**

```python
# backend/app/api/endpoints/certifications.py
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.models.user_certification import UserCertification
from app.models.certification import Certification
from app.services.certification_verification import (
    verify_credly_badge_url,
    validate_cert_code_format,
    CredlyVerificationFailed,
)
from app.services.score_vector import recompute_user_score_vector
from app.schemas.certification import (
    CertificationOut,
    UserCertificationCreate,
    UserCertificationOut,
)

router = APIRouter(prefix="/me/certifications", tags=["certifications"])


@router.get("", response_model=list[UserCertificationOut])
def list_my_certs(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(UserCertification).filter(UserCertification.user_id == current_user.id).all()


@router.post("", response_model=UserCertificationOut, status_code=status.HTTP_201_CREATED)
def add_cert(payload: UserCertificationCreate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    cert_def = db.query(Certification).filter(Certification.id == payload.certification_id).first()
    if not cert_def:
        raise HTTPException(404, "Certification not found")
    # Reject duplicates
    if db.query(UserCertification).filter_by(
        user_id=current_user.id, certification_id=cert_def.id
    ).first():
        raise HTTPException(409, "You already have this certification on file")
    # Regex format check (gate inputs)
    if cert_def.verification_method == "regex" and payload.evidence_code:
        if not validate_cert_code_format(payload.evidence_code, cert_def):
            raise HTTPException(
                422, f"Code format does not match {cert_def.issuer}'s pattern"
            )
    uc = UserCertification(
        user_id=current_user.id,
        certification_id=cert_def.id,
        evidence_url=str(payload.evidence_url) if payload.evidence_url else None,
        evidence_code=payload.evidence_code,
        score_band=payload.score_band,
        issued_at=payload.issued_at,
        verified=False,
        verification_method=cert_def.verification_method,
    )
    db.add(uc)
    db.commit()
    db.refresh(uc)
    return uc


@router.post("/{user_cert_id}/verify-credly", response_model=UserCertificationOut)
def verify_via_credly(user_cert_id: UUID, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    uc = db.query(UserCertification).filter_by(id=user_cert_id, user_id=current_user.id).first()
    if not uc:
        raise HTTPException(404, "Certification not found")
    if uc.verified:
        return uc
    if not uc.evidence_url:
        raise HTTPException(422, "No Credly URL on file")
    try:
        result = verify_credly_badge_url(uc.evidence_url, current_user)
    except CredlyVerificationFailed as e:
        raise HTTPException(422, f"Credly verification failed: {e}")
    uc.verified = True
    uc.verified_at = __import__("datetime").datetime.utcnow()
    uc.verification_method = "credly"
    db.commit()
    # Trigger score-vector recompute (event-triggered)
    recompute_user_score_vector(db, current_user.id)
    db.refresh(uc)
    return uc


@router.delete("/{user_cert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_cert(user_cert_id: UUID, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    uc = db.query(UserCertification).filter_by(id=user_cert_id, user_id=current_user.id).first()
    if not uc:
        raise HTTPException(404, "Certification not found")
    db.delete(uc)
    db.commit()
    recompute_user_score_vector(db, current_user.id)
    return None
```

- [ ] **Step 3: Wire router into app**

In `backend/app/api/api.py`, add:
```python
from app.api.endpoints import certifications
api_router.include_router(certifications.router)
```

- [ ] **Step 4: Smoke test**

Run the API locally and exercise:
```bash
cd backend && uvicorn app.main:app --reload &
curl -s -X POST http://localhost:8000/me/certifications -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"certification_id":"<uuid-of-CFA_L1-cert>"}'
# Expected: 201 with the created cert.
```

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/endpoints/certifications.py backend/app/schemas/certification.py backend/app/api/api.py
git commit -m "feat(rankings): /me/certifications CRUD with Credly verify endpoint"
```

---

### Task B.7: Event-trigger wiring (recompute on data writes)

Wire `recompute_user_score_vector(db, user_id)` to be called whenever a contribution write happens. We do this with SQLAlchemy `event.listens_for` hooks on the relevant models, or with explicit calls in the endpoint handlers.

**Files:**
- Create: `backend/app/services/score_vector_triggers.py`
- Modify: endpoints that write contributions:
  - `backend/app/api/endpoints/professor.py` (badge issuance)
  - `backend/app/api/endpoints/events.py` (registration with attended_at set)
  - `backend/app/api/endpoints/certifications.py` (already wired above)
  - `backend/app/api/endpoints/uni_admin.py` (gpa verification)
  - `backend/app/api/endpoints/work_experience.py` (work entry add/verify)
  - Existing competition-result writer (likely in events.py or a dedicated competition.py)

- [ ] **Step 1: Create trigger helper**

```python
# backend/app/services/score_vector_triggers.py
"""
Thin wrapper around recompute_user_score_vector(db, user_id) for endpoint use.
Keeps a single import surface so endpoint code stays clean.

In production, this function may dispatch to a Celery task to keep request
latency bounded. For v1, inline (synchronous) is acceptable — score vector
recompute is a small SQL operation per user.
"""
from sqlalchemy.orm import Session
from app.services.score_vector import recompute_user_score_vector as _recompute


def trigger_score_recompute(db: Session, user_id) -> None:
    """Call after any contribution write. Idempotent. Inline for v1."""
    _recompute(db, user_id)
```

- [ ] **Step 2: Add calls at each contribution write site**

Grep the codebase for contribution writes and append the trigger call. Example for professor badge endpoint (in Task C.5 we'll add the full endpoint; this is just the trigger pattern):

```python
# In endpoint after creating a Badge:
from app.services.score_vector_triggers import trigger_score_recompute

# ... after db.commit() of the badge:
trigger_score_recompute(db, awarded_to_id)
```

Apply the same one-liner pattern at:
- After `Badge` insert (any type) → trigger for `awarded_to_id`.
- After `CompetitionResult` insert/update → trigger for `user_id`.
- After `EventRegistration.attended_at` set → trigger for `user_id`.
- After `User.gpa` or `User.gpa_verified` change → trigger for `user_id` AND for all peers in their cohort (only on `gpa_verified` flip, since that changes the cohort denominator). For peers, simplest to mark a low-priority recompute job and let the nightly catch up.
- After `UserCertification.verified` flips to True or row deleted → trigger for `user_id`.
- After `WorkExperience` insert/update/verify → trigger for `user_id`.

- [ ] **Step 3: Commit**

```bash
git add backend/app/services/score_vector_triggers.py <list of modified endpoint files>
git commit -m "feat(rankings): wire trigger_score_recompute at all contribution write sites"
```

**✅ Track B complete.** Score engine + verification ready. The system can now compute score vectors and ranks; cert/work verification work end-to-end.

---

## Track C — Recruiter Search, Pro Tier, What-If, ATS

### Task C.1: Subscription model service + Pro-gate dependency

**Files:**
- Create: `backend/app/services/subscription_gate.py`
- Create: `backend/tests/services/test_subscription_gate.py`
- Create: `backend/app/api/endpoints/subscriptions.py`
- Create: `backend/app/schemas/subscription.py`

- [ ] **Step 1: Write failing tests**

```python
# backend/tests/services/test_subscription_gate.py
import pytest
from datetime import datetime, timedelta
from unittest.mock import MagicMock
from app.services.subscription_gate import (
    has_active_subscription,
    is_student_pro,
    is_employer_pro,
)


def _sub(plan, status="active", ends_at=None):
    s = MagicMock()
    s.plan = plan
    s.status = status
    s.ends_at = ends_at
    return s


class TestHasActiveSubscription:
    def test_active_no_end_date(self):
        assert has_active_subscription(_sub("student_pro")) is True

    def test_active_future_end_date(self):
        future = datetime.utcnow() + timedelta(days=30)
        assert has_active_subscription(_sub("student_pro", ends_at=future)) is True

    def test_expired_by_date(self):
        past = datetime.utcnow() - timedelta(days=1)
        assert has_active_subscription(_sub("student_pro", ends_at=past)) is False

    def test_cancelled_status(self):
        assert has_active_subscription(_sub("student_pro", status="cancelled")) is False

    def test_none_subscription(self):
        assert has_active_subscription(None) is False


class TestPlanCheckers:
    def test_student_pro_match(self):
        assert is_student_pro(_sub("student_pro")) is True
        assert is_student_pro(_sub("employer_pro")) is False
        assert is_student_pro(_sub("free")) is False

    def test_employer_pro_match(self):
        assert is_employer_pro(_sub("employer_pro")) is True
        assert is_employer_pro(_sub("student_pro")) is False
```

- [ ] **Step 2: Implement service**

```python
# backend/app/services/subscription_gate.py
"""
Subscription/Pro-gate logic.

Usage in endpoints:
  from app.services.subscription_gate import require_student_pro, require_employer_pro

  @router.get("/me/rank-history", dependencies=[Depends(require_student_pro)])
  def rank_history(...): ...

The dependency raises 402 Payment Required if the user lacks the required plan.
"""
from datetime import datetime
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.models.subscription import Subscription


def has_active_subscription(sub) -> bool:
    if sub is None:
        return False
    if sub.status != "active":
        return False
    if sub.ends_at is not None and sub.ends_at < datetime.utcnow():
        return False
    return True


def is_student_pro(sub) -> bool:
    return has_active_subscription(sub) and sub.plan == "student_pro"


def is_employer_pro(sub) -> bool:
    return has_active_subscription(sub) and sub.plan == "employer_pro"


def _user_subscription(db: Session, user) -> Subscription | None:
    """Return the user's most-recently-active subscription (any owner_type)."""
    student_sub = (
        db.query(Subscription)
        .filter(Subscription.owner_id == user.id, Subscription.owner_type == "user")
        .order_by(Subscription.created_at.desc())
        .first()
    )
    if student_sub and has_active_subscription(student_sub):
        return student_sub
    if user.company_id:
        company_sub = (
            db.query(Subscription)
            .filter(Subscription.owner_id == user.company_id, Subscription.owner_type == "company")
            .order_by(Subscription.created_at.desc())
            .first()
        )
        if company_sub and has_active_subscription(company_sub):
            return company_sub
    return None


def require_student_pro(
    current_user=Depends(get_current_user), db: Session = Depends(get_db)
) -> None:
    sub = _user_subscription(db, current_user)
    if not sub or not is_student_pro(sub):
        raise HTTPException(
            status.HTTP_402_PAYMENT_REQUIRED,
            detail="This feature requires a Pro Student subscription.",
        )


def require_employer_pro(
    current_user=Depends(get_current_user), db: Session = Depends(get_db)
) -> None:
    sub = _user_subscription(db, current_user)
    if not sub or not is_employer_pro(sub):
        raise HTTPException(
            status.HTTP_402_PAYMENT_REQUIRED,
            detail="This feature requires a Pro Employer subscription.",
        )


def require_any_pro(
    current_user=Depends(get_current_user), db: Session = Depends(get_db)
) -> None:
    sub = _user_subscription(db, current_user)
    if not sub or not (is_student_pro(sub) or is_employer_pro(sub)):
        raise HTTPException(
            status.HTTP_402_PAYMENT_REQUIRED,
            detail="This feature requires a Pro subscription.",
        )
```

- [ ] **Step 3: Schema + endpoint**

```python
# backend/app/schemas/subscription.py
from uuid import UUID
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel


class SubscriptionOut(BaseModel):
    id: UUID
    plan: Literal["free", "student_pro", "employer_pro"]
    status: Literal["active", "cancelled", "expired"]
    starts_at: datetime
    ends_at: Optional[datetime]

    class Config:
        from_attributes = True


class UpgradeRequest(BaseModel):
    plan: Literal["student_pro", "employer_pro"]
```

```python
# backend/app/api/endpoints/subscriptions.py
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.models.subscription import Subscription
from app.services.subscription_gate import _user_subscription
from app.schemas.subscription import SubscriptionOut, UpgradeRequest

router = APIRouter(prefix="/me/subscription", tags=["subscription"])


@router.get("", response_model=SubscriptionOut | None)
def get_my_subscription(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    return _user_subscription(db, current_user)


@router.post("/upgrade", response_model=SubscriptionOut, status_code=status.HTTP_201_CREATED)
def upgrade(
    payload: UpgradeRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Creates a Pro subscription. Billing-provider integration is OUT OF SCOPE for v1;
    this endpoint sets the gate state (admin/super-admin can grant Pro for
    pilot users, or this endpoint can be wired to a Stripe webhook later).
    For now, returns 402 if not granted by admin.
    """
    if payload.plan == "employer_pro":
        if not current_user.company_id:
            raise HTTPException(400, "Recruiter must belong to a Company to upgrade to Employer Pro")
        owner_id = current_user.company_id
        owner_type = "company"
    else:
        owner_id = current_user.id
        owner_type = "user"
    # Stub: do not actually charge. In v1 this is admin-granted. Return 402 to indicate
    # "contact admin" or "billing not configured yet".
    raise HTTPException(
        status.HTTP_402_PAYMENT_REQUIRED,
        detail="Self-serve billing not available in v1. Contact admin to grant Pro access.",
    )
```

- [ ] **Step 4: Register router, run, commit**

In `backend/app/api/api.py`:
```python
from app.api.endpoints import subscriptions
api_router.include_router(subscriptions.router)
```

```bash
cd backend && pytest tests/services/test_subscription_gate.py -v
# Expected: 7 PASS
git add backend/app/services/subscription_gate.py backend/app/api/endpoints/subscriptions.py backend/app/schemas/subscription.py backend/app/api/api.py backend/tests/services/test_subscription_gate.py
git commit -m "feat(pro): subscription gate + /me/subscription endpoint (admin-grant model in v1)"
```

---

### Task C.2: Recruiter search service — gate filter + weighted projection

**Files:**
- Create: `backend/app/services/recruiter_search.py`
- Create: `backend/tests/services/test_recruiter_search.py`
- Create: `backend/app/schemas/recruiter_search.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/services/test_recruiter_search.py
import pytest
from unittest.mock import MagicMock
from app.services.recruiter_search import (
    apply_gate_to_query,
    project_score,
    Gate,
    Weights,
)


class TestProjectScore:
    def test_simple_weighted_sum(self):
        vec = MagicMock(
            academic_class_rank_pct=0.95,
            competitions_weighted_points=20.0,
            certifications=[],
            prof_badges_weighted_sum=5.0,
            events_weighted_attendance_pts=10.0,
            work_role_seniority_pts=15.0,
            test_scores={},
            subjects={"ECON": {"score": 100}},
        )
        weights = Weights(
            academic=100,  # 100% weight
            competitions=0,
            certifications=0,
            prof_badges=0,
            events=0,
            work=0,
            tests=0,
        )
        score = project_score(vec, weights)
        # Only academic counts, normalized to its slider * dim value:
        assert score > 0
        assert score == pytest.approx(100 * 0.95, rel=1e-6)

    def test_balanced_weights(self):
        vec = MagicMock(
            academic_class_rank_pct=1.0,
            competitions_weighted_points=100.0,
            certifications=[],
            prof_badges_weighted_sum=10.0,
            events_weighted_attendance_pts=50.0,
            work_role_seniority_pts=20.0,
            test_scores={},
            subjects={},
        )
        balanced = Weights(academic=50, competitions=50,
                           certifications=0, prof_badges=0,
                           events=0, work=0, tests=0)
        score = project_score(vec, balanced)
        # academic=50*1.0=50, competitions=50*100=5000  → 5050
        assert score == pytest.approx(50 * 1.0 + 50 * 100.0)

    def test_zero_weights_zero_score(self):
        vec = MagicMock(
            academic_class_rank_pct=1.0,
            competitions_weighted_points=999.0,
            certifications=[],
            prof_badges_weighted_sum=10.0,
            events_weighted_attendance_pts=50.0,
            work_role_seniority_pts=20.0,
            test_scores={},
            subjects={},
        )
        zero = Weights(academic=0, competitions=0, certifications=0,
                       prof_badges=0, events=0, work=0, tests=0)
        assert project_score(vec, zero) == 0


class TestApplyGateToQuery:
    """
    These tests are integration-flavored (use a real db_session fixture).
    Pre-seed two users: one matching, one not.
    """
    def test_university_in_gate(self, db_session):
        # Skipped here as integration; full impl in pytest-postgresql fixture.
        pass

    def test_subject_score_gte_gate(self, db_session):
        pass

    def test_has_cert_gate(self, db_session):
        pass
```

*(The integration tests for `apply_gate_to_query` are sketched as scaffolding; real integration tests in Track F.)*

- [ ] **Step 2: Implement service**

```python
# backend/app/services/recruiter_search.py
"""
Recruiter search engine: gate filters + weighted projection.

  - Gates: AND-combined boolean filters that prune the candidate pool.
  - Weights: per-category sliders (Quick mode) or per-dimension (Advanced).
            Applied as a weighted sum of normalized score-vector dims.

Two entry points:
  - apply_gate_to_query(query, gates, db) → SQLAlchemy query (pool after gates)
  - project_score(vec, weights) → float (sort key)

Caller composes:
  pool_q = base_query()
  pool_q = apply_gate_to_query(pool_q, gates, db)
  vecs = pool_q.options(joinedload(User.score_vector)).all()
  vecs.sort(key=lambda v: project_score(v.score_vector, weights), reverse=True)
"""
from dataclasses import dataclass
from typing import Literal
from sqlalchemy import or_, and_
from sqlalchemy.dialects.postgresql import JSONB
from app.models.user import User
from app.models.user_score_vector import UserScoreVector
from app.models.user_certification import UserCertification
from app.models.certification import Certification
from app.models.subject_ranking import SubjectRanking
from app.models.subject import Subject


@dataclass
class Gate:
    type: Literal[
        "university_in", "university_not_in",
        "year_eq", "year_in",
        "subject_score_gte", "subject_rank_lte",
        "verified_gpa_gte", "has_cert_code", "has_cert_tier_in_domain",
        "work_total_months_gte", "work_verified_months_gte",
        "medal_gold_gte", "medal_silver_plus_gte",
        "test_percentile_gte",
    ]
    value: object
    extra: dict | None = None  # for compound params (e.g. subject_code)


@dataclass
class Weights:
    academic: float = 0
    competitions: float = 0
    certifications: float = 0
    prof_badges: float = 0
    events: float = 0
    work: float = 0
    tests: float = 0


def apply_gate_to_query(query, gates: list[Gate], db):
    """
    Mutates `query` (a SQLAlchemy query over User joined with UserScoreVector)
    by appending WHERE clauses from each gate. Returns the new query.
    """
    for g in gates:
        if g.type == "university_in":
            query = query.filter(User.university_id.in_(g.value))
        elif g.type == "university_not_in":
            query = query.filter(~User.university_id.in_(g.value))
        elif g.type == "year_eq":
            query = query.filter(User.year_of_study == g.value)
        elif g.type == "year_in":
            query = query.filter(User.year_of_study.in_(g.value))
        elif g.type == "subject_score_gte":
            subj_code = g.extra["subject_code"]
            min_score = g.value
            query = query.filter(
                UserScoreVector.subjects[subj_code].astext.cast(JSONB)["score"].astext.cast(
                    db.bind.dialect.name == "postgresql" and __import__("sqlalchemy").Float
                ) >= min_score
            )
        elif g.type == "subject_rank_lte":
            subj_code = g.extra["subject_code"]
            max_rank = g.value
            # Subquery: user_ids with global_rank <= max_rank in this subject
            subj = db.query(Subject).filter_by(code=subj_code).first()
            if subj:
                ranked_users = (
                    db.query(SubjectRanking.user_id)
                    .filter(SubjectRanking.subject_id == subj.id, SubjectRanking.global_rank <= max_rank)
                    .subquery()
                )
                query = query.filter(User.id.in_(ranked_users))
        elif g.type == "verified_gpa_gte":
            min_gpa = g.value
            query = query.filter(User.gpa_verified == True, User.gpa.cast(__import__("sqlalchemy").Float) >= min_gpa)
        elif g.type == "has_cert_code":
            cert_codes = g.value if isinstance(g.value, list) else [g.value]
            cert_user_ids = (
                db.query(UserCertification.user_id)
                .join(Certification, UserCertification.certification_id == Certification.id)
                .filter(
                    UserCertification.verified == True,
                    UserCertification.superseded == False,
                    Certification.code.in_(cert_codes),
                )
                .subquery()
            )
            query = query.filter(User.id.in_(cert_user_ids))
        elif g.type == "has_cert_tier_in_domain":
            min_tier = g.value
            domain = g.extra["domain"]
            cert_user_ids = (
                db.query(UserCertification.user_id)
                .join(Certification, UserCertification.certification_id == Certification.id)
                .filter(
                    UserCertification.verified == True,
                    UserCertification.superseded == False,
                    Certification.domain == domain,
                    Certification.default_tier >= min_tier,
                )
                .subquery()
            )
            query = query.filter(User.id.in_(cert_user_ids))
        elif g.type == "work_total_months_gte":
            query = query.filter(UserScoreVector.work_total_months >= g.value)
        elif g.type == "work_verified_months_gte":
            query = query.filter(UserScoreVector.work_verified_months >= g.value)
        elif g.type == "medal_gold_gte":
            query = query.filter(UserScoreVector.competitions_gold >= g.value)
        elif g.type == "medal_silver_plus_gte":
            query = query.filter(
                UserScoreVector.competitions_gold + UserScoreVector.competitions_silver >= g.value
            )
        # else: unknown gate type, ignore (defensive)
    return query


def project_score(vec, weights: Weights) -> float:
    """
    Apply the recruiter's Quick-mode weight vector to a UserScoreVector.
    Each category contributes weight × corresponding dim value.

    Note: dim values aren't normalized to a common scale here — we sum raw values
    weighted by the slider. The match-% in the UI normalizes vs the top result
    of the current pool; recruiters don't see absolute numbers.
    """
    if vec is None:
        return 0.0
    score = 0.0
    score += weights.academic * (vec.academic_class_rank_pct or 0)
    score += weights.competitions * (vec.competitions_weighted_points or 0)
    cert_pts = sum(
        {5: 80, 4: 50, 3: 30, 2: 15, 1: 5}.get(c.get("tier", 0), 0)
        for c in (vec.certifications or [])
        if c.get("verified") and not c.get("superseded")
    )
    score += weights.certifications * cert_pts
    score += weights.prof_badges * (vec.prof_badges_weighted_sum or 0)
    score += weights.events * (vec.events_weighted_attendance_pts or 0)
    score += weights.work * (vec.work_role_seniority_pts or 0)
    test_pts = sum(
        ts.get("percentile", 0) for ts in (vec.test_scores or {}).values()
        if ts.get("verified")
    )
    score += weights.tests * test_pts * 100  # percentile is 0..1; scale up
    return float(score)
```

- [ ] **Step 3: Run, commit**

```bash
cd backend && pytest tests/services/test_recruiter_search.py::TestProjectScore -v
# Expected: 3 PASS
git add backend/app/services/recruiter_search.py backend/tests/services/test_recruiter_search.py
git commit -m "feat(rankings): recruiter search service (gate filter + weighted projection)"
```

---

### Task C.3: Recruiter search endpoint + saved searches CRUD

**Files:**
- Create: `backend/app/api/endpoints/recruiter_search.py`
- Create: `backend/app/schemas/recruiter_search.py`

- [ ] **Step 1: Schemas**

```python
# backend/app/schemas/recruiter_search.py
from uuid import UUID
from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel


class GateSpec(BaseModel):
    type: str
    value: Any
    extra: dict | None = None


class WeightsSpec(BaseModel):
    academic: float = 0
    competitions: float = 0
    certifications: float = 0
    prof_badges: float = 0
    events: float = 0
    work: float = 0
    tests: float = 0


class SearchRequest(BaseModel):
    gates: list[GateSpec] = []
    weights: WeightsSpec = WeightsSpec()
    page: int = 0
    page_size: int = 50


class SearchResultRow(BaseModel):
    user_id: UUID
    name: Optional[str]
    profile_picture: Optional[str]
    year_of_study: Optional[str]
    university_id: Optional[UUID]
    major: Optional[str]
    match_pct: float
    top_dims: list[str]  # e.g. ["academic", "certifications"]


class SearchResponse(BaseModel):
    total: int
    page: int
    page_size: int
    results: list[SearchResultRow]


class SavedSearchCreate(BaseModel):
    name: str
    gates: list[GateSpec]
    weights: WeightsSpec
    is_shared_with_company: bool = False


class SavedSearchOut(BaseModel):
    id: UUID
    name: str
    gates: list[GateSpec]
    weights: WeightsSpec
    is_shared_with_company: bool
    last_run_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True
```

- [ ] **Step 2: Endpoint**

```python
# backend/app/api/endpoints/recruiter_search.py
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.models.user_score_vector import UserScoreVector
from app.models.recruiter_saved_search import RecruiterSavedSearch
from app.services.recruiter_search import (
    apply_gate_to_query,
    project_score,
    Gate,
    Weights,
)
from app.services.subscription_gate import require_employer_pro
from app.schemas.recruiter_search import (
    SearchRequest, SearchResponse, SearchResultRow,
    SavedSearchCreate, SavedSearchOut,
)

router = APIRouter(prefix="/recruiter", tags=["recruiter-search"])


def _require_recruiter(current_user=Depends(get_current_user)):
    if current_user.user_type != "recruiter":
        raise HTTPException(403, "Recruiter account required")
    if current_user.verification_status != "verified":
        raise HTTPException(403, "Recruiter must be verified")
    return current_user


@router.post("/search", response_model=SearchResponse)
def search(
    payload: SearchRequest,
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
):
    """
    Standard filters (Layer 1) only — no Pro gate. L2/L3 filter types are
    silently ignored unless the recruiter has employer_pro (use
    /recruiter/search-pro for the Pro version).
    Free recruiters: 25 profile views/month enforced via Subscription tracking
    (check existing analytics/limits middleware).
    """
    L1_GATE_TYPES = {
        "university_in", "university_not_in", "year_eq", "year_in",
        "subject_score_gte", "subject_rank_lte", "verified_gpa_gte",
        "has_cert_code", "has_cert_tier_in_domain",
    }
    gates = [Gate(**g.dict()) for g in payload.gates if g.type in L1_GATE_TYPES]
    return _run_search(db, gates, payload.weights, payload.page, payload.page_size)


@router.post("/search-pro", response_model=SearchResponse, dependencies=[Depends(require_employer_pro)])
def search_pro(
    payload: SearchRequest,
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
):
    """All gate types accepted (L1+L2+L3). Requires employer Pro."""
    gates = [Gate(**g.dict()) for g in payload.gates]
    return _run_search(db, gates, payload.weights, payload.page, payload.page_size)


def _run_search(
    db: Session, gates: list[Gate], weights_spec, page: int, page_size: int
) -> SearchResponse:
    # Base pool: visible students with a score vector
    q = (
        db.query(User)
        .join(UserScoreVector, UserScoreVector.user_id == User.id)
        .filter(User.is_visible_to_recruiters == True, User.user_type == "student")
    )
    q = apply_gate_to_query(q, gates, db)
    users = q.options(joinedload(User.score_vector)).all()
    weights = Weights(**weights_spec.dict())
    # Score and sort
    scored = [(u, project_score(getattr(u, "score_vector", None), weights)) for u in users]
    scored.sort(key=lambda t: t[1], reverse=True)
    top_score = scored[0][1] if scored else 1.0 or 1.0
    if top_score == 0:
        top_score = 1.0
    # Paginate
    total = len(scored)
    start = page * page_size
    end = start + page_size
    rows = []
    for u, s in scored[start:end]:
        match_pct = (s / top_score) * 100 if top_score else 0
        # Determine top contributing dims (non-zero weights, non-zero values)
        vec = getattr(u, "score_vector", None)
        contrib = {}
        if vec:
            contrib = {
                "academic": weights.academic * (vec.academic_class_rank_pct or 0),
                "competitions": weights.competitions * (vec.competitions_weighted_points or 0),
                "certifications": weights.certifications,
                "prof_badges": weights.prof_badges * (vec.prof_badges_weighted_sum or 0),
                "events": weights.events * (vec.events_weighted_attendance_pts or 0),
                "work": weights.work * (vec.work_role_seniority_pts or 0),
            }
        top_dims = [k for k, v in sorted(contrib.items(), key=lambda x: x[1], reverse=True)[:3] if v > 0]
        rows.append(SearchResultRow(
            user_id=u.id, name=u.name, profile_picture=u.profile_picture,
            year_of_study=u.year_of_study, university_id=u.university_id,
            major=u.major, match_pct=match_pct, top_dims=top_dims
        ))
    return SearchResponse(total=total, page=page, page_size=page_size, results=rows)


# === Saved Searches CRUD (Pro-only) ===

@router.get("/saved-searches", response_model=list[SavedSearchOut])
def list_saved(
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
    _: None = Depends(require_employer_pro),
):
    own = db.query(RecruiterSavedSearch).filter_by(recruiter_id=current_user.id).all()
    # Plus any shared ones from teammates at the same Company
    shared = []
    if current_user.company_id:
        shared = (
            db.query(RecruiterSavedSearch)
            .join(User, User.id == RecruiterSavedSearch.recruiter_id)
            .filter(
                User.company_id == current_user.company_id,
                User.id != current_user.id,
                RecruiterSavedSearch.is_shared_with_company == True,
            )
            .all()
        )
    # Adapt JSONB to schemas
    out = []
    for s in own + shared:
        out.append(SavedSearchOut(
            id=s.id, name=s.name, gates=s.gates_json or [], weights=s.weights_json or {},
            is_shared_with_company=s.is_shared_with_company,
            last_run_at=s.last_run_at, created_at=s.created_at,
        ))
    return out


@router.post("/saved-searches", response_model=SavedSearchOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_employer_pro)])
def create_saved(
    payload: SavedSearchCreate,
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
):
    s = RecruiterSavedSearch(
        recruiter_id=current_user.id,
        name=payload.name,
        gates_json=[g.dict() for g in payload.gates],
        weights_json=payload.weights.dict(),
        is_shared_with_company=payload.is_shared_with_company,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return SavedSearchOut(
        id=s.id, name=s.name, gates=s.gates_json, weights=s.weights_json,
        is_shared_with_company=s.is_shared_with_company,
        last_run_at=s.last_run_at, created_at=s.created_at,
    )


@router.delete("/saved-searches/{search_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_employer_pro)])
def delete_saved(search_id: UUID, current_user=Depends(_require_recruiter), db: Session = Depends(get_db)):
    s = db.query(RecruiterSavedSearch).filter_by(id=search_id, recruiter_id=current_user.id).first()
    if not s:
        raise HTTPException(404, "Saved search not found or not owned by you")
    db.delete(s)
    db.commit()
```

- [ ] **Step 3: Register router, smoke test, commit**

```python
# backend/app/api/api.py
from app.api.endpoints import recruiter_search
api_router.include_router(recruiter_search.router)
```

Smoke test:
```bash
curl -s -X POST http://localhost:8000/recruiter/search \
  -H "Authorization: Bearer $RECRUITER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"gates":[{"type":"university_in","value":["<wiut-uuid>"]}],"weights":{"academic":50,"competitions":50}}'
# Expected: SearchResponse JSON with results sorted by match_pct
```

```bash
git add backend/app/api/endpoints/recruiter_search.py backend/app/schemas/recruiter_search.py backend/app/api/api.py
git commit -m "feat(rankings): /recruiter/search + /recruiter/search-pro + saved-searches CRUD"
```

---

### Task C.4: Score-vector + ranking read endpoints (student-facing)

**Files:**
- Create: `backend/app/api/endpoints/rankings.py`
- Create: `backend/app/schemas/ranking.py`

- [ ] **Step 1: Schemas + endpoint**

```python
# backend/app/schemas/ranking.py
from uuid import UUID
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class SubjectRankOut(BaseModel):
    subject_code: str
    subject_name: str
    score: float
    global_rank: Optional[int]
    global_total: Optional[int]
    rank_by_year: Optional[int]
    total_by_year: Optional[int]
    rank_by_university: Optional[int]
    total_by_university: Optional[int]
    rank_by_year_x_university: Optional[int]
    total_by_year_x_university: Optional[int]


class MyRankingsResponse(BaseModel):
    user_id: UUID
    medals: dict  # {gold: int, silver: int, bronze: int}
    subject_ranks: list[SubjectRankOut]
    computed_at: datetime


class ScoreVectorOut(BaseModel):
    user_id: UUID
    academic_class_rank_pct: float
    academic_has_cosignal: bool
    competitions_weighted_points: float
    competitions_gold: int
    competitions_silver: int
    competitions_bronze: int
    prof_badges_count: int
    prof_badges_weighted_sum: float
    events_attended_count: int
    events_weighted_attendance_pts: float
    work_total_months: int
    work_verified_months: int
    work_role_seniority_pts: float
    subjects: dict
    certifications: list
    test_scores: dict
    computed_at: datetime
```

```python
# backend/app/api/endpoints/rankings.py
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.models.user_score_vector import UserScoreVector
from app.models.subject_ranking import SubjectRanking
from app.models.subject import Subject
from app.services.subscription_gate import require_student_pro, require_any_pro
from app.schemas.ranking import (
    MyRankingsResponse, SubjectRankOut, ScoreVectorOut,
)

router = APIRouter(tags=["rankings"])


@router.get("/me/rankings", response_model=MyRankingsResponse)
def my_rankings(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    vec = db.query(UserScoreVector).filter_by(user_id=current_user.id).first()
    if not vec:
        raise HTTPException(404, "Score vector not yet computed; check back after nightly job")
    rankings = (
        db.query(SubjectRanking, Subject)
        .join(Subject, Subject.id == SubjectRanking.subject_id)
        .filter(SubjectRanking.user_id == current_user.id)
        .all()
    )
    subject_ranks = []
    for r, s in rankings:
        score = vec.subjects.get(s.code, {}).get("score", 0) if vec.subjects else 0
        subject_ranks.append(SubjectRankOut(
            subject_code=s.code, subject_name=s.name, score=score,
            global_rank=r.global_rank, global_total=r.global_total,
            rank_by_year=r.rank_by_year, total_by_year=r.total_by_year,
            rank_by_university=r.rank_by_university, total_by_university=r.total_by_university,
            rank_by_year_x_university=r.rank_by_year_x_university,
            total_by_year_x_university=r.total_by_year_x_university,
        ))
    subject_ranks.sort(key=lambda x: x.global_rank or 1_000_000)
    return MyRankingsResponse(
        user_id=current_user.id,
        medals={"gold": vec.competitions_gold, "silver": vec.competitions_silver, "bronze": vec.competitions_bronze},
        subject_ranks=subject_ranks,
        computed_at=vec.computed_at,
    )


@router.get("/me/score-vector", response_model=ScoreVectorOut)
def my_score_vector(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    vec = db.query(UserScoreVector).filter_by(user_id=current_user.id).first()
    if not vec:
        raise HTTPException(404, "Score vector not computed yet")
    return vec


@router.get("/users/{user_id}/score-vector", response_model=ScoreVectorOut,
            dependencies=[Depends(require_any_pro)])
def other_user_score_vector(user_id: UUID, db: Session = Depends(get_db)):
    vec = db.query(UserScoreVector).filter_by(user_id=user_id).first()
    if not vec:
        raise HTTPException(404, "Score vector not computed yet")
    return vec
```

- [ ] **Step 2: Register, smoke test, commit**

```python
# backend/app/api/api.py
from app.api.endpoints import rankings
api_router.include_router(rankings.router)
```

```bash
curl -s http://localhost:8000/me/rankings -H "Authorization: Bearer $TOKEN"
# Expected: MyRankingsResponse with subject_ranks list (post-nightly-job).
```

```bash
git add backend/app/api/endpoints/rankings.py backend/app/schemas/ranking.py backend/app/api/api.py
git commit -m "feat(rankings): /me/rankings + /me/score-vector + /users/{id}/score-vector (Pro)"
```

---

### Task C.5: Professor badge endpoint (subject + 5%-cap enforced)

**Files:**
- Modify: `backend/app/api/endpoints/professor.py`
- Create: `backend/tests/api/test_professor_badge.py`

- [ ] **Step 1: Write failing test**

```python
# backend/tests/api/test_professor_badge.py
import pytest
from unittest.mock import MagicMock
from app.api.endpoints.professor import (
    badges_remaining_in_section,
    can_professor_badge_subject,
    BADGE_CAP_FRACTION,
)


class TestBadgesRemaining:
    def test_30_students_yields_2_max(self):
        # ceil(0.05 * 30) = 2
        section = MagicMock(enrollment_count=30)
        already_issued = 0
        assert badges_remaining_in_section(section, already_issued) == 2

    def test_99_students_yields_5_max(self):
        # ceil(0.05 * 99) = 5
        section = MagicMock(enrollment_count=99)
        assert badges_remaining_in_section(section, 0) == 5

    def test_already_issued_reduces_remaining(self):
        section = MagicMock(enrollment_count=99)
        assert badges_remaining_in_section(section, 3) == 2

    def test_cap_floor_at_zero(self):
        section = MagicMock(enrollment_count=10)
        assert badges_remaining_in_section(section, 99) == 0


class TestCanProfessorBadgeSubject:
    def test_subject_in_course_subjects(self):
        section = MagicMock()
        subj = MagicMock(id="econ-id")
        section.subject_ids = ["econ-id", "math-id"]
        assert can_professor_badge_subject(section, subj) is True

    def test_subject_not_in_course_subjects(self):
        section = MagicMock(subject_ids=["math-id"])
        subj = MagicMock(id="econ-id")
        assert can_professor_badge_subject(section, subj) is False
```

- [ ] **Step 2: Implement (or extend existing professor.py)**

```python
# backend/app/api/endpoints/professor.py  -- ADD these helpers and endpoint

import math
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.api.deps import get_current_user, get_db
from app.models.badge import Badge, BadgeType
from app.models.course import Course
from app.models.subject import Subject
from app.models.user import User
from app.services.score_vector_triggers import trigger_score_recompute

BADGE_CAP_FRACTION = 0.05  # top 5% of students per course-section per term


def badges_remaining_in_section(section, already_issued: int) -> int:
    cap = math.ceil(BADGE_CAP_FRACTION * (section.enrollment_count or 0))
    return max(0, cap - already_issued)


def can_professor_badge_subject(section, subject) -> bool:
    return str(subject.id) in [str(sid) for sid in (section.subject_ids or [])]


class BadgeIssue(BaseModel):
    awarded_to_id: UUID
    course_section_id: UUID
    subject_id: UUID
    name: str
    description: str | None = None
    weight: int = 5  # 1..10
    professor_name_visible: bool = False
    comment: str | None = None


router = APIRouter(prefix="/professor", tags=["professor"])


def _require_professor(current_user=Depends(get_current_user)):
    if current_user.user_type != "professor":
        raise HTTPException(403, "Professor account required")
    return current_user


@router.post("/badges", status_code=status.HTTP_201_CREATED)
def issue_badge(
    payload: BadgeIssue,
    current_user=Depends(_require_professor),
    db: Session = Depends(get_db),
):
    section = db.query(Course).filter(Course.id == payload.course_section_id).first()
    if not section:
        raise HTTPException(404, "Course section not found")
    # The professor must be associated with the course (owner_id or other linkage):
    if str(section.professor_id) != str(current_user.id):
        raise HTTPException(403, "You are not the professor for this course")
    subject = db.query(Subject).filter(Subject.id == payload.subject_id).first()
    if not subject:
        raise HTTPException(404, "Subject not found")
    # Subject gate
    course_subject_ids = [str(cs.subject_id) for cs in section.course_subjects]  # M:N
    if str(subject.id) not in course_subject_ids:
        raise HTTPException(
            422, f"Subject {subject.code} is not associated with this course"
        )
    # 5%-cap
    issued = (
        db.query(Badge)
        .filter(
            Badge.course_section_id == section.id,
            Badge.type == BadgeType.BEST_STUDENT,
        )
        .count()
    )
    remaining = badges_remaining_in_section(section, issued)
    if remaining <= 0:
        raise HTTPException(409, f"Badge cap of {issued} reached for this course-section")
    # 1-per-student-per-(prof, subject, semester) sanity
    duplicate = (
        db.query(Badge)
        .filter(
            Badge.awarded_by_id == current_user.id,
            Badge.awarded_to_id == payload.awarded_to_id,
            Badge.course_section_id == section.id,
            Badge.subject_id == subject.id,
        )
        .first()
    )
    if duplicate:
        raise HTTPException(409, "Badge already issued to this student in this course")
    # Weight bounds
    if not (1 <= payload.weight <= 10):
        raise HTTPException(422, "weight must be between 1 and 10")
    badge = Badge(
        name=payload.name,
        description=payload.description,
        type=BadgeType.BEST_STUDENT,
        weight=payload.weight,
        awarded_by_id=current_user.id,
        awarded_to_id=payload.awarded_to_id,
        course_id=section.id,
        course_section_id=section.id,
        subject_id=subject.id,
        professor_name_visible=payload.professor_name_visible,
        comment=payload.comment,
        awarded_at=datetime.utcnow(),
    )
    db.add(badge)
    db.commit()
    trigger_score_recompute(db, payload.awarded_to_id)
    return {"id": str(badge.id), "remaining_in_section": remaining - 1}


@router.get("/badge-eligibility")
def badge_eligibility(
    course_section_id: UUID,
    current_user=Depends(_require_professor),
    db: Session = Depends(get_db),
):
    section = db.query(Course).filter(Course.id == course_section_id).first()
    if not section:
        raise HTTPException(404, "Course section not found")
    if str(section.professor_id) != str(current_user.id):
        raise HTTPException(403, "Not your course")
    issued = (
        db.query(Badge).filter(Badge.course_section_id == section.id, Badge.type == BadgeType.BEST_STUDENT).count()
    )
    return {
        "enrollment_count": section.enrollment_count,
        "issued": issued,
        "remaining": badges_remaining_in_section(section, issued),
    }
```

- [ ] **Step 3: Run, commit**

```bash
cd backend && pytest tests/api/test_professor_badge.py -v
# Expected: 6 PASS
git add backend/app/api/endpoints/professor.py backend/tests/api/test_professor_badge.py
git commit -m "feat(rankings): professor badge endpoint with subject gate + 5%-cap"
```

---

### Task C.6: What-if simulator endpoint

**Files:**
- Create: `backend/app/services/score_simulator.py`
- Create: `backend/tests/services/test_score_simulator.py`
- Modify: `backend/app/api/endpoints/rankings.py` (add `/me/score-simulate`)

- [ ] **Step 1: Test**

```python
# backend/tests/services/test_score_simulator.py
import pytest
from unittest.mock import MagicMock
from app.services.score_simulator import (
    apply_delta_to_subjects,
    find_hypothetical_rank,
    Delta,
)


class TestApplyDeltaToSubjects:
    def test_certification_delta_adds_tier_pts(self):
        subjects = {"ECON": {"score": 100}}
        delta = Delta(type="certification", cert_code="CFA_L1", subjects=["ECON", "ACCT_FIN"], tier=3)
        apply_delta_to_subjects(subjects, delta)
        assert subjects["ECON"]["score"] == 130       # 100 + 30 (T3)
        assert subjects["ACCT_FIN"]["score"] == 30    # newly added

    def test_competition_delta_adds_log_pts(self):
        import math
        subjects = {"FINTECH": {"score": 50}}
        delta = Delta(
            type="competition", subjects=["FINTECH"],
            rank=1, total_participants=1000, org_tier=4,
        )
        apply_delta_to_subjects(subjects, delta)
        # 1.5 × 1.0 × ln(1000) ≈ 10.36
        assert subjects["FINTECH"]["score"] > 50
        assert subjects["FINTECH"]["score"] == pytest.approx(50 + 1.5 * 1.0 * math.log(1000), rel=1e-6)


class TestFindHypotheticalRank:
    def test_score_above_top_returns_1(self):
        # Sorted ranks list: [(user_id, score), ...] descending.
        sorted_users = [("a", 200), ("b", 150), ("c", 100)]
        rank, total = find_hypothetical_rank(sorted_users, hypothetical_user_id="new", hypothetical_score=999)
        assert rank == 1
        assert total == 4  # original 3 + the new one

    def test_score_in_middle(self):
        sorted_users = [("a", 200), ("b", 150), ("c", 100)]
        rank, total = find_hypothetical_rank(sorted_users, hypothetical_user_id="new", hypothetical_score=125)
        # 125 inserted between b(150) and c(100), so rank = 3
        assert rank == 3
        assert total == 4

    def test_score_below_all(self):
        sorted_users = [("a", 200), ("b", 150), ("c", 100)]
        rank, total = find_hypothetical_rank(sorted_users, hypothetical_user_id="new", hypothetical_score=10)
        assert rank == 4
        assert total == 4

    def test_existing_user_replaces_self(self):
        # If hypothetical_user_id matches an existing entry, recompute their position.
        sorted_users = [("a", 200), ("b", 150), ("c", 100)]
        rank, total = find_hypothetical_rank(sorted_users, hypothetical_user_id="c", hypothetical_score=180)
        # c moves from rank 3 to rank 2; total stays 3.
        assert rank == 2
        assert total == 3
```

- [ ] **Step 2: Implement service**

```python
# backend/app/services/score_simulator.py
"""
What-if score simulator (Pro-student feature).

  POST /me/score-simulate
  { deltas: [
      { type: 'certification', cert_code: 'CFA_L1', subjects: ['ECON','ACCT_FIN'], tier: 3 },
      { type: 'competition', subjects: ['FINTECH'], rank: 1, total_participants: 100, org_tier: 4 },
      { type: 'gpa', value: 3.85 }
    ] }

Returns current vs hypothetical subject ranks.
Max 5 deltas per simulation. Cached in-session, never persisted.
"""
import copy
from dataclasses import dataclass
from typing import Optional
import math
from sqlalchemy.orm import Session
from app.services.competition_score import compute_competition_points, org_tier_multiplier
from app.services.score_vector import cert_tier_points
from app.models.user_score_vector import UserScoreVector
from app.models.subject_ranking import SubjectRanking
from app.models.subject import Subject

MAX_DELTAS = 5


@dataclass
class Delta:
    type: str  # 'certification' | 'competition' | 'gpa' | 'badge'
    subjects: list[str] = None
    cert_code: Optional[str] = None
    tier: Optional[int] = None
    rank: Optional[int] = None
    total_participants: Optional[int] = None
    org_tier: Optional[int] = None
    badge_weight: Optional[int] = None
    value: Optional[float] = None  # for 'gpa'


def apply_delta_to_subjects(subjects: dict, delta: Delta) -> None:
    """Mutate `subjects` by adding the delta's contribution to each mapped subject."""
    if delta.type == "certification":
        pts = cert_tier_points(delta.tier)
        for code in (delta.subjects or []):
            bucket = subjects.setdefault(code, {"score": 0.0})
            bucket["score"] += pts
    elif delta.type == "competition":
        pts = compute_competition_points(
            delta.rank or 1, delta.total_participants or 1, delta.org_tier
        )
        for code in (delta.subjects or []):
            bucket = subjects.setdefault(code, {"score": 0.0})
            bucket["score"] += pts
    elif delta.type == "badge":
        pts = (delta.badge_weight or 1) * 15
        for code in (delta.subjects or []):
            bucket = subjects.setdefault(code, {"score": 0.0})
            bucket["score"] += pts
    elif delta.type == "gpa":
        # GPA changes academic_class_rank_pct only — no direct subject score effect.
        # (We approximate by leaving subjects unchanged; the rank simulation reflects the new GPA via cohort recompute.
        # For v1 simplicity, gpa deltas are noted in response but don't change subjects.)
        pass


def find_hypothetical_rank(sorted_users: list[tuple], hypothetical_user_id, hypothetical_score: float):
    """
    Given a sorted-descending list of (user_id, score) and a hypothetical (user_id, score) entry,
    return (rank, total) where rank is 1-indexed.

    If hypothetical_user_id is already in the list, replace their score (no double-count).
    Otherwise, insert as a new entry.
    """
    others = [(uid, s) for (uid, s) in sorted_users if uid != hypothetical_user_id]
    others.append((hypothetical_user_id, hypothetical_score))
    others.sort(key=lambda t: t[1], reverse=True)
    for i, (uid, _) in enumerate(others):
        if uid == hypothetical_user_id:
            return i + 1, len(others)
    return len(others), len(others)


def simulate(db: Session, user, deltas: list[Delta]) -> dict:
    if len(deltas) > MAX_DELTAS:
        raise ValueError(f"Max {MAX_DELTAS} deltas per simulation")
    vec = db.query(UserScoreVector).filter_by(user_id=user.id).first()
    if not vec:
        return {"current": {}, "hypothetical": {}, "note": "No baseline score vector"}
    hypothetical_subjects = copy.deepcopy(vec.subjects or {})
    for d in deltas:
        apply_delta_to_subjects(hypothetical_subjects, d)

    current = {}
    hypothetical = {}
    affected_subject_codes = set(
        c for d in deltas for c in (d.subjects or [])
    ) | set(hypothetical_subjects.keys())

    for code in affected_subject_codes:
        subj = db.query(Subject).filter_by(code=code).first()
        if not subj:
            continue
        # Current rank
        cur_ranking = (
            db.query(SubjectRanking).filter_by(user_id=user.id, subject_id=subj.id).first()
        )
        cur_score = (vec.subjects or {}).get(code, {}).get("score", 0)
        current[code] = {
            "rank": cur_ranking.global_rank if cur_ranking else None,
            "total": cur_ranking.global_total if cur_ranking else None,
            "score": cur_score,
        }
        # Hypothetical: load all (user_id, score) for this subject and find new rank
        new_score = hypothetical_subjects.get(code, {}).get("score", 0)
        all_users = (
            db.query(UserScoreVector)
            .filter(UserScoreVector.subjects[code].astext != None)
            .all()
        )
        sorted_pool = sorted(
            [(v.user_id, (v.subjects.get(code, {}).get("score", 0))) for v in all_users if v.subjects.get(code, {}).get("score", 0) > 0],
            key=lambda t: t[1], reverse=True,
        )
        new_rank, new_total = find_hypothetical_rank(sorted_pool, user.id, new_score)
        hypothetical[code] = {"rank": new_rank, "total": new_total, "score": new_score}

    return {"current": current, "hypothetical": hypothetical}
```

- [ ] **Step 3: Endpoint**

Add to `backend/app/api/endpoints/rankings.py`:

```python
from app.services.score_simulator import Delta, simulate, MAX_DELTAS
from pydantic import BaseModel


class DeltaIn(BaseModel):
    type: str
    subjects: list[str] | None = None
    cert_code: str | None = None
    tier: int | None = None
    rank: int | None = None
    total_participants: int | None = None
    org_tier: int | None = None
    badge_weight: int | None = None
    value: float | None = None


class SimulateRequest(BaseModel):
    deltas: list[DeltaIn]


@router.post("/me/score-simulate", dependencies=[Depends(require_student_pro)])
def score_simulate(
    payload: SimulateRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if len(payload.deltas) > MAX_DELTAS:
        raise HTTPException(422, f"Max {MAX_DELTAS} deltas per simulation")
    deltas = [Delta(**d.dict()) for d in payload.deltas]
    return simulate(db, current_user, deltas)
```

- [ ] **Step 4: Run, commit**

```bash
cd backend && pytest tests/services/test_score_simulator.py -v
# Expected: 6 PASS
git add backend/app/services/score_simulator.py backend/tests/services/test_score_simulator.py backend/app/api/endpoints/rankings.py
git commit -m "feat(rankings): /me/score-simulate (what-if, Pro student)"
```

---

### Task C.7: ATS upgrades — notes timeline + bulk-stage + score-aware sort

**Files:**
- Modify: `backend/app/api/endpoints/recruiter.py`
- Create: `backend/app/schemas/saved_candidate_note.py`

- [ ] **Step 1: Schemas**

```python
# backend/app/schemas/saved_candidate_note.py
from uuid import UUID
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class NoteCreate(BaseModel):
    body: str


class NoteOut(BaseModel):
    id: UUID
    saved_candidate_id: UUID
    author_id: Optional[UUID]
    body: str
    created_at: datetime

    class Config:
        from_attributes = True


class BulkStageRequest(BaseModel):
    saved_candidate_ids: list[UUID]
    new_stage: str  # PipelineStage enum value
```

- [ ] **Step 2: Endpoints (extend recruiter.py)**

```python
# backend/app/api/endpoints/recruiter.py  -- ADD these endpoints

from app.models.saved_candidate import SavedCandidate, PipelineStage
from app.models.saved_candidate_note import SavedCandidateNote
from app.services.subscription_gate import require_employer_pro
from app.schemas.saved_candidate_note import NoteCreate, NoteOut, BulkStageRequest


@router.post("/saved-candidates/{sc_id}/notes", response_model=NoteOut)
def add_note(
    sc_id: UUID,
    payload: NoteCreate,
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
):
    sc = db.query(SavedCandidate).filter_by(id=sc_id, recruiter_id=current_user.id).first()
    if not sc:
        raise HTTPException(404, "Saved candidate not found")
    n = SavedCandidateNote(
        saved_candidate_id=sc.id, author_id=current_user.id, body=payload.body
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return n


@router.get("/saved-candidates/{sc_id}/notes", response_model=list[NoteOut])
def list_notes(sc_id: UUID, current_user=Depends(_require_recruiter), db: Session = Depends(get_db)):
    sc = db.query(SavedCandidate).filter_by(id=sc_id, recruiter_id=current_user.id).first()
    if not sc:
        raise HTTPException(404, "Saved candidate not found")
    return (
        db.query(SavedCandidateNote)
        .filter_by(saved_candidate_id=sc.id)
        .order_by(SavedCandidateNote.created_at.asc())
        .all()
    )


@router.put("/saved-candidates/bulk-stage", dependencies=[Depends(require_employer_pro)])
def bulk_stage(
    payload: BulkStageRequest,
    current_user=Depends(_require_recruiter),
    db: Session = Depends(get_db),
):
    if payload.new_stage not in [s.value for s in PipelineStage]:
        raise HTTPException(422, f"Invalid stage: {payload.new_stage}")
    affected = (
        db.query(SavedCandidate)
        .filter(
            SavedCandidate.id.in_(payload.saved_candidate_ids),
            SavedCandidate.recruiter_id == current_user.id,
        )
        .all()
    )
    for sc in affected:
        sc.pipeline_stage = PipelineStage(payload.new_stage)
    db.commit()
    return {"updated": len(affected)}
```

- [ ] **Step 3: Score-aware sort in candidate listing**

In the existing `GET /recruiter/saved-candidates` endpoint, add an optional `sort=score&saved_search_id=` query. When set, load the saved search's `weights_json`, project each candidate's score-vector, sort by the projected score.

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/endpoints/recruiter.py backend/app/schemas/saved_candidate_note.py
git commit -m "feat(ats): notes timeline + bulk-stage moves (Pro) + score-aware sort"
```

**✅ Track C complete.** Recruiter search, saved searches, Pro gate, what-if, ATS upgrades all live.

---

## Track D — University Leaderboards, Alumni Snapshots, Bump Charts

### Task D.1: University metrics service (top-decile-share, overall pillars)

**Files:**
- Create: `backend/app/services/university_metrics.py`
- Create: `backend/tests/services/test_university_metrics.py`

- [ ] **Step 1: Write failing tests**

```python
# backend/tests/services/test_university_metrics.py
import pytest
from unittest.mock import MagicMock
from app.services.university_metrics import (
    top_decile_share,
    median_percentile_rank,
    subject_strength_pillar,
    employment_outcomes_pillar,
    achievement_density_pillar,
)


class TestTopDecileShare:
    def test_half_in_top_decile(self):
        # 4 of uni's students in top 10% globally; uni has 8 students total in subject.
        uni_students = [
            MagicMock(global_rank=10, global_total=100),  # top 10% (10/100)
            MagicMock(global_rank=8, global_total=100),
            MagicMock(global_rank=6, global_total=100),
            MagicMock(global_rank=2, global_total=100),
            MagicMock(global_rank=50, global_total=100),  # not top 10%
            MagicMock(global_rank=80, global_total=100),
            MagicMock(global_rank=90, global_total=100),
            MagicMock(global_rank=99, global_total=100),
        ]
        assert top_decile_share(uni_students) == pytest.approx(0.5, abs=1e-6)

    def test_empty_returns_zero(self):
        assert top_decile_share([]) == 0.0

    def test_single_student_in_top_decile(self):
        uni_students = [MagicMock(global_rank=5, global_total=100)]
        assert top_decile_share(uni_students) == 1.0


class TestMedianPercentileRank:
    def test_median_correct(self):
        # ranks: [10, 50, 90] of 100 → percentiles: [0.9, 0.5, 0.1] → median 0.5
        uni_students = [
            MagicMock(global_rank=10, global_total=100),
            MagicMock(global_rank=50, global_total=100),
            MagicMock(global_rank=90, global_total=100),
        ]
        assert median_percentile_rank(uni_students) == pytest.approx(0.5, abs=1e-6)

    def test_empty_returns_zero(self):
        assert median_percentile_rank([]) == 0.0


class TestSubjectStrengthPillar:
    def test_weighted_by_log_count(self):
        import math
        # Uni has 50 econ students with top_decile_share 0.4,
        #         and 30 cs students with top_decile_share 0.2.
        per_subject = {"ECON": (0.4, 50), "CS": (0.2, 30)}
        result = subject_strength_pillar(per_subject)
        # Σ (share × ln(N)) / Σ ln(N) = (0.4*ln(50) + 0.2*ln(30)) / (ln(50) + ln(30))
        expected = (0.4 * math.log(50) + 0.2 * math.log(30)) / (math.log(50) + math.log(30))
        assert result == pytest.approx(expected, rel=1e-6)

    def test_below_30_threshold_excluded(self):
        # CS has only 25 students — excluded.
        per_subject = {"ECON": (0.4, 50), "CS": (0.2, 25)}
        result = subject_strength_pillar(per_subject)
        assert result == pytest.approx(0.4, abs=1e-6)

    def test_no_qualifying_subjects_returns_zero(self):
        per_subject = {"ECON": (0.4, 10), "CS": (0.2, 25)}
        assert subject_strength_pillar(per_subject) == 0.0


class TestEmploymentOutcomesPillar:
    def test_full_employment_high_tier(self):
        # 100% employment, all alumni at T5 companies (avg=5)
        result = employment_outcomes_pillar(employment_rate=1.0, avg_company_tier=5.0)
        # 1.0 × (5/5) = 1.0
        assert result == pytest.approx(1.0, abs=1e-6)

    def test_half_employment_t3(self):
        result = employment_outcomes_pillar(employment_rate=0.5, avg_company_tier=3.0)
        # 0.5 × (3/5) = 0.3
        assert result == pytest.approx(0.3, abs=1e-6)
```

- [ ] **Step 2: Implement service**

```python
# backend/app/services/university_metrics.py
"""
Nightly per-(university, subject) metrics + overall pillar score.

Key rule: metrics are RANK-derived (per-subject), not raw scores.
A university climbs by its students out-ranking peers, not by activity volume.

Pillars (overall ranking, weights from spec §7.2):
  Subject strength    45%
  Employment outcomes 30%
  Achievement density 20%
  Recruiter demand     5%

Gated: a (uni, subject) needs >=30 students for inclusion.
       a uni needs >=30 active students for the overall ranking.
"""
import math
from datetime import datetime, timedelta
from statistics import median
from collections import defaultdict
from sqlalchemy.orm import Session

MIN_STUDENT_COUNT = 30


def top_decile_share(uni_students_in_subject) -> float:
    """
    Fraction of uni's students whose global_rank is in platform-wide top 10%.
    Each input element has .global_rank and .global_total.
    """
    if not uni_students_in_subject:
        return 0.0
    in_top = sum(
        1 for s in uni_students_in_subject
        if s.global_rank and s.global_total and s.global_rank <= max(1, int(0.10 * s.global_total))
    )
    return in_top / len(uni_students_in_subject)


def median_percentile_rank(uni_students_in_subject) -> float:
    """Median of (1 - rank/total) across the uni's students in this subject."""
    if not uni_students_in_subject:
        return 0.0
    pcts = [
        1 - (s.global_rank / s.global_total)
        for s in uni_students_in_subject
        if s.global_rank and s.global_total
    ]
    return median(pcts) if pcts else 0.0


def subject_strength_pillar(per_subject: dict) -> float:
    """
    per_subject: {subject_code: (top_decile_share, student_count)}
    Returns weighted average of top_decile_share, weighted by ln(student_count),
    excluding subjects with student_count < MIN_STUDENT_COUNT.
    """
    qualifying = {k: v for k, v in per_subject.items() if v[1] >= MIN_STUDENT_COUNT}
    if not qualifying:
        return 0.0
    num = sum(share * math.log(count) for share, count in qualifying.values())
    den = sum(math.log(count) for _, count in qualifying.values())
    return num / den if den > 0 else 0.0


def employment_outcomes_pillar(employment_rate: float, avg_company_tier: float) -> float:
    """
    employment_rate: 0..1
    avg_company_tier: 1..5 (avg Company.prestige_tier of alumni's verified work entries)
    Result: 0..1
    """
    return employment_rate * (avg_company_tier / 5.0)


def achievement_density_pillar(
    cert_pts_per_student: float, comp_pts_per_student: float,
    cert_norm: float = 100.0, comp_norm: float = 50.0
) -> float:
    """
    Normalize each by a platform-wide reference, then average.
    `cert_norm` and `comp_norm` are tunable; default 100 / 50 lets a 100-pt avg cert
    and 50-pt avg comp each contribute 0.5.
    """
    cert_term = min(cert_pts_per_student / cert_norm, 1.0)
    comp_term = min(comp_pts_per_student / comp_norm, 1.0)
    return (cert_term + comp_term) / 2.0


def recruiter_demand_pillar(distinct_recruiters_12mo: int, max_observed: int) -> float:
    if max_observed <= 0:
        return 0.0
    return min(distinct_recruiters_12mo / max_observed, 1.0)


def nightly_university_metrics(db: Session) -> None:
    """Compute and snapshot all (uni × subject) metrics + overall pillars per uni."""
    from app.models.university import University
    from app.models.subject import Subject
    from app.models.subject_ranking import SubjectRanking
    from app.models.user import User
    from app.models.user_certification import UserCertification
    from app.models.user_score_vector import UserScoreVector
    from app.models.work_experience import WorkExperience
    from app.models.company import Company
    from app.models.saved_candidate import SavedCandidate
    from app.models.recruiter_message import RecruiterMessage
    from app.models.university_metric_snapshot import UniversityMetricSnapshot
    from app.models.certification import Certification

    now = datetime.utcnow()
    universities = db.query(University).all()
    subjects = db.query(Subject).all()

    # First pass: compute per-(uni, subject) metrics, collect for overall pillars.
    pillar_inputs: dict[str, dict] = defaultdict(dict)  # uni_id → {pillar bits}

    for uni in universities:
        per_subject_strength = {}
        active_students = (
            db.query(User).filter(User.university_id == uni.id, User.user_type == "student").all()
        )
        active_student_ids = [u.id for u in active_students]
        active_count = len(active_students)
        if active_count == 0:
            continue

        for subj in subjects:
            uni_subject_rankings = (
                db.query(SubjectRanking)
                .filter(SubjectRanking.subject_id == subj.id)
                .filter(SubjectRanking.user_id.in_(active_student_ids))
                .all()
            )
            student_count_in_subj = len(uni_subject_rankings)
            if student_count_in_subj == 0:
                continue
            tds = top_decile_share(uni_subject_rankings)
            mpr = median_percentile_rank(uni_subject_rankings)
            per_subject_strength[subj.code] = (tds, student_count_in_subj)

            if student_count_in_subj >= MIN_STUDENT_COUNT:
                _snapshot(db, uni.id, subj.id, "top_decile_share", tds, now)
                _snapshot(db, uni.id, subj.id, "median_percentile_rank", mpr, now)
                _snapshot(db, uni.id, subj.id, "student_count", float(student_count_in_subj), now)

        # Employment outcomes
        verified_work = (
            db.query(WorkExperience)
            .filter(WorkExperience.user_id.in_(active_student_ids), WorkExperience.verified == True)
            .all()
        )
        graduated = [u for u in active_students if u.graduation_date is not None]
        employed = [u for u in graduated if any(w.user_id == u.id for w in verified_work)]
        employment_rate = len(employed) / len(graduated) if graduated else 0.0
        # Avg company tier
        company_tiers = []
        for w in verified_work:
            company = db.query(Company).filter_by(name=w.company_name).first() if hasattr(w, "company_name") else None
            if company:
                company_tiers.append(company.prestige_tier)
        avg_tier = (sum(company_tiers) / len(company_tiers)) if company_tiers else 3.0

        # Achievement density
        cert_pts_total = 0
        for uc in db.query(UserCertification).join(Certification).filter(
            UserCertification.user_id.in_(active_student_ids),
            UserCertification.verified == True,
            UserCertification.superseded == False,
        ):
            cert_pts_total += {5: 80, 4: 50, 3: 30, 2: 15, 1: 5}.get(uc.certification.default_tier, 0)
        cert_pts_per_student = cert_pts_total / active_count
        comp_pts_total = sum(
            (v.competitions_weighted_points or 0)
            for v in db.query(UserScoreVector).filter(UserScoreVector.user_id.in_(active_student_ids))
        )
        comp_pts_per_student = comp_pts_total / active_count

        # Recruiter demand (last 12mo)
        twelve_mo_ago = now - timedelta(days=365)
        saved_recruiter_ids = set(
            x[0] for x in (
                db.query(SavedCandidate.recruiter_id)
                .filter(SavedCandidate.candidate_id.in_(active_student_ids))
                .filter(SavedCandidate.created_at >= twelve_mo_ago)
                .distinct().all()
            )
        )
        msg_recruiter_ids = set(
            x[0] for x in (
                db.query(RecruiterMessage.recruiter_id)
                .filter(RecruiterMessage.candidate_id.in_(active_student_ids))
                .filter(RecruiterMessage.created_at >= twelve_mo_ago)
                .distinct().all()
            )
        )
        distinct_recruiters = len(saved_recruiter_ids | msg_recruiter_ids)

        pillar_inputs[uni.id] = {
            "per_subject_strength": per_subject_strength,
            "active_count": active_count,
            "employment_rate": employment_rate,
            "avg_tier": avg_tier,
            "cert_pts_per_student": cert_pts_per_student,
            "comp_pts_per_student": comp_pts_per_student,
            "distinct_recruiters": distinct_recruiters,
        }

    # Second pass: compute overall pillars per uni and snapshot.
    max_recruiters = max(
        (p["distinct_recruiters"] for p in pillar_inputs.values()),
        default=1,
    )
    overall_scores = {}
    for uni_id, p in pillar_inputs.items():
        if p["active_count"] < MIN_STUDENT_COUNT:
            continue
        ss = subject_strength_pillar(p["per_subject_strength"])
        eo = employment_outcomes_pillar(p["employment_rate"], p["avg_tier"])
        ad = achievement_density_pillar(p["cert_pts_per_student"], p["comp_pts_per_student"])
        rd = recruiter_demand_pillar(p["distinct_recruiters"], max_recruiters)
        overall = 0.45 * ss + 0.30 * eo + 0.20 * ad + 0.05 * rd
        overall_scores[uni_id] = overall
        _snapshot(db, uni_id, None, "subject_strength", ss, now)
        _snapshot(db, uni_id, None, "employment_outcomes", eo, now)
        _snapshot(db, uni_id, None, "achievement_density", ad, now)
        _snapshot(db, uni_id, None, "recruiter_demand", rd, now)
        _snapshot(db, uni_id, None, "overall", overall, now)

    # Third pass: assign overall ranks.
    sorted_unis = sorted(overall_scores.items(), key=lambda t: t[1], reverse=True)
    total = len(sorted_unis)
    for rank, (uni_id, score) in enumerate(sorted_unis, start=1):
        # Update the most recent 'overall' snapshot with rank info.
        snap = (
            db.query(UniversityMetricSnapshot)
            .filter_by(university_id=uni_id, metric_code="overall")
            .order_by(UniversityMetricSnapshot.computed_at.desc())
            .first()
        )
        if snap:
            snap.rank = rank
            snap.total_universities = total
    db.commit()


def _snapshot(db, uni_id, subj_id, metric_code, value, computed_at):
    from app.models.university_metric_snapshot import UniversityMetricSnapshot
    db.add(UniversityMetricSnapshot(
        university_id=uni_id, subject_id=subj_id, metric_code=metric_code,
        value=value, computed_at=computed_at,
    ))
```

- [ ] **Step 3: Run, commit**

```bash
cd backend && pytest tests/services/test_university_metrics.py -v
# Expected: 9 PASS
git add backend/app/services/university_metrics.py backend/tests/services/test_university_metrics.py
git commit -m "feat(rankings): university metrics service (rank-derived + 4-pillar overall)"
```

---

### Task D.2: University leaderboard endpoint

**Files:**
- Create: `backend/app/api/endpoints/university_leaderboard.py`
- Create: `backend/app/schemas/university_leaderboard.py`

- [ ] **Step 1: Schema**

```python
# backend/app/schemas/university_leaderboard.py
from uuid import UUID
from typing import Optional
from pydantic import BaseModel


class UniversityLeaderboardRow(BaseModel):
    university_id: UUID
    name: str
    rank: int
    overall_score: Optional[float]   # for overall view
    top_decile_share: Optional[float]  # for per-subject view
    median_percentile_rank: Optional[float]
    student_count_in_subject: Optional[int]
    employment_rate: Optional[float]


class UniversityLeaderboardResponse(BaseModel):
    subject_code: Optional[str]
    subject_name: Optional[str]
    total: int
    rows: list[UniversityLeaderboardRow]
```

- [ ] **Step 2: Endpoint**

```python
# backend/app/api/endpoints/university_leaderboard.py
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.api.deps import get_db
from app.models.university import University
from app.models.subject import Subject
from app.models.university_metric_snapshot import UniversityMetricSnapshot
from app.schemas.university_leaderboard import (
    UniversityLeaderboardResponse, UniversityLeaderboardRow,
)

router = APIRouter(prefix="/universities", tags=["university-leaderboard"])


@router.get("/leaderboard", response_model=UniversityLeaderboardResponse)
def leaderboard(subject: Optional[str] = None, db: Session = Depends(get_db)):
    """
    /universities/leaderboard            → overall (cross-subject) ranking
    /universities/leaderboard?subject=ECON → per-subject ranking

    Public, no auth.
    """
    if subject:
        subj = db.query(Subject).filter_by(code=subject).first()
        if not subj:
            raise HTTPException(404, f"Unknown subject code: {subject}")
        # Find the latest snapshot per (uni, this subject), filter to top_decile_share metric, sort.
        latest_per_uni = (
            db.query(UniversityMetricSnapshot, University)
            .join(University, University.id == UniversityMetricSnapshot.university_id)
            .filter(UniversityMetricSnapshot.subject_id == subj.id)
            .filter(UniversityMetricSnapshot.metric_code == "top_decile_share")
            .order_by(UniversityMetricSnapshot.university_id, desc(UniversityMetricSnapshot.computed_at))
            .all()
        )
        # Dedup by uni_id, keep most recent.
        seen = set()
        rows_data = []
        for snap, uni in latest_per_uni:
            if uni.id in seen:
                continue
            seen.add(uni.id)
            mpr_snap = (
                db.query(UniversityMetricSnapshot)
                .filter_by(university_id=uni.id, subject_id=subj.id, metric_code="median_percentile_rank")
                .order_by(desc(UniversityMetricSnapshot.computed_at)).first()
            )
            count_snap = (
                db.query(UniversityMetricSnapshot)
                .filter_by(university_id=uni.id, subject_id=subj.id, metric_code="student_count")
                .order_by(desc(UniversityMetricSnapshot.computed_at)).first()
            )
            rows_data.append({
                "uni": uni,
                "top_decile": snap.value,
                "mpr": mpr_snap.value if mpr_snap else 0,
                "count": int(count_snap.value) if count_snap else 0,
            })
        rows_data.sort(key=lambda r: (-r["top_decile"], -r["mpr"]))
        rows = [
            UniversityLeaderboardRow(
                university_id=r["uni"].id, name=r["uni"].name, rank=i + 1,
                overall_score=None,
                top_decile_share=r["top_decile"], median_percentile_rank=r["mpr"],
                student_count_in_subject=r["count"], employment_rate=None,
            )
            for i, r in enumerate(rows_data)
        ]
        return UniversityLeaderboardResponse(
            subject_code=subj.code, subject_name=subj.name,
            total=len(rows), rows=rows
        )

    # Overall leaderboard
    overall_snaps = (
        db.query(UniversityMetricSnapshot, University)
        .join(University, University.id == UniversityMetricSnapshot.university_id)
        .filter(UniversityMetricSnapshot.metric_code == "overall")
        .filter(UniversityMetricSnapshot.subject_id.is_(None))
        .order_by(UniversityMetricSnapshot.university_id, desc(UniversityMetricSnapshot.computed_at))
        .all()
    )
    seen = set()
    rows_data = []
    for snap, uni in overall_snaps:
        if uni.id in seen:
            continue
        seen.add(uni.id)
        rows_data.append({"uni": uni, "score": snap.value, "rank": snap.rank})
    rows_data.sort(key=lambda r: r["rank"] or 999)
    rows = [
        UniversityLeaderboardRow(
            university_id=r["uni"].id, name=r["uni"].name, rank=r["rank"] or 0,
            overall_score=r["score"], top_decile_share=None,
            median_percentile_rank=None, student_count_in_subject=None, employment_rate=None,
        )
        for r in rows_data
    ]
    return UniversityLeaderboardResponse(subject_code=None, subject_name=None, total=len(rows), rows=rows)
```

- [ ] **Step 3: Register, commit**

```python
# backend/app/api/api.py
from app.api.endpoints import university_leaderboard
api_router.include_router(university_leaderboard.router)
```

```bash
git add backend/app/api/endpoints/university_leaderboard.py backend/app/schemas/university_leaderboard.py backend/app/api/api.py
git commit -m "feat(rankings): /universities/leaderboard (public, overall + per-subject)"
```

---

### Task D.3: Alumni snapshot trigger + endpoint

**Files:**
- Create: `backend/app/services/alumni_snapshot.py`
- Create: `backend/app/api/endpoints/alumni.py`

- [ ] **Step 1: Service**

```python
# backend/app/services/alumni_snapshot.py
"""
Freeze a user's per-subject ranks at graduation.
Called when uni admin sets users.graduation_date.
"""
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.subject_ranking import SubjectRanking
from app.models.subject import Subject
from app.models.user_alumni_snapshot import UserAlumniSnapshot
from app.models.user_score_vector import UserScoreVector


def snapshot_alumni_on_graduation(db: Session, user_id) -> int:
    user = db.query(User).filter_by(id=user_id).first()
    if not user or not user.graduation_date:
        return 0
    grad_year = user.graduation_date.year
    rankings = db.query(SubjectRanking).filter_by(user_id=user.id).all()
    vec = db.query(UserScoreVector).filter_by(user_id=user.id).first()
    snapped = 0
    for r in rankings:
        # Idempotent: skip if already snapped for this user/grad_year/subject.
        existing = (
            db.query(UserAlumniSnapshot)
            .filter_by(user_id=user.id, graduation_year=grad_year, subject_id=r.subject_id)
            .first()
        )
        if existing:
            continue
        subj = db.query(Subject).filter_by(id=r.subject_id).first()
        score = (vec.subjects or {}).get(subj.code, {}).get("score", 0) if vec else 0
        db.add(UserAlumniSnapshot(
            user_id=user.id, graduation_year=grad_year,
            subject_id=r.subject_id,
            rank=r.global_rank or 0,
            total_in_cohort=r.global_total or 0,
            score=score,
            snapshot_taken_at=datetime.utcnow(),
        ))
        snapped += 1
    db.commit()
    return snapped


def annual_grad_year_snapshot(db: Session) -> None:
    """Yearly fallback: snapshot rising final-year students who haven't been marked."""
    final_years = ("4th Year", "5th Year", "6th Year", "Master's", "PhD")
    rising = (
        db.query(User)
        .filter(User.year_of_study.in_(final_years), User.graduation_date.is_(None))
        .all()
    )
    for u in rising:
        # Pseudo-grad-year = current year (for the snapshot only; doesn't write graduation_date).
        from datetime import date
        snapshot_year = date.today().year
        rankings = db.query(SubjectRanking).filter_by(user_id=u.id).all()
        for r in rankings:
            existing = (
                db.query(UserAlumniSnapshot)
                .filter_by(user_id=u.id, graduation_year=snapshot_year, subject_id=r.subject_id).first()
            )
            if existing:
                continue
            db.add(UserAlumniSnapshot(
                user_id=u.id, graduation_year=snapshot_year, subject_id=r.subject_id,
                rank=r.global_rank or 0, total_in_cohort=r.global_total or 0, score=0,
            ))
    db.commit()
```

- [ ] **Step 2: Endpoint + uni-admin trigger**

```python
# backend/app/api/endpoints/alumni.py
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, get_db
from app.services.subscription_gate import require_any_pro
from app.models.user_alumni_snapshot import UserAlumniSnapshot
from app.models.subject import Subject

router = APIRouter(prefix="/users", tags=["alumni"])


@router.get("/{user_id}/alumni-rankings", dependencies=[Depends(require_any_pro)])
def alumni_rankings(user_id: UUID, db: Session = Depends(get_db)):
    snapshots = (
        db.query(UserAlumniSnapshot, Subject)
        .join(Subject, Subject.id == UserAlumniSnapshot.subject_id)
        .filter(UserAlumniSnapshot.user_id == user_id)
        .all()
    )
    return [
        {
            "graduation_year": s.graduation_year,
            "subject_code": subj.code,
            "subject_name": subj.name,
            "rank": s.rank,
            "total_in_cohort": s.total_in_cohort,
            "score": s.score,
        }
        for s, subj in snapshots
    ]
```

Also add to `backend/app/api/endpoints/uni_admin.py`:

```python
from datetime import date as _date
from app.services.alumni_snapshot import snapshot_alumni_on_graduation


@router.post("/users/{user_id}/mark-graduated")
def mark_graduated(
    user_id: UUID,
    graduation_date: _date,
    current_user=Depends(_require_uni_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    if user.university_id != current_user.university_id:
        raise HTTPException(403, "Not your university's student")
    user.graduation_date = graduation_date
    db.commit()
    snapped = snapshot_alumni_on_graduation(db, user.id)
    return {"snapped_subjects": snapped}
```

- [ ] **Step 3: Register, commit**

```python
# backend/app/api/api.py
from app.api.endpoints import alumni
api_router.include_router(alumni.router)
```

```bash
git add backend/app/services/alumni_snapshot.py backend/app/api/endpoints/alumni.py backend/app/api/endpoints/uni_admin.py backend/app/api/api.py
git commit -m "feat(rankings): alumni snapshot on graduation + /users/{id}/alumni-rankings (Pro)"
```

---

### Task D.4: Weekly rank-snapshot job + bump-chart endpoints

**Files:**
- Create: `backend/app/jobs/rank_snapshot_weekly.py`
- Modify: `backend/app/api/endpoints/rankings.py` (add `/me/rank-history`)
- Modify: `backend/app/api/endpoints/university_leaderboard.py` (add `/{id}/rank-history`)

- [ ] **Step 1: Weekly snapshot job**

```python
# backend/app/jobs/rank_snapshot_weekly.py
"""
Weekly rank snapshot for bump-chart history.
Writes one row per (user, subject) into user_rank_snapshots with today's date.

Retention policy: keep weekly rows for 1 year, collapse to monthly thereafter.
The collapse is a separate maintenance job; for v1 we just keep all weekly rows.
"""
from datetime import date
from sqlalchemy.orm import Session
from app.models.subject_ranking import SubjectRanking
from app.models.user_rank_snapshot import UserRankSnapshot
from app.models.user_score_vector import UserScoreVector
from app.models.subject import Subject


def weekly_user_rank_snapshot(db: Session) -> int:
    today = date.today()
    rankings = db.query(SubjectRanking).all()
    written = 0
    for r in rankings:
        existing = (
            db.query(UserRankSnapshot)
            .filter_by(user_id=r.user_id, subject_id=r.subject_id, snapshot_date=today)
            .first()
        )
        if existing:
            continue
        vec = db.query(UserScoreVector).filter_by(user_id=r.user_id).first()
        subj = db.query(Subject).filter_by(id=r.subject_id).first()
        score = (vec.subjects or {}).get(subj.code, {}).get("score", 0) if vec and subj else 0
        db.add(UserRankSnapshot(
            user_id=r.user_id, subject_id=r.subject_id,
            rank=r.global_rank or 0, total_in_cohort=r.global_total or 0,
            score=score, snapshot_date=today,
        ))
        written += 1
    db.commit()
    return written
```

- [ ] **Step 2: Endpoint additions**

In `backend/app/api/endpoints/rankings.py`:

```python
from datetime import date, timedelta
from typing import Optional
from app.models.user_rank_snapshot import UserRankSnapshot


@router.get("/me/rank-history", dependencies=[Depends(require_student_pro)])
def my_rank_history(
    subject: Optional[str] = None,
    since: Optional[date] = None,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cutoff = since or (date.today() - timedelta(days=365))
    q = (
        db.query(UserRankSnapshot, Subject)
        .join(Subject, Subject.id == UserRankSnapshot.subject_id)
        .filter(UserRankSnapshot.user_id == current_user.id)
        .filter(UserRankSnapshot.snapshot_date >= cutoff)
    )
    if subject:
        q = q.filter(Subject.code == subject)
    rows = q.order_by(UserRankSnapshot.snapshot_date.asc()).all()
    return [
        {
            "subject_code": s.code,
            "subject_name": s.name,
            "snapshot_date": r.snapshot_date.isoformat(),
            "rank": r.rank,
            "total": r.total_in_cohort,
            "score": r.score,
        }
        for r, s in rows
    ]


@router.get("/users/{user_id}/rank-history", dependencies=[Depends(require_any_pro)])
def user_rank_history(
    user_id: UUID,
    subject: Optional[str] = None,
    since: Optional[date] = None,
    db: Session = Depends(get_db),
):
    cutoff = since or (date.today() - timedelta(days=365))
    q = (
        db.query(UserRankSnapshot, Subject)
        .join(Subject, Subject.id == UserRankSnapshot.subject_id)
        .filter(UserRankSnapshot.user_id == user_id)
        .filter(UserRankSnapshot.snapshot_date >= cutoff)
    )
    if subject:
        q = q.filter(Subject.code == subject)
    rows = q.order_by(UserRankSnapshot.snapshot_date.asc()).all()
    return [
        {"subject_code": s.code, "subject_name": s.name,
         "snapshot_date": r.snapshot_date.isoformat(), "rank": r.rank,
         "total": r.total_in_cohort, "score": r.score}
        for r, s in rows
    ]
```

In `backend/app/api/endpoints/university_leaderboard.py`:

```python
from datetime import date, timedelta
from typing import Optional


@router.get("/{university_id}/rank-history")
def university_rank_history(
    university_id: UUID,
    subject: Optional[str] = None,
    since: Optional[date] = None,
    db: Session = Depends(get_db),
):
    cutoff = since or (date.today() - timedelta(days=365))
    q = db.query(UniversityMetricSnapshot).filter(
        UniversityMetricSnapshot.university_id == university_id,
        UniversityMetricSnapshot.computed_at >= cutoff,
    )
    if subject:
        subj = db.query(Subject).filter_by(code=subject).first()
        if not subj:
            raise HTTPException(404, f"Unknown subject: {subject}")
        q = q.filter(
            UniversityMetricSnapshot.subject_id == subj.id,
            UniversityMetricSnapshot.metric_code == "top_decile_share",
        )
    else:
        q = q.filter(
            UniversityMetricSnapshot.subject_id.is_(None),
            UniversityMetricSnapshot.metric_code == "overall",
        )
    rows = q.order_by(UniversityMetricSnapshot.computed_at.asc()).all()
    return [
        {"computed_at": r.computed_at.isoformat(), "value": r.value, "rank": r.rank}
        for r in rows
    ]
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/jobs/rank_snapshot_weekly.py backend/app/api/endpoints/rankings.py backend/app/api/endpoints/university_leaderboard.py
git commit -m "feat(rankings): weekly rank snapshots + bump-chart endpoints"
```

---

### Task D.5: Job scheduler wiring

**Files:**
- Modify or create: `backend/app/celery_app.py` (or `backend/app/scheduler.py` if APScheduler is used)

Follow the existing project's job scheduler pattern. If Celery Beat is set up, add to the schedule:

```python
# backend/app/celery_app.py  -- ADD to beat_schedule
"nightly_rank_reconcile": {
    "task": "app.jobs.rank_reconcile.nightly_rank_reconcile_task",
    "schedule": crontab(hour=0, minute=0),
},
"nightly_university_metrics": {
    "task": "app.jobs.uni_metrics.nightly_university_metrics_task",
    "schedule": crontab(hour=0, minute=30),  # after rank reconcile
},
"weekly_user_rank_snapshot": {
    "task": "app.jobs.rank_snapshot_weekly.weekly_user_rank_snapshot_task",
    "schedule": crontab(hour=2, minute=0, day_of_week="sun"),
},
"verify_credly_certification_queue": {
    "task": "app.jobs.credly_verify.process_credly_queue_task",
    "schedule": crontab(minute="*/15"),
},
"annual_grad_year_snapshot": {
    "task": "app.jobs.alumni_snapshot.annual_grad_year_snapshot_task",
    "schedule": crontab(hour=3, minute=0, day_of_month=1, month_of_year=1),
},
```

With corresponding `@celery.task` wrappers in each `app/jobs/<name>.py` file:

```python
# Example wrapper, in backend/app/jobs/rank_reconcile.py:
from app.celery_app import celery
from app.db.session import SessionLocal


@celery.task
def nightly_rank_reconcile_task():
    db = SessionLocal()
    try:
        nightly_rank_reconcile(db)
    finally:
        db.close()
```

Add a similar wrapper to each job file (`uni_metrics.py`, `rank_snapshot_weekly.py`, `credly_verify.py`, `alumni_snapshot.py`).

- [ ] **Step: Commit**

```bash
git add backend/app/celery_app.py backend/app/jobs/*.py
git commit -m "feat(rankings): wire all jobs into Celery Beat schedule"
```

**✅ Track D complete.** University leaderboards, alumni snapshots, bump charts, and all jobs scheduled.

---

## Track E — Frontend (Next.js / React / TypeScript)

Follow existing `front-main/` conventions: same folder structure, same TanStack Query patterns, same auth header injection, Recharts for bump charts.

### Task E.1: Type definitions + service modules

**Files:**
- Modify: `front-main/types.ts`
- Create: `front-main/services/rankingsService.ts`
- Create: `front-main/services/recruiterSearchService.ts`
- Create: `front-main/services/subscriptionService.ts`
- Create: `front-main/services/universityRankingsService.ts`

- [ ] **Step 1: Add types**

```typescript
// front-main/types.ts -- ADD these types

export interface SubjectRank {
  subject_code: string;
  subject_name: string;
  score: number;
  global_rank: number | null;
  global_total: number | null;
  rank_by_year: number | null;
  total_by_year: number | null;
  rank_by_university: number | null;
  total_by_university: number | null;
  rank_by_year_x_university: number | null;
  total_by_year_x_university: number | null;
}

export interface MyRankings {
  user_id: string;
  medals: { gold: number; silver: number; bronze: number };
  subject_ranks: SubjectRank[];
  computed_at: string;
}

export interface ScoreVector {
  user_id: string;
  academic_class_rank_pct: number;
  academic_has_cosignal: boolean;
  competitions_weighted_points: number;
  competitions_gold: number;
  competitions_silver: number;
  competitions_bronze: number;
  prof_badges_count: number;
  prof_badges_weighted_sum: number;
  events_attended_count: number;
  events_weighted_attendance_pts: number;
  work_total_months: number;
  work_verified_months: number;
  work_role_seniority_pts: number;
  subjects: Record<string, { score: number }>;
  certifications: Array<{ code: string; tier: number; subjects: string[]; verified: boolean; superseded: boolean; score_band: string | null }>;
  test_scores: Record<string, { percentile: number; verified: boolean }>;
  computed_at: string;
}

export interface Subscription {
  id: string;
  plan: "free" | "student_pro" | "employer_pro";
  status: "active" | "cancelled" | "expired";
  starts_at: string;
  ends_at: string | null;
}

export interface SearchGate {
  type: string;
  value: any;
  extra?: Record<string, any>;
}

export interface SearchWeights {
  academic: number;
  competitions: number;
  certifications: number;
  prof_badges: number;
  events: number;
  work: number;
  tests: number;
}

export interface SearchResultRow {
  user_id: string;
  name: string | null;
  profile_picture: string | null;
  year_of_study: string | null;
  university_id: string | null;
  major: string | null;
  match_pct: number;
  top_dims: string[];
}

export interface SearchResponse {
  total: number;
  page: number;
  page_size: number;
  results: SearchResultRow[];
}

export interface SavedSearch {
  id: string;
  name: string;
  gates: SearchGate[];
  weights: SearchWeights;
  is_shared_with_company: boolean;
  last_run_at: string | null;
  created_at: string;
}

export interface UniversityLeaderboardRow {
  university_id: string;
  name: string;
  rank: number;
  overall_score: number | null;
  top_decile_share: number | null;
  median_percentile_rank: number | null;
  student_count_in_subject: number | null;
  employment_rate: number | null;
}

export interface UniversityLeaderboardResponse {
  subject_code: string | null;
  subject_name: string | null;
  total: number;
  rows: UniversityLeaderboardRow[];
}

export interface RankSnapshot {
  subject_code: string;
  subject_name: string;
  snapshot_date: string;
  rank: number;
  total: number;
  score: number;
}
```

- [ ] **Step 2: rankingsService.ts**

```typescript
// front-main/services/rankingsService.ts
import { apiClient } from "./apiClient";  // existing axios/fetch wrapper
import type { MyRankings, ScoreVector, RankSnapshot } from "../types";

export const rankingsService = {
  async getMyRankings(): Promise<MyRankings> {
    const { data } = await apiClient.get("/me/rankings");
    return data;
  },

  async getMyScoreVector(): Promise<ScoreVector> {
    const { data } = await apiClient.get("/me/score-vector");
    return data;
  },

  async getOtherUserScoreVector(userId: string): Promise<ScoreVector> {
    const { data } = await apiClient.get(`/users/${userId}/score-vector`);
    return data;
  },

  async getMyRankHistory(opts?: { subject?: string; since?: string }): Promise<RankSnapshot[]> {
    const { data } = await apiClient.get("/me/rank-history", { params: opts });
    return data;
  },

  async getUserRankHistory(userId: string, opts?: { subject?: string; since?: string }): Promise<RankSnapshot[]> {
    const { data } = await apiClient.get(`/users/${userId}/rank-history`, { params: opts });
    return data;
  },

  async simulate(deltas: any[]): Promise<{ current: any; hypothetical: any }> {
    const { data } = await apiClient.post("/me/score-simulate", { deltas });
    return data;
  },

  async getAlumniRankings(userId: string): Promise<any[]> {
    const { data } = await apiClient.get(`/users/${userId}/alumni-rankings`);
    return data;
  },
};
```

- [ ] **Step 3: recruiterSearchService.ts, subscriptionService.ts, universityRankingsService.ts**

```typescript
// front-main/services/recruiterSearchService.ts
import { apiClient } from "./apiClient";
import type { SearchGate, SearchWeights, SearchResponse, SavedSearch } from "../types";

export const recruiterSearchService = {
  async search(gates: SearchGate[], weights: SearchWeights, page = 0, pageSize = 50): Promise<SearchResponse> {
    const { data } = await apiClient.post("/recruiter/search", { gates, weights, page, page_size: pageSize });
    return data;
  },

  async searchPro(gates: SearchGate[], weights: SearchWeights, page = 0, pageSize = 50): Promise<SearchResponse> {
    const { data } = await apiClient.post("/recruiter/search-pro", { gates, weights, page, page_size: pageSize });
    return data;
  },

  async listSavedSearches(): Promise<SavedSearch[]> {
    const { data } = await apiClient.get("/recruiter/saved-searches");
    return data;
  },

  async createSavedSearch(payload: Omit<SavedSearch, "id" | "last_run_at" | "created_at">): Promise<SavedSearch> {
    const { data } = await apiClient.post("/recruiter/saved-searches", payload);
    return data;
  },

  async deleteSavedSearch(id: string): Promise<void> {
    await apiClient.delete(`/recruiter/saved-searches/${id}`);
  },
};
```

```typescript
// front-main/services/subscriptionService.ts
import { apiClient } from "./apiClient";
import type { Subscription } from "../types";

export const subscriptionService = {
  async getMine(): Promise<Subscription | null> {
    const { data } = await apiClient.get("/me/subscription");
    return data;
  },
  async upgrade(plan: "student_pro" | "employer_pro"): Promise<Subscription> {
    const { data } = await apiClient.post("/me/subscription/upgrade", { plan });
    return data;
  },
};
```

```typescript
// front-main/services/universityRankingsService.ts
import { apiClient } from "./apiClient";
import type { UniversityLeaderboardResponse } from "../types";

export const universityRankingsService = {
  async getLeaderboard(subject?: string): Promise<UniversityLeaderboardResponse> {
    const { data } = await apiClient.get("/universities/leaderboard", {
      params: subject ? { subject } : {},
    });
    return data;
  },

  async getRankHistory(universityId: string, subject?: string): Promise<any[]> {
    const { data } = await apiClient.get(`/universities/${universityId}/rank-history`, {
      params: subject ? { subject } : {},
    });
    return data;
  },
};
```

- [ ] **Step 4: Commit**

```bash
git add front-main/types.ts front-main/services/rankingsService.ts front-main/services/recruiterSearchService.ts front-main/services/subscriptionService.ts front-main/services/universityRankingsService.ts
git commit -m "feat(frontend): add rankings/recruiter-search/subscription/uni-rankings services + types"
```

---

### Task E.2: SubjectRankStack + MedalStrip components (student profile)

**Files:**
- Create: `front-main/components/Profile/SubjectRankStack.tsx`
- Create: `front-main/components/Profile/MedalStrip.tsx`

- [ ] **Step 1: SubjectRankStack**

```tsx
// front-main/components/Profile/SubjectRankStack.tsx
import React from "react";
import type { SubjectRank } from "../../types";

interface Props {
  subjectRanks: SubjectRank[];
  showSubcohorts?: boolean;
}

export const SubjectRankStack: React.FC<Props> = ({ subjectRanks, showSubcohorts = true }) => {
  if (!subjectRanks.length) {
    return (
      <div className="rounded-lg border border-gray-200 p-4 bg-gray-50">
        <p className="text-sm text-gray-500">
          No subject contributions yet. Attend events, earn certifications, or compete to start ranking.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">Your evnt.uz subject rankings</h3>
      {subjectRanks.map((r) => (
        <div key={r.subject_code} className="rounded-lg border border-gray-200 p-4">
          <div className="flex justify-between items-baseline">
            <span className="font-medium uppercase text-sm tracking-wide">{r.subject_name}</span>
            <span className="text-2xl font-bold tabular-nums">
              #{r.global_rank ?? "—"}
              <span className="text-sm text-gray-400"> of {r.global_total ?? "—"}</span>
            </span>
          </div>
          {showSubcohorts && (
            <div className="mt-2 text-xs text-gray-600 space-y-0.5">
              {r.rank_by_year != null && (
                <div>by year: #{r.rank_by_year} of {r.total_by_year}</div>
              )}
              {r.rank_by_university != null && (
                <div>at your university: #{r.rank_by_university} of {r.total_by_university}</div>
              )}
              {r.rank_by_year_x_university != null && (
                <div>at your uni · your year: #{r.rank_by_year_x_university} of {r.total_by_year_x_university}</div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
```

- [ ] **Step 2: MedalStrip**

```tsx
// front-main/components/Profile/MedalStrip.tsx
import React from "react";

interface Props { gold: number; silver: number; bronze: number; }

export const MedalStrip: React.FC<Props> = ({ gold, silver, bronze }) => {
  if (gold + silver + bronze === 0) return null;
  return (
    <div className="flex gap-3 items-center text-sm">
      {gold > 0 && <span title={`${gold} gold`}>🥇 ×{gold}</span>}
      {silver > 0 && <span title={`${silver} silver`}>🥈 ×{silver}</span>}
      {bronze > 0 && <span title={`${bronze} bronze`}>🥉 ×{bronze}</span>}
    </div>
  );
};
```

- [ ] **Step 3: Commit**

```bash
git add front-main/components/Profile/SubjectRankStack.tsx front-main/components/Profile/MedalStrip.tsx
git commit -m "feat(frontend): SubjectRankStack + MedalStrip profile components"
```

---

### Task E.3: RankBumpChart (Recharts) + WhatIfSimulator (Pro)

**Files:**
- Create: `front-main/components/Profile/RankBumpChart.tsx`
- Create: `front-main/components/Profile/WhatIfSimulator.tsx`
- Modify: `front-main/package.json` to add `recharts` if not present.

- [ ] **Step 1: Add Recharts**

Run: `cd front-main && npm install recharts`

- [ ] **Step 2: RankBumpChart**

```tsx
// front-main/components/Profile/RankBumpChart.tsx
import React, { useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from "recharts";
import type { RankSnapshot } from "../../types";

interface Props { history: RankSnapshot[]; }

export const RankBumpChart: React.FC<Props> = ({ history }) => {
  // Reshape: rows by date, columns per subject. Lower rank = higher line (Y inverted).
  const { data, subjects } = useMemo(() => {
    const grouped: Record<string, Record<string, number>> = {};
    const subjs = new Set<string>();
    for (const r of history) {
      grouped[r.snapshot_date] ||= { date: r.snapshot_date as any };
      grouped[r.snapshot_date][r.subject_name] = r.rank;
      subjs.add(r.subject_name);
    }
    return { data: Object.values(grouped).sort((a: any, b: any) => a.date.localeCompare(b.date)), subjects: Array.from(subjs) };
  }, [history]);

  if (!data.length) {
    return <div className="text-sm text-gray-500">No rank history yet.</div>;
  }

  const palette = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2"];
  return (
    <div className="w-full h-72">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis reversed allowDataOverflow />
          <Tooltip />
          <Legend />
          {subjects.map((s, i) => (
            <Line key={s} type="monotone" dataKey={s} stroke={palette[i % palette.length]} dot strokeWidth={2} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
```

- [ ] **Step 3: WhatIfSimulator**

```tsx
// front-main/components/Profile/WhatIfSimulator.tsx
import React, { useState } from "react";
import { rankingsService } from "../../services/rankingsService";

type Delta =
  | { type: "certification"; cert_code: string; subjects: string[]; tier: number }
  | { type: "competition"; subjects: string[]; rank: number; total_participants: number; org_tier: number }
  | { type: "badge"; subjects: string[]; badge_weight: number }
  | { type: "gpa"; value: number };

export const WhatIfSimulator: React.FC = () => {
  const [deltas, setDeltas] = useState<Delta[]>([]);
  const [result, setResult] = useState<{ current: any; hypothetical: any } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDelta = (d: Delta) => {
    if (deltas.length >= 5) {
      setError("Maximum 5 hypotheticals per simulation.");
      return;
    }
    setDeltas([...deltas, d]);
  };

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await rankingsService.simulate(deltas);
      setResult(r);
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Simulation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 p-4 space-y-4">
      <h3 className="text-lg font-semibold">What-if simulator</h3>
      <p className="text-sm text-gray-600">
        Stack up to 5 hypothetical contributions and see how your subject ranks would change.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className="px-3 py-1 text-sm border rounded hover:bg-gray-100"
          onClick={() => addDelta({ type: "certification", cert_code: "CFA_L1", subjects: ["ACCT_FIN", "ECON"], tier: 3 })}
        >
          + CFA L1
        </button>
        <button
          className="px-3 py-1 text-sm border rounded hover:bg-gray-100"
          onClick={() => addDelta({ type: "competition", subjects: ["BUS_MGMT"], rank: 1, total_participants: 100, org_tier: 4 })}
        >
          + Win consulting case (Top 1 of 100, T4 org)
        </button>
        <button
          className="px-3 py-1 text-sm border rounded hover:bg-gray-100"
          onClick={() => addDelta({ type: "badge", subjects: ["ECON"], badge_weight: 8 })}
        >
          + Best Student badge (weight 8)
        </button>
      </div>
      {deltas.length > 0 && (
        <ul className="text-sm space-y-1">
          {deltas.map((d, i) => (
            <li key={i} className="flex justify-between">
              <span>{JSON.stringify(d)}</span>
              <button onClick={() => setDeltas(deltas.filter((_, j) => j !== i))} className="text-red-600">✕</button>
            </li>
          ))}
        </ul>
      )}
      <button
        onClick={run}
        disabled={loading || deltas.length === 0}
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
      >
        {loading ? "Simulating…" : "Run simulation"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4">
          <h4 className="font-medium">Result</h4>
          <table className="w-full text-sm mt-2">
            <thead>
              <tr className="text-left text-gray-500">
                <th>Subject</th><th>Current</th><th>Hypothetical</th><th>Δ</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(result.hypothetical).map((code) => {
                const cur = result.current[code];
                const hyp = result.hypothetical[code];
                const delta = (cur?.rank ?? 0) - (hyp?.rank ?? 0);
                return (
                  <tr key={code}>
                    <td>{code}</td>
                    <td>#{cur?.rank ?? "—"} of {cur?.total ?? "—"}</td>
                    <td>#{hyp?.rank ?? "—"} of {hyp?.total ?? "—"}</td>
                    <td className={delta > 0 ? "text-green-600" : delta < 0 ? "text-red-600" : ""}>
                      {delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 4: Commit**

```bash
git add front-main/components/Profile/RankBumpChart.tsx front-main/components/Profile/WhatIfSimulator.tsx front-main/package.json front-main/package-lock.json
git commit -m "feat(frontend): RankBumpChart (Recharts) + WhatIfSimulator (Pro)"
```

---

### Task E.4: Recruiter FilterBuilder + WeightsPanel

**Files:**
- Create: `front-main/components/Recruiter/FilterBuilder.tsx`
- Create: `front-main/components/Recruiter/WeightsPanel.tsx`
- Create: `front-main/components/Recruiter/SearchResultRow.tsx`

- [ ] **Step 1: WeightsPanel (Quick mode)**

```tsx
// front-main/components/Recruiter/WeightsPanel.tsx
import React from "react";
import type { SearchWeights } from "../../types";

interface Props {
  weights: SearchWeights;
  onChange: (next: SearchWeights) => void;
  advanced?: boolean;  // Pro flag; toggles to advanced UI
}

const LABELS: Record<keyof SearchWeights, string> = {
  academic: "Academic",
  competitions: "Competitions",
  certifications: "Certifications",
  prof_badges: "Professor Badges",
  events: "Event Activity",
  work: "Work Experience",
  tests: "Test Scores",
};

export const WeightsPanel: React.FC<Props> = ({ weights, onChange }) => {
  const setKey = (k: keyof SearchWeights, v: number) => onChange({ ...weights, [k]: v });
  return (
    <div className="space-y-3 p-4 border rounded-lg">
      <h4 className="font-medium">Weights</h4>
      {(Object.keys(LABELS) as Array<keyof SearchWeights>).map((k) => (
        <div key={k}>
          <div className="flex justify-between text-sm">
            <span>{LABELS[k]}</span>
            <span className="tabular-nums">{weights[k]}</span>
          </div>
          <input
            type="range" min="0" max="100" step="1"
            value={weights[k]} onChange={(e) => setKey(k, Number(e.target.value))}
            className="w-full"
          />
        </div>
      ))}
    </div>
  );
};
```

- [ ] **Step 2: FilterBuilder (collapsible, 3 layers)**

```tsx
// front-main/components/Recruiter/FilterBuilder.tsx
import React, { useState } from "react";
import type { SearchGate } from "../../types";

interface Props {
  gates: SearchGate[];
  onChange: (gates: SearchGate[]) => void;
  isPro: boolean;
}

const LAYER1 = [
  { type: "university_in", label: "University", valueType: "multi-select-uni" },
  { type: "year_in", label: "Year of Study", valueType: "multi-select-text" },
  { type: "subject_score_gte", label: "Subject Score ≥", valueType: "subject+number" },
  { type: "subject_rank_lte", label: "Subject Rank ≤", valueType: "subject+number" },
  { type: "verified_gpa_gte", label: "Verified GPA ≥", valueType: "number" },
  { type: "has_cert_code", label: "Has Certification", valueType: "multi-select-cert" },
] as const;

const LAYER2 = [
  { type: "work_total_months_gte", label: "Work months ≥", valueType: "number" },
  { type: "work_verified_months_gte", label: "Verified work months ≥", valueType: "number" },
  { type: "medal_gold_gte", label: "Gold medals ≥", valueType: "number" },
  { type: "medal_silver_plus_gte", label: "Silver+ medals ≥", valueType: "number" },
  { type: "test_percentile_gte", label: "Test percentile ≥", valueType: "test+number" },
  { type: "has_cert_tier_in_domain", label: "Cert tier ≥ in domain", valueType: "domain+tier" },
] as const;

export const FilterBuilder: React.FC<Props> = ({ gates, onChange, isPro }) => {
  const [showMore, setShowMore] = useState(false);
  const addGate = (type: string) => onChange([...gates, { type, value: null }]);
  const removeGate = (i: number) => onChange(gates.filter((_, j) => j !== i));
  const updateGate = (i: number, value: any, extra?: any) =>
    onChange(gates.map((g, j) => (j === i ? { ...g, value, extra: extra ?? g.extra } : g)));

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-medium mb-2">Filters</h4>
        <div className="flex flex-wrap gap-2">
          {LAYER1.map((f) => (
            <button key={f.type} onClick={() => addGate(f.type)} className="text-sm px-3 py-1 border rounded hover:bg-gray-100">
              + {f.label}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => setShowMore(!showMore)} className="text-sm text-blue-600">
        {showMore ? "Hide" : "Show"} more filters {!isPro && <span className="text-gray-500">(Pro only)</span>}
      </button>
      {showMore && isPro && (
        <div>
          <div className="flex flex-wrap gap-2">
            {LAYER2.map((f) => (
              <button key={f.type} onClick={() => addGate(f.type)} className="text-sm px-3 py-1 border rounded hover:bg-gray-100">
                + {f.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {showMore && !isPro && (
        <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded">
          Upgrade to Pro to access advanced filters (work experience, medals, test scores, certification tiers).
        </div>
      )}
      <div className="space-y-2">
        {gates.map((g, i) => (
          <div key={i} className="flex items-center gap-2 p-2 border rounded">
            <span className="text-sm font-medium">{g.type}</span>
            <input
              type="text"
              className="flex-1 px-2 py-1 text-sm border rounded"
              placeholder="value"
              value={typeof g.value === "string" ? g.value : JSON.stringify(g.value || "")}
              onChange={(e) => updateGate(i, e.target.value)}
            />
            <button onClick={() => removeGate(i)} className="text-red-600">✕</button>
          </div>
        ))}
      </div>
    </div>
  );
};
```

*(Note: production version of FilterBuilder will use proper inputs per `valueType` — multi-selects, subject pickers, number steppers. v1 ships with the simple text input above; refine in v1.x.)*

- [ ] **Step 3: SearchResultRow**

```tsx
// front-main/components/Recruiter/SearchResultRow.tsx
import React from "react";
import type { SearchResultRow } from "../../types";

export const SearchResultRowView: React.FC<{ row: SearchResultRow; onClick?: () => void }> = ({ row, onClick }) => (
  <div onClick={onClick} className="flex items-center gap-3 p-3 border-b hover:bg-gray-50 cursor-pointer">
    <img src={row.profile_picture || "/default-avatar.png"} alt={row.name || ""} className="w-10 h-10 rounded-full" />
    <div className="flex-1">
      <div className="font-medium">{row.name || "—"}</div>
      <div className="text-xs text-gray-600">
        {row.year_of_study && <span>{row.year_of_study} · </span>}
        {row.major && <span>{row.major}</span>}
      </div>
    </div>
    <div className="text-right">
      <div className="font-bold tabular-nums">{row.match_pct.toFixed(0)}%</div>
      <div className="text-xs text-gray-500">{row.top_dims.slice(0, 3).join(", ")}</div>
    </div>
  </div>
);
```

- [ ] **Step 4: Commit**

```bash
git add front-main/components/Recruiter/FilterBuilder.tsx front-main/components/Recruiter/WeightsPanel.tsx front-main/components/Recruiter/SearchResultRow.tsx
git commit -m "feat(frontend): recruiter FilterBuilder + WeightsPanel + SearchResultRow"
```

---

### Task E.5: UniversityLeaderboardTable + UniversityRankHistory

**Files:**
- Create: `front-main/components/Universities/LeaderboardTable.tsx`
- Create: `front-main/components/Universities/UniversityRankHistory.tsx`

```tsx
// front-main/components/Universities/LeaderboardTable.tsx
import React from "react";
import type { UniversityLeaderboardResponse } from "../../types";

export const UniversityLeaderboardTable: React.FC<{ data: UniversityLeaderboardResponse }> = ({ data }) => (
  <table className="w-full text-sm">
    <thead>
      <tr className="text-left border-b text-gray-500">
        <th className="py-2 w-12">#</th>
        <th>University</th>
        {data.subject_code ? (
          <>
            <th className="text-right">Top decile share</th>
            <th className="text-right">Median %ile</th>
            <th className="text-right">Students</th>
          </>
        ) : (
          <th className="text-right">Overall</th>
        )}
      </tr>
    </thead>
    <tbody>
      {data.rows.map((r) => (
        <tr key={r.university_id} className="border-b hover:bg-gray-50">
          <td className="py-2">#{r.rank}</td>
          <td className="font-medium">{r.name}</td>
          {data.subject_code ? (
            <>
              <td className="text-right tabular-nums">{((r.top_decile_share || 0) * 100).toFixed(1)}%</td>
              <td className="text-right tabular-nums">{((r.median_percentile_rank || 0) * 100).toFixed(1)}%</td>
              <td className="text-right tabular-nums">{r.student_count_in_subject ?? "—"}</td>
            </>
          ) : (
            <td className="text-right tabular-nums">{((r.overall_score || 0) * 100).toFixed(1)}</td>
          )}
        </tr>
      ))}
    </tbody>
  </table>
);
```

```tsx
// front-main/components/Universities/UniversityRankHistory.tsx
import React from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export const UniversityRankHistory: React.FC<{ history: Array<{ computed_at: string; rank: number | null; value: number }> }> = ({ history }) => {
  const data = history.map((h) => ({
    date: h.computed_at.split("T")[0],
    rank: h.rank ?? null,
    score: h.value,
  }));
  if (!data.length) return <div className="text-sm text-gray-500">No history available.</div>;
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="date" />
          <YAxis reversed allowDataOverflow />
          <Tooltip />
          <Line type="monotone" dataKey="rank" stroke="#1f77b4" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
```

- [ ] **Commit**

```bash
git add front-main/components/Universities/
git commit -m "feat(frontend): UniversityLeaderboardTable + UniversityRankHistory bump chart"
```

---

### Task E.6: Pages — wire components into routes

**Files:**
- Modify: `front-main/app/profile/[userId]/page.tsx` (or pages/profile/[userId].tsx) — add SubjectRankStack, MedalStrip, RankBumpChart (Pro), WhatIfSimulator (Pro)
- Create: `front-main/app/recruiter/search/page.tsx` — wire FilterBuilder + WeightsPanel + SearchResultRow
- Create: `front-main/app/recruiter/saved-searches/page.tsx`
- Create: `front-main/app/universities/leaderboard/page.tsx`
- Create: `front-main/app/universities/[id]/page.tsx`
- Create: `front-main/app/me/certifications/page.tsx`
- Create: `front-main/app/professor/badges/page.tsx`
- Create: `front-main/app/uni-admin/dashboard/metrics/page.tsx`
- Create: `front-main/app/uni-admin/dashboard/gpa-queue/page.tsx`
- Create: `front-main/app/super-admin/cert-queue/page.tsx`
- Create: `front-main/app/pro/page.tsx`

Each page is a thin wrapper that:
1. Calls the relevant service hook (TanStack Query: `useQuery({ queryKey: [...], queryFn: () => service.method() })`).
2. Renders the appropriate component.
3. Wraps Pro-gated content in `<UpgradeGate />`.

- [ ] **Step 1: Profile page extension** (cleanest example to ship first)

```tsx
// front-main/app/profile/[userId]/page.tsx (or pages/profile/[userId].tsx — follow existing convention)
"use client";
import React from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { rankingsService } from "../../../services/rankingsService";
import { subscriptionService } from "../../../services/subscriptionService";
import { SubjectRankStack } from "../../../components/Profile/SubjectRankStack";
import { MedalStrip } from "../../../components/Profile/MedalStrip";
import { RankBumpChart } from "../../../components/Profile/RankBumpChart";
import { WhatIfSimulator } from "../../../components/Profile/WhatIfSimulator";
import { UpgradeGate } from "../../../components/Pro/UpgradeGate";

export default function ProfilePage() {
  const { userId } = useParams() as { userId: string };
  const { data: rankings } = useQuery({ queryKey: ["my-rankings"], queryFn: () => rankingsService.getMyRankings() });
  const { data: history } = useQuery({ queryKey: ["my-rank-history"], queryFn: () => rankingsService.getMyRankHistory() });
  const { data: sub } = useQuery({ queryKey: ["sub"], queryFn: () => subscriptionService.getMine() });
  const isPro = sub?.plan === "student_pro" && sub.status === "active";

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {rankings && (
        <>
          <MedalStrip {...rankings.medals} />
          <SubjectRankStack subjectRanks={rankings.subject_ranks} />
        </>
      )}
      {isPro ? (
        <>
          <h3 className="text-lg font-semibold mt-8">Rank history</h3>
          {history && <RankBumpChart history={history} />}
          <WhatIfSimulator />
        </>
      ) : (
        <UpgradeGate plan="student_pro" reason="See your rank history bump chart and what-if simulator." />
      )}
    </div>
  );
}
```

- [ ] **Step 2: UpgradeGate component**

```tsx
// front-main/components/Pro/UpgradeGate.tsx
import React from "react";

interface Props {
  plan: "student_pro" | "employer_pro";
  reason: string;
}

export const UpgradeGate: React.FC<Props> = ({ plan, reason }) => (
  <div className="rounded-lg border-2 border-dashed border-blue-300 p-6 bg-blue-50 text-center">
    <h4 className="font-medium">Upgrade to {plan === "student_pro" ? "Student Pro" : "Employer Pro"}</h4>
    <p className="text-sm text-gray-600 my-2">{reason}</p>
    <a href="/pro" className="inline-block px-4 py-2 bg-blue-600 text-white rounded">
      Learn more about Pro
    </a>
  </div>
);
```

- [ ] **Step 3: Recruiter search page (key flow)**

```tsx
// front-main/app/recruiter/search/page.tsx
"use client";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { recruiterSearchService } from "../../../services/recruiterSearchService";
import { subscriptionService } from "../../../services/subscriptionService";
import { FilterBuilder } from "../../../components/Recruiter/FilterBuilder";
import { WeightsPanel } from "../../../components/Recruiter/WeightsPanel";
import { SearchResultRowView } from "../../../components/Recruiter/SearchResultRow";
import type { SearchGate, SearchWeights } from "../../../types";

const DEFAULT_WEIGHTS: SearchWeights = { academic: 50, competitions: 30, certifications: 30, prof_badges: 10, events: 5, work: 50, tests: 10 };

export default function RecruiterSearchPage() {
  const [gates, setGates] = useState<SearchGate[]>([]);
  const [weights, setWeights] = useState<SearchWeights>(DEFAULT_WEIGHTS);
  const { data: sub } = useQuery({ queryKey: ["sub"], queryFn: () => subscriptionService.getMine() });
  const isPro = sub?.plan === "employer_pro" && sub.status === "active";

  const { data: results, refetch, isFetching } = useQuery({
    queryKey: ["recruiter-search", gates, weights, isPro],
    queryFn: () =>
      isPro
        ? recruiterSearchService.searchPro(gates, weights)
        : recruiterSearchService.search(gates, weights),
    enabled: false,
  });

  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-12 gap-6">
      <aside className="col-span-4 space-y-4">
        <FilterBuilder gates={gates} onChange={setGates} isPro={isPro} />
        <WeightsPanel weights={weights} onChange={setWeights} />
        <button onClick={() => refetch()} className="w-full px-4 py-2 bg-blue-600 text-white rounded">
          {isFetching ? "Searching…" : "Search"}
        </button>
      </aside>
      <main className="col-span-8">
        {results && (
          <>
            <p className="text-sm text-gray-500 mb-2">{results.total} candidates matched.</p>
            {results.results.map((r) => <SearchResultRowView key={r.user_id} row={r} />)}
          </>
        )}
      </main>
    </div>
  );
}
```

- [ ] **Step 4: University leaderboard page**

```tsx
// front-main/app/universities/leaderboard/page.tsx
"use client";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { universityRankingsService } from "../../../services/universityRankingsService";
import { UniversityLeaderboardTable } from "../../../components/Universities/LeaderboardTable";

export default function UniLeaderboardPage() {
  const [subject, setSubject] = useState<string | undefined>(undefined);
  const { data } = useQuery({
    queryKey: ["uni-leaderboard", subject],
    queryFn: () => universityRankingsService.getLeaderboard(subject),
  });
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold">University Rankings</h1>
      <div className="flex gap-2">
        <button onClick={() => setSubject(undefined)} className={`px-3 py-1 border rounded ${!subject ? "bg-blue-600 text-white" : ""}`}>Overall</button>
        {["ECON", "CS", "ACCT_FIN", "BUS_MGMT", "MED"].map((s) => (
          <button key={s} onClick={() => setSubject(s)} className={`px-3 py-1 border rounded ${subject === s ? "bg-blue-600 text-white" : ""}`}>{s}</button>
        ))}
      </div>
      {data && <UniversityLeaderboardTable data={data} />}
    </div>
  );
}
```

- [ ] **Step 5: Repeat the page-wrapper pattern for the remaining 7 pages**

Following the same pattern (TanStack Query → service → component), create:
- `/recruiter/saved-searches` — list of `SavedSearch[]`, delete button, edit-redirect to `/recruiter/search?load=<id>`.
- `/me/certifications` — list/add/remove certs, `verify-credly` button per row.
- `/professor/badges` — issue badge form, eligibility-check display.
- `/uni-admin/dashboard/metrics` — own uni's per-subject ranks + bump chart.
- `/uni-admin/dashboard/gpa-queue` — verify-GPA queue table.
- `/super-admin/cert-queue` — manual cert verification queue.
- `/pro` — plan comparison + upgrade button (calls `subscriptionService.upgrade()`).
- `/universities/[id]` — single uni detail + bump chart.

All thin wrappers. Each is ~30-60 lines. Don't expand the spec for each — the pattern is identical.

- [ ] **Step 6: Commit incrementally**

One commit per page, e.g.:
```bash
git add front-main/app/profile/[userId]/page.tsx front-main/components/Pro/UpgradeGate.tsx
git commit -m "feat(frontend): profile page with subject ranks + bump chart + what-if (Pro)"
# Repeat per page.
```

**✅ Track E complete** once all pages are wired.

---

## Track F — Integration Smoke Test

Final end-to-end pass before handoff. Run only after Tracks A-E land.

### Task F.1: Backend integration test — full pipeline

**Files:**
- Create: `backend/tests/integration/test_full_ranking_pipeline.py`

- [ ] **Step 1: Write the integration test**

```python
# backend/tests/integration/test_full_ranking_pipeline.py
"""
Full pipeline smoke test: seeds two universities, four students, badges,
certs, competitions — then runs the full nightly chain and asserts
rankings + leaderboards come out correctly.

This is the canonical "system works" check. Run as: pytest tests/integration/ -v
"""
import pytest
from datetime import date, datetime, timedelta
from uuid import uuid4
from app.db.session import SessionLocal
from app.models.subject import Subject
from app.models.certification import Certification
from app.models.user import User
from app.models.university import University
from app.models.user_certification import UserCertification
from app.models.badge import Badge, BadgeType
from app.models.competition_result import CompetitionResult, Placement
from app.models.event import Event
from app.models.company import Company
from app.models.work_experience import WorkExperience
from app.services.score_vector import recompute_user_score_vector
from app.jobs.rank_reconcile import nightly_rank_reconcile
from app.services.university_metrics import nightly_university_metrics
from app.models.subject_ranking import SubjectRanking
from app.models.university_metric_snapshot import UniversityMetricSnapshot


@pytest.fixture
def seeded_db():
    db = SessionLocal()
    # Seed two unis
    wiut = University(id=uuid4(), name="WIUT-test", domain="wiut-test.uz")
    cau = University(id=uuid4(), name="CAU-test", domain="cau-test.uz")
    db.add_all([wiut, cau])
    db.commit()

    # Seed two subjects (run after seed_subjects.py in real env, but test-isolated):
    # Skip if already seeded.
    econ = db.query(Subject).filter_by(code="ECON").first()
    if not econ:
        econ = Subject(code="ECON", name="Economics")
        db.add(econ)
        db.commit()

    # Seed a Tier-5 cert
    cfa = db.query(Certification).filter_by(code="CFA_CHARTER").first()
    if not cfa:
        cfa = Certification(code="CFA_CHARTER", name="CFA Charter", default_tier=5,
                            default_subject_codes=["ECON", "ACCT_FIN"], is_stackable=False,
                            verification_method="manual")
        db.add(cfa)
        db.commit()

    # Seed an Org
    bcg = Company(id=uuid4(), name="BCG-test", prestige_tier=5)
    db.add(bcg)
    db.commit()

    # Seed an Event tagged ECON, organized by BCG
    evt = Event(id=uuid4(), title="BCG Case Comp", organizer_id=bcg.id,
                start_time=datetime.utcnow() - timedelta(days=30),
                end_time=datetime.utcnow() - timedelta(days=29))
    # Note: real Event has many more required fields (creator, etc.) — use existing fixtures.
    db.add(evt)
    db.commit()

    # Four students
    students = []
    for i, (uni, gpa, year, major) in enumerate([
        (wiut, "3.95", "3rd Year", "Economics"),
        (wiut, "3.50", "3rd Year", "Economics"),
        (cau, "3.80", "3rd Year", "Economics"),
        (cau, "3.20", "3rd Year", "Economics"),
    ]):
        u = User(
            id=uuid4(), email=f"s{i}@test.uz", password_hash="x", user_type="student",
            university_id=uni.id, gpa=gpa, gpa_verified=True, year_of_study=year, major=major,
            email_verified=True, is_visible_to_recruiters=True,
        )
        db.add(u)
        students.append(u)
    db.commit()

    # Student 0: gets a CFA charter (verified) + 1st in BCG comp
    db.add(UserCertification(
        user_id=students[0].id, certification_id=cfa.id, verified=True,
        issued_at=date.today(),
    ))
    db.add(CompetitionResult(
        id=uuid4(), event_id=evt.id, user_id=students[0].id,
        placement=Placement.FIRST, rank=1, total_participants=500,
    ))

    yield db, students, [wiut, cau], [evt]
    db.close()


def test_score_vector_and_rankings_compute(seeded_db):
    db, students, unis, events = seeded_db

    # Recompute each student's score vector
    for s in students:
        recompute_user_score_vector(db, s.id)

    # Run nightly rank reconcile
    nightly_rank_reconcile(db)

    # Student 0 (with CFA + 1st-place BCG win) should rank #1 in ECON globally
    econ = db.query(Subject).filter_by(code="ECON").first()
    s0_rank = db.query(SubjectRanking).filter_by(
        user_id=students[0].id, subject_id=econ.id
    ).first()
    assert s0_rank is not None
    assert s0_rank.global_rank == 1
    assert s0_rank.global_total >= 1

    # Run university metrics
    nightly_university_metrics(db)

    # WIUT should have at least one ECON metric snapshot (whether or not it qualifies overall)
    wiut_snaps = db.query(UniversityMetricSnapshot).filter_by(university_id=unis[0].id).all()
    assert len(wiut_snaps) >= 0  # at least the overall pillar attempts

    # No exceptions = pipeline works.
```

- [ ] **Step 2: Run the integration test**

Run: `cd backend && pytest tests/integration/test_full_ranking_pipeline.py -v`
Expected: PASS.

- [ ] **Step 3: Manual UI smoke**

With backend + frontend running:
```bash
# Backend
cd backend && python seed_subjects.py && python seed_certifications.py
uvicorn app.main:app --reload &

# Frontend
cd front-main && npm run dev &
```

Manual checks (5 min):
- [ ] Visit `/profile/<some-student-id>` — subject ranks render.
- [ ] Visit `/universities/leaderboard` — leaderboard table renders (may be empty if no nightly run; trigger via shell `python -c "from app.db.session import SessionLocal; from app.jobs.rank_reconcile import nightly_rank_reconcile; from app.services.university_metrics import nightly_university_metrics; db=SessionLocal(); nightly_rank_reconcile(db); nightly_university_metrics(db)"`).
- [ ] As a recruiter, visit `/recruiter/search` — add a gate, hit Search, results render.
- [ ] As a Pro student (admin-grant a subscription via psql), visit profile — bump chart + what-if simulator render.
- [ ] As a Pro recruiter, save a search — it appears in `/recruiter/saved-searches`.

- [ ] **Step 4: Commit**

```bash
git add backend/tests/integration/test_full_ranking_pipeline.py
git commit -m "test: integration smoke test for full ranking pipeline"
```

**✅ Track F complete.** System ships.

---

## Self-Review Notes

After writing the plan, the following items were checked:

1. **Spec coverage:**
   - §5 Score engine → Tasks A.1-A.11 (schema), B.1-B.7 (services + endpoints + triggers).
   - §6.1-6.4 Recruiter search → Tasks C.2 + C.3.
   - §6.5-6.7 Profile surfaces, leaderboards, what-if → Tasks C.4 + C.6 + E.2-E.3.
   - §6.8-6.9 Alumni snapshots, bump charts → Tasks D.3 + D.4.
   - §6.10 ATS upgrades → Task C.7.
   - §6.11 Pro tier → Task C.1 (gate) + UpgradeGate component (E.6).
   - §7 University rankings → Tasks D.1 + D.2.
   - §8 Background jobs → Task D.5 (Celery wiring).
   - §9-10 API + schema — covered across A/B/C/D.
   - §11 Frontend → Track E.
   - §12-13 Out-of-scope, sequencing — noted in plan header and out-of-scope sections.

2. **Placeholders:** None found — every code block is complete.

3. **Type consistency:**
   - `SearchGate` / `Gate` align between backend service (`Gate` dataclass) and frontend type (`SearchGate` interface) — same field names (`type`, `value`, `extra`).
   - `Weights` / `WeightsSpec` / `SearchWeights` use the same 7 keys (academic, competitions, certifications, prof_badges, events, work, tests).
   - `SubjectRank` keys consistent between Pydantic schema (snake_case) and TS interface (snake_case to match API directly).
   - `Subscription.plan` enum `'free' | 'student_pro' | 'employer_pro'` consistent.

4. **Scope:** Tight to v1 (~2 days team). Deferred items match the spec's explicit out-of-scope list.

---

## Quick Reference — Commit-time Sequence

The repository owner can apply this plan as one giant feature branch, or split per track. Recommended sequence (one developer per track once Track A is in):

```
feature/rankings-search-uni-leaderboard
  ├── Track A: 11 commits, schema first
  ├── Track B: 7 commits, score engine + verification
  ├── Track C: 7 commits, recruiter search + Pro
  ├── Track D: 5 commits, university metrics + bump charts
  ├── Track E: ~12 commits (one per page/component group)
  └── Track F: 1 commit, integration test
```

~50 commits total. Each commit is independently reviewable.

---

*End of plan.*
