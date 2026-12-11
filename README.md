# UniConnect — Joined-Up Student Case Management

> **One Track (03). One User (Case Coordinator & Support Teams). One Shared Case View.**

**UniConnect** is a React + Vite + Tailwind CSS prototype built for **ServiceNow Virtual Co-Innovation Day — Track 03: Joined-Up Case Management** (*"Connect support teams around a shared view"*).

---

## 1. The Problem Statement

In a mid-sized university facing a **40% rise in mental-health referrals**, **12 fragmented support departments**, and a **3-week typical wait for a first appointment**, a single student's crisis rarely belongs to just one office (for example, failing an exam + overdue tuition + acute sleep/stress).

Without a shared view across support teams:
- Advisors and counsellors work in silos and cannot see parallel action already underway.
- Handoffs stall across departments, turning into 3-week sequential waits.
- Students are forced to repeat painful details at every desk, or else sensitive clinical notes risk leaking across offices.

---

## 2. The Focused Track 03 Solution

UniConnect gives **Case Coordinators and all 12 department specialists** one shared workspace around a single unified **Case ID** (`UC-1001`, etc.):

1. **Case Coordinator Shared View (`Case Coordinator`)** — Aggregates every cross-department case, pending warm referral, and SLA escalation in one cockpit, with **1-click Lens Switching** across involved teams.
2. **Connected Departments Matrix & Shared Action Items** — Shows every assigned team, owner, status, and cross-team `@mentions` under one Case ID so nothing falls between departments.
3. **Privacy-Safe Shared View (Key Innovation)** —
   - Confidential clinical notes (*Mental Health & Counselling*, *Campus Health Clinic*, *Safeguarding & Crisis*) unlock **only** inside that clinical team's lens and automatically redact (`Privacy Protected`) in Coordinator, non-clinical, and Admin timelines, tracked by `sensitiveAuditLog`.
   - Students control story visibility (`Full Story` vs. `Summary Only`) per team, and staff confirm a structured **AI Handoff Summary** so receiving teams get actionable context without exposing raw private narratives.
4. **Consent-Led Warm Referrals** — Teams refer under the same Case ID; receiving teams **Accept** (auto-assigning the specialist with the lowest active load) or **Decline** with a recorded reason.
5. **SLA Escalation & Early-Warning Flags** — Highlights overdue tasks, compound academic + financial + wellbeing patterns, and repeat 30-day cases before crisis escalates.

---

## 3. 10-Minute Pitch Walkthrough (4 Beats)

1. **Problem (2 min):** 12 fragmented departments, +40% mental-health referrals, 3-week waits—teams cannot see what other offices are doing.
2. **Solution (2 min):** One shared Case ID for Case Coordinators and specialists, with role-based clinical privacy boundaries.
3. **Live Prototype (4 min):**
   - Click **Open Coordinator Shared View** from the landing bar (or launch **Track 3 Demo** at `/guided-demo`).
   - Inspect `UC-1001` in **Case Coordinator Shared View**: show 4 connected teams, `@mentions`, shared action items, and **Privacy Protected** redaction on Counselling notes.
   - Click **Switch Lens** on *Mental Health & Counselling* to show clinical notes unlocking and logging to `Privacy Access Audit Log`, then switch to *Financial Aid & Bursaries* to accept an incoming warm referral in one click.
4. **Impact (2 min):** Zero repeated student stories, parallel same-day coordination instead of 3-week sequential waits, and full clinical confidentiality.

---

## 4. The 12 Connected University Departments

| Group | Departments |
| :--- | :--- |
| **Academic & Exams** | Academic Advising, Exams & Deferrals, Career & Placement |
| **Financial & Billing** | Financial Aid & Bursaries, Tuition & Billing |
| **Health & Wellbeing** | Mental Health & Counselling *(confidential)*, Campus Health Clinic *(confidential)*, Peer Mentorship & Wellbeing |
| **Campus Life & Access** | Disability & Accessibility, Residence & Housing, International Student Office, Safeguarding & Crisis *(confidential)* |

---

## 5. Run, Test & Build Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
# Open http://localhost:5173 in your browser

# 3. Run automated end-to-end integration tests
npm test

# 4. Build for production
npm run build
```
