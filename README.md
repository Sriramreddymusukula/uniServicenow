# UniConnect — Unified Student Support Case Management

> **One Student. One Case. Every Support Team Connected.**

**UniConnect** is a React + Vite + Tailwind CSS prototype built for the **ServiceNow Co-Innovation Day — Track 03: Joined-Up Case Management** (*"Connect support teams around a shared view"*).

---

## 1. The Problem UniConnect Solves

In a mid-sized university with **12 separate support departments**, rising mental-health referrals (+40%), and long appointment waits (~3 weeks), a single student often faces multiple connected problems at once (e.g., dropping exam marks + tuition/financial crisis + severe mental stress).

Without a joined-up system, students encounter:
1. **Fragmented Departments & Systems** — visiting different offices for academic, financial, housing, and wellbeing issues.
2. **Repeating the Same Story** — re-explaining the entire situation at every new desk.
3. **No Inter-Department Communication** — leaving students without clear answers to:
   - *Who is handling my problem?*
   - *How much time will it take?*
   - *Will my problem be resolved or not?*

---

## 2. All 15 Implemented Core Features

1. **Smart Case Priority** — Automatically analyzes selected categories, urgency, and concern text to suggest `Low`, `Medium`, or `High` priority; staff can manually override priority with Case History logging.
2. **Smart Staff Assignment** — Each of the 12 departments maintains a specialist roster; UniConnect automatically assigns each task to the specialist with the fewest active open cases (`autoAssignEmployee`).
3. **Dedicated Case Coordinator** — Every unified case assigns one Coordinator who monitors all involved teams, receives escalation alerts, and tracks overall progress.
4. **Shared Collaboration Workspace** — Staff exchange internal messages, `@mention` other departments (triggering staff alerts), and manage shared cross-team action items inside the same Case ID.
5. **Warm Referral Workflow** — Any team can refer a case to another department under the same Case ID with a reason; the receiving team sees an **Incoming Warm Referrals** banner and can **Accept** (auto-assigns specialist) or **Reject** with a reason.
6. **Student Progress Tracker** — Displays Case ID, assigned departments, completion progress bar, and a live checklist (`Concern Submitted` → department task statuses → `Follow-up`).
7. **Next Expected Update** — Shows students when the next update is expected and from which department, with delayed-update alerts editable by staff.
8. **Privacy-Aware Information Sharing & Audit Log** — Sensitive clinical notes inside *Mental Health & Counselling*, *Campus Health Clinic*, and *Safeguarding & Crisis* are restricted to authorized clinical staff, redacted in other timelines, and tracked via `sensitiveAuditLog` when accessed or modified.
9. **Department Performance Analytics** — Admin dashboard displays total received, pending, resolved, average response time, average resolution time, satisfaction rating, a Recharts 12-department bar chart, and a full 12-department metrics table.
10. **Bottleneck Detection** — Automatically detects departments with high pending workloads or overdue tasks and raises **Bottleneck Detection** & **Workload Warning** badges.
11. **Student Feedback System** — On resolved cases, students can rate support (1–5 stars), indicate whether their concern was addressed, leave comments, or click **Request Further Assistance** to reopen the case.
12. **Case Escalation** — Tracks SLA response deadlines, highlights overdue/escalated tasks, lets staff escalate delays, and alerts the assigned specialist, Coordinator, and Admin.
13. **Notification System** — Role-scoped navbar bell & toast alerts for **Students** (submissions, assignments, referrals, status updates, delays, follow-ups), **Staff** (new tasks, incoming referrals, `@mentions`, escalations), and **Admin** (bottleneck/escalation alerts).
14. **Case History** — Complete chronological timeline of submissions, assignments, priority overrides, referrals, collaboration notes, escalations, follow-ups, and feedback.
15. **Follow-up Management** — Coordinators/staff schedule follow-up dates, assign follow-up teams, record follow-up outcomes, and reopen cases when further help is needed.

---

## 3. The 12 Connected University Departments

| Group | Departments |
| :--- | :--- |
| **Academic & Exams** | Academic Advising, Exams & Deferrals, Career & Placement |
| **Financial & Billing** | Financial Aid & Bursaries, Tuition & Billing |
| **Health & Wellbeing** | Mental Health & Counselling *(confidential)*, Campus Health Clinic *(confidential)*, Peer Mentorship & Wellbeing |
| **Campus Life & Access** | Disability & Accessibility, Residence & Housing, International Student Office, Safeguarding & Crisis *(confidential)* |

---

## 4. Tech Stack & Folder Structure

- **Frontend**: React 18, Vite 6, Tailwind CSS v4, React Router v6, Lucide Icons, Recharts
- **State & Persistence**: React Context + `localStorage` (`uniconnect_cases_v3`, `uniconnect_notifications_v3`)
- **Testing**: Vitest + React Testing Library (`jsdom`)

```text
src/
├── __tests__/        # End-to-end integration tests across all 15 features
├── components/       # Navbar, StatusBadge, Timeline, ToastContainer, LoadingSkeleton
├── context/          # UniConnectContext (workflows, referrals, collab, escalation, follow-ups)
├── data/             # 12 departments, employee rosters, seeded cases & notifications
├── pages/            # SignInPage, WelcomePage, SubmitConcernPage, CaseDashboardPage,
│                     # SupportProgressPage, StaffPortalPage, AdminDashboardPage
├── test/             # Vitest + jsdom setup
├── utils/            # Smart priority, autoAssignEmployee, privacy filtering, admin analytics
├── App.jsx           # Routes and role guards
├── index.css         # Tailwind theme & animations
└── main.jsx          # App entrypoint
```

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
npm run preview
```
