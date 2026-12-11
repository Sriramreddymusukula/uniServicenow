import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, ShieldAlert, UserCheck } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { Timeline } from '../components/Timeline';
import { formatDate, getPlainLanguageNextStep } from '../utils/caseHelpers';
import { getStudentNeedLabel } from '../utils/studentSupportCopy';

export function SupportProgressPage() {
  const { caseId } = useParams();
  const { currentUser, studentCases } = useUniConnect();

  if (!currentUser) return null;

  const caseItem = studentCases.find((c) => c.id === caseId);

  if (!caseItem) {
    return (
      <div className="page-shell progress-page mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 font-display text-xl font-bold text-slate-900">
            Support update not found
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            We couldn't find this support conversation under {currentUser.name}'s account.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to your support
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell progress-page mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        to={`/dashboard?case=${caseItem.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0f2942]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to your support
      </Link>

      {/* Progress Overview Card */}
      <section className="progress-overview mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                Your support, in one place
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
              What happens next
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              We are bringing the right support together for{' '}
              <span className="font-semibold text-slate-800">{currentUser.name}</span>{' '}
              • Submitted {formatDate(caseItem.createdAt)}
            </p>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-teal-800">
              <Clock className="h-3.5 w-3.5" />
              <span>When to expect a response</span>
            </div>
            <p className="mt-0.5 text-sm font-bold text-[#0f2942]">
              {caseItem.estimatedResolutionText}
            </p>
          </div>
        </div>

        {/* Dedicated Case Coordinator + Next Expected Update */}
        <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-[#0f2942]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
            Your next step
          </p>
          <p className="mt-1 font-medium leading-relaxed">
            {getPlainLanguageNextStep(caseItem)}
          </p>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {caseItem.coordinator && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              <UserCheck className="h-4 w-4 shrink-0 text-[#0f2942]" />
              <span>
                Your coordinator: <strong>{caseItem.coordinator}</strong>
                {caseItem.coordinatorTeam ? ` (${caseItem.coordinatorTeam})` : ''}
              </span>
            </div>
          )}

          {caseItem.nextExpectedUpdate && caseItem.overallStatus !== 'Resolved' && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                caseItem.nextExpectedUpdate.isDelayed
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                  : 'border-blue-200 bg-blue-50/60 text-[#0f2942]'
              }`}
            >
              {caseItem.nextExpectedUpdate.isDelayed ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <Clock className="h-4 w-4 shrink-0 text-blue-700" />
              )}
              <span>
                Next update about <strong>{getStudentNeedLabel(caseItem.nextExpectedUpdate.department)}</strong>{' '}
                expected by <strong>{formatDate(caseItem.nextExpectedUpdate.expectedBy)}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {caseItem.tasks.filter((task) => task.lastUpdate).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 2).map((task) => (
            <article key={task.id} className="rounded-xl border border-slate-200 bg-[#f8f7f0] p-4">
              <p className="text-xs font-semibold text-teal-800">{getStudentNeedLabel(task.team)}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">{task.lastUpdate}</p>
              <p className="mt-2 text-xs text-slate-500">From {task.owner}</p>
            </article>
          ))}
        </div>
        {(caseItem.sharedActionItems || []).length > 0 && (
          <section className="mt-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">Practical steps in this conversation</h2>
            <ul className="mt-2 space-y-2">
              {caseItem.sharedActionItems.map((item) => <li key={item.id} className="text-sm text-slate-800">{item.completed ? 'Completed' : 'Being worked on'}: {item.title}</li>)}
            </ul>
            <p className="mt-3 text-xs text-slate-500">These are current recorded steps. Your support team may adjust them as they learn more.</p>
          </section>
        )}
      </section>

      <details className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <summary className="cursor-pointer font-display text-lg font-semibold text-slate-900">See the full activity history</summary>
        <p className="mt-2 mb-5 text-sm text-slate-500">A detailed record of updates from the people supporting you.</p>
        <Timeline entries={caseItem.timeline} viewerRole="Student" />
      </details>
    </div>
  );
}







