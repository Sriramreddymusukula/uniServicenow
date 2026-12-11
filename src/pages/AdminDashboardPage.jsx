import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  FolderKanban,
  Lock,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { STATUS_OPTIONS } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import {
  computeAdminMetrics,
  formatDate,
  isConfidentialTeam,
} from '../utils/caseHelpers';

export function AdminDashboardPage() {
  const { cases } = useUniConnect();
  const [statusFilter, setStatusFilter] = useState('All');
  const [inspectCaseId, setInspectCaseId] = useState(null);

  const metrics = useMemo(() => computeAdminMetrics(cases), [cases]);

  const filteredCases = useMemo(() => {
    if (statusFilter === 'All') return cases;
    return cases.filter((c) => c.overallStatus === statusFilter);
  }, [cases, statusFilter]);

  const inspectedCase = cases.find((c) => c.id === inspectCaseId) || null;

  return (
    <div className="page-shell admin-page mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="admin-heading border-b border-slate-200 pb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f2942]/10 px-3 py-1 text-xs font-semibold text-[#0f2942]">
          University Operations & Bottleneck Intelligence • {metrics.totalDepartments} Departments
        </span>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor department performance, detect workload bottlenecks, track SLA
          escalations, and review student satisfaction across all 12 teams.
        </p>
      </div>

      {/* Wait-Time & Impact Counter (Innovation #6) */}
      <section className="impact-banner mt-6 rounded-3xl bg-gradient-to-r from-[#0f2942] via-[#163a5f] to-[#0d9488] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
              Measurable Student Impact (vs. 3-Week Fragmented Baseline)
            </span>
            <p className="mt-1 font-display text-lg font-bold">
              {metrics.storiesToldOnce} {metrics.storiesToldOnce === 1 ? 'story' : 'stories'} told once •{' '}
              {metrics.repeatsAvoided} repeat explanations avoided
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-center backdrop-blur">
              <p className="font-display text-2xl font-bold text-teal-200">
                {metrics.repeatsAvoided}
              </p>
              <p className="text-[11px] text-slate-100">Repeats Avoided</p>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-center backdrop-blur">
              <p className="font-display text-2xl font-bold text-teal-200">
                {metrics.daysWaitSaved}d
              </p>
              <p className="text-[11px] text-slate-100">Est. Wait Saved</p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottleneck Detection & Case Escalation Alerts (Features #10 & #12) */}
      {(metrics.bottlenecks.length > 0 || metrics.escalatedTasks.length > 0) && (
        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          {metrics.bottlenecks.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>
                  Bottleneck Detection ({metrics.bottlenecks.length}{' '}
                  {metrics.bottlenecks.length === 1 ? 'department' : 'departments'})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-amber-800">
                Departments with rising pending queues or SLA delays requiring
                resource attention:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {metrics.bottlenecks.map((b) => (
                  <span
                    key={b.fullTeam}
                    className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
                  >
                    {b.fullTeam}: {b.active} pending
                    {b.overdueCount > 0 ? ` (${b.overdueCount} overdue)` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {metrics.escalatedTasks.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <span>
                  Active Case Escalations ({metrics.escalatedTasks.length})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-rose-800">
                Unattended or SLA-breached tasks alerted to Coordinators & Admins:
              </p>
              <ul className="mt-3 space-y-1.5">
                {metrics.escalatedTasks.map((esc, idx) => (
                  <li
                    key={`${esc.caseId}-${esc.team}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#0f2942]">
                        {esc.caseId}
                      </span>{' '}
                      • <span className="font-semibold">{esc.team}</span> ({esc.owner})
                      <p className="text-[11px] text-rose-700">{esc.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectCaseId(esc.caseId)}
                      className="shrink-0 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-50"
                    >
                      Inspect
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* KPI Cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Cases
            </span>
            <FolderKanban className="h-5 w-5 text-[#0f2942]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900">
            {metrics.totalCases}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {metrics.openCases} pending • {metrics.highPriorityOpen} High Priority
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved Cases
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900">
            {metrics.resolvedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {metrics.totalCases > 0
              ? `${Math.round((metrics.resolvedCount / metrics.totalCases) * 100)}% completion rate`
              : 'No cases yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg. Response
            </span>
            <Clock className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900">
            {metrics.avgResponseHours > 0 ? `${metrics.avgResponseHours}h` : '—'}
          </p>
          <p className="mt-1 text-xs font-medium text-teal-700">
            vs. 3-week baseline
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg. Resolution
            </span>
            <Clock className="h-5 w-5 text-teal-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900">
            {metrics.avgResolutionHours > 0 ? `${metrics.avgResolutionHours}h` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {metrics.resolvedCount} resolved cases
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Satisfaction
            </span>
            <Star className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900">
            {metrics.avgSatisfaction ? `${metrics.avgSatisfaction}/5` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            From {metrics.ratedCount} student{' '}
            {metrics.ratedCount === 1 ? 'review' : 'reviews'}
          </p>
        </div>
      </section>

      {/* Chart + Status Breakdown */}
      <section className="admin-analytics-grid mt-6 grid gap-6 lg:grid-cols-12">
        <div className="admin-chart-card min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-teal-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Cases per Department (All 12 Departments)
              </h2>
            </div>
            <span className="text-xs text-slate-500">Pending vs. Resolved Tasks</span>
          </div>

          <div
            className="admin-chart-scroll"
            role="region"
            aria-label="Cases per department chart, horizontally scrollable"
            tabIndex={0}
          >
          <div className="admin-chart-content h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.departmentCounts}
                margin={{ top: 10, right: 12, left: -12, bottom: 45 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="department"
                  interval={0}
                  angle={-32}
                  textAnchor="end"
                  height={65}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="top" wrapperStyle={{ fontSize: '12px', paddingBottom: '8px' }} />
                <Bar
                  dataKey="active"
                  name="Pending Tasks"
                  fill="#0f2942"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="resolved"
                  name="Resolved Tasks"
                  fill="#0d9488"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </div>
        </div>

        {/* Status Distribution Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Status Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Current unified case states across campus.
          </p>
          <div className="mt-5 space-y-4">
            {STATUS_OPTIONS.map((status) => {
              const count = metrics.statusBreakdown[status] ?? 0;
              const pct =
                metrics.totalCases > 0
                  ? Math.round((count / metrics.totalCases) * 100)
                  : 0;
              return (
                <div key={status}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <StatusBadge status={status} size="sm" />
                    <span className="font-semibold text-slate-700">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0f2942] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Department Performance Table (Feature #9) */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Department Performance Analytics (All 12 Departments)
          </h2>
          <p className="text-xs text-slate-500">
            Total received, pending, resolved, response/resolution times, and
            bottleneck alerts.
          </p>
        </div>

        <div className="admin-table-scroll mt-4 overflow-x-auto" role="region" aria-label="Department performance table" tabIndex={0}>
          <table className="admin-data-table w-full text-left text-xs">
            <caption className="sr-only">Department performance metrics for all university support departments</caption>
            <thead>
              <tr className="border-b border-slate-100 font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="py-2.5 pr-4">Department</th>
                <th scope="col" className="py-2.5 pr-4">Received</th>
                <th scope="col" className="py-2.5 pr-4">Pending</th>
                <th scope="col" className="py-2.5 pr-4">Resolved</th>
                <th scope="col" className="py-2.5 pr-4">Avg Response</th>
                <th scope="col" className="py-2.5 pr-4">Avg Resolution</th>
                <th scope="col" className="py-2.5">Workload Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.departmentCounts.map((dept) => (
                <tr key={dept.fullTeam} className="hover:bg-slate-50/70">
                  <th scope="row" className="py-2.5 pr-4 text-left font-semibold text-slate-900">
                    {dept.fullTeam}
                  </th>
                  <td className="py-2.5 pr-4 text-slate-700">{dept.total}</td>
                  <td className="py-2.5 pr-4 font-medium text-[#0f2942]">
                    {dept.active}
                  </td>
                  <td className="py-2.5 pr-4 text-emerald-700">{dept.resolved}</td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {dept.avgResponseHours !== null ? `${dept.avgResponseHours}h` : '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {dept.avgResolutionHours !== null
                      ? `${dept.avgResolutionHours}h`
                      : '—'}
                  </td>
                  <td className="py-2.5">
                    {dept.isBottleneck ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Workload Warning
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        Healthy
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* All Cases Table */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              All Unified Cases
            </h2>
            <p className="text-xs text-slate-500">
              Click any case to inspect its cross-department timeline & audit status.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...STATUS_OPTIONS].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-[#0f2942] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-table-scroll mt-4 overflow-x-auto" role="region" aria-label="Unified cases table" tabIndex={0}>
          <table className="admin-cases-table w-full text-left text-sm">
            <caption className="sr-only">Unified student support cases</caption>
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="py-3 pr-4">Case ID</th>
                <th scope="col" className="py-3 pr-4">Student</th>
                <th scope="col" className="py-3 pr-4">Coordinator</th>
                <th scope="col" className="py-3 pr-4">Connected Departments</th>
                <th scope="col" className="py-3 pr-4">Priority</th>
                <th scope="col" className="py-3 pr-4">Overall Status</th>
                <th scope="col" className="py-3 pr-4">Submitted</th>
                <th scope="col" className="py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <th scope="row" className="py-3.5 pr-4 text-left font-mono text-xs font-bold text-[#0f2942]">
                    {c.id}
                  </th>
                  <td className="py-3.5 pr-4">
                    <p className="text-xs font-semibold text-slate-900">
                      {c.studentName}
                    </p>
                    <p className="text-[11px] text-slate-500">{c.studentId}</p>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-slate-700">
                    {c.coordinator || '—'}
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {c.tasks.map((t) => (
                        <span
                          key={t.id}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {t.team}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <UrgencyBadge urgency={c.priority || c.urgency} />
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge status={c.overallStatus} size="sm" />
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-slate-500">
                    {formatDate(c.createdAt)}
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setInspectCaseId(c.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-[#0f2942] hover:bg-slate-100"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Case Inspection Drawer/Modal */}
      {inspectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-inspection-title"
        >
          <div className="admin-dialog-panel max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#0f2942] px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {inspectedCase.id}
                  </span>
                  <StatusBadge status={inspectedCase.overallStatus} size="sm" />
                  <UrgencyBadge
                    urgency={inspectedCase.priority || inspectedCase.urgency}
                  />
                </div>
                <h3 id="case-inspection-title" className="mt-2 break-words font-display text-lg font-bold text-slate-900">
                  {inspectedCase.studentName} ({inspectedCase.studentId})
                </h3>
                <p className="text-xs text-slate-500">
                  {inspectedCase.studentProgram} • Coordinator:{' '}
                  {inspectedCase.coordinator}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCaseId(null)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Concern Summary: </span>
              {inspectedCase.description}
            </div>

            {inspectedCase.tasks.some((t) => isConfidentialTeam(t.team)) && (
              <div className="mt-3 flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  <span className="min-w-0 break-words">
                    Sensitive clinical notes are redacted in Admin view to protect
                    student privacy.
                  </span>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                  Audit events: {(inspectedCase.sensitiveAuditLog || []).length}
                </span>
              </div>
            )}

            {inspectedCase.feedback && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                <strong>Student Feedback ({inspectedCase.feedback.rating}/5):</strong>{' '}
                Addressed: {inspectedCase.feedback.addressed}
                {inspectedCase.feedback.comment
                  ? ` — "${inspectedCase.feedback.comment}"`
                  : ''}
              </div>
            )}

            <div className="mt-5">
              <h4 className="mb-3 font-display text-sm font-semibold text-slate-900">
                Unified Case History
              </h4>
              <Timeline entries={inspectedCase.timeline} viewerRole="Admin" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
