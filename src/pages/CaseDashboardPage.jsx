import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  FolderOpen,
  HeartHandshake,
  Info,
  RotateCcw,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import {
  formatDate,
  formatDateTime,
  getSmartReferralSuggestions,
  getPlainLanguageNextStep,
} from '../utils/caseHelpers';
import { getStudentNeedDescription, getStudentNeedLabel } from '../utils/studentSupportCopy';

export function CaseDashboardPage() {
  const {
    currentUser,
    studentCases,
    connectPeerMentorNow,
    updateStudentConsent,
    submitStudentFeedback,
    reopenCaseForAssistance,
    initiateReferral,
    dismissSmartSuggestion,
  } = useUniConnect();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCaseId = searchParams.get('case');

  const [selectedCaseId, setSelectedCaseId] = useState(
    requestedCaseId || studentCases[0]?.id || null
  );

  // Student Feedback State (Feature #11)
  const [rating, setRating] = useState(5);
  const [addressed, setAddressed] = useState('Yes');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);

  useEffect(() => {
    if (requestedCaseId && studentCases.some((c) => c.id === requestedCaseId)) {
      setSelectedCaseId(requestedCaseId);
    } else if (
      studentCases.length > 0 &&
      !studentCases.some((c) => c.id === selectedCaseId)
    ) {
      setSelectedCaseId(studentCases[0].id);
    }
  }, [requestedCaseId, studentCases, selectedCaseId]);

  if (!currentUser) return null;

  const activeCase =
    studentCases.find((c) => c.id === selectedCaseId) || studentCases[0] || null;

  const handleSelectCase = (id) => {
    setSelectedCaseId(id);
    setSearchParams({ case: id });
    setShowReopenBox(false);
    setReopenError('');
  };

  const latestTeamUpdate = activeCase?.tasks
    .filter((task) => task.lastUpdate && task.updatedAt)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
  const referralSuggestions = activeCase ? getSmartReferralSuggestions(activeCase) : [];

  const hasPeerMentor = activeCase
    ? activeCase.tasks.some((t) => t.team === 'Peer Mentorship & Wellbeing')
    : false;

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    if (!activeCase) return;
    submitStudentFeedback({
      caseId: activeCase.id,
      rating,
      addressed,
      comment: feedbackComment,
    });
    setFeedbackComment('');
  };

  const handleReopen = (e) => {
    e.preventDefault();
    if (!activeCase) return;
    if (reopenReason.trim().length < 5) {
      setReopenError('Please describe what additional support you need (at least 5 characters).');
      return;
    }
    setReopenError('');
    reopenCaseForAssistance({
      caseId: activeCase.id,
      reason: reopenReason,
      actorRole: 'Student',
      actorName: currentUser.name,
    });
    setReopenReason('');
    setShowReopenBox(false);
  };

  return (
    <div className="page-shell case-page mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Your support
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your support updates for{' '}
            <span className="font-semibold text-slate-800">{currentUser.name}</span>{' '}
            ({currentUser.id})
          </p>
        </div>

        <Link
          to="/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#163a5f]"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>Talk to someone</span>
        </Link>
      </div>

      {/* "No need to repeat your story" info banner */}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-teal-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
        <div>
          <p className="text-sm font-semibold">No need to repeat your story</p>
          <p className="mt-0.5 text-xs leading-relaxed text-teal-800">
            The right campus support teams coordinate around your situation, so you can
            focus on getting help instead of visiting office to office.
          </p>
        </div>
      </div>

      {/* Empty State */}
      {studentCases.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-2xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FolderOpen className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
            No conversations yet, {currentUser.name}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Tell us what is going on when you are ready. We will help connect the right
            people and practical options.
          </p>
          <Link
            to="/submit"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Start a conversation
          </Link>
        </div>
      ) : (
        <div className="case-workspace mt-6 grid gap-6 lg:grid-cols-12">
          {/* Case Selector Sidebar */}
          {studentCases.length > 1 && (
            <aside
              className="case-selector order-2 space-y-3 lg:order-1 lg:col-span-4"
              aria-labelledby="case-selector-label"
            >
              <h2 id="case-selector-label" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your conversations ({studentCases.length})
              </h2>
              <div className="space-y-2.5">
                {studentCases.map((c) => {
                  const isActive = activeCase?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCase(c.id)}
                      aria-pressed={isActive}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        isActive
                          ? 'border-[#0f2942] bg-white shadow-sm ring-2 ring-[#0f2942]/10'
                          : 'border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-teal-800">
                          {c.categories.map(getStudentNeedLabel).join(' Â· ')}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                        {c.description}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Shared once with support</span>
                        <span>{formatDate(c.createdAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Active Case Details */}
          {activeCase && (
            <div
              className={
                studentCases.length > 1
                  ? 'order-1 space-y-6 lg:order-2 lg:col-span-8'
                  : 'order-1 space-y-6 lg:order-2 lg:col-span-12'
              }
            >
              {/* Crisis Support Banner if triggered */}
              {activeCase.hasCrisisFlag && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-950">
                  <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                  <div className="text-xs leading-relaxed">
                    <p className="text-sm font-bold text-rose-900">
                      A safeguarding specialist has been alerted
                    </p>
                    <p className="mt-0.5">
                      A specialist from <strong>Safeguarding & Crisis</strong> has been
                      alerted immediately. If you want to talk to someone right now,
                      call or text <strong>988</strong> or Campus Crisis at{' '}
                      <strong>ext. 5555</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Summary Header Card */}
          <div className="case-detail rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                        Your support, in one place
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Submitted {formatDate(activeCase.createdAt)}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/progress/${activeCase.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
                  >
                    <Activity className="h-4 w-4" />
                    <span>See what happens next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Plain-Language "Your next step" Banner (UX #10) */}
                <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-[#0f2942]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                    Your next step
                  </p>
                  <p className="mt-1 font-medium leading-relaxed">
                    {getPlainLanguageNextStep(activeCase)}
                  </p>
                </div>

                {/* Next Expected Update Banner */}
                {activeCase.nextExpectedUpdate && activeCase.overallStatus !== 'Resolved' && (
                  <div
                    className={`mt-3 flex items-start gap-3 rounded-2xl border p-3.5 text-xs ${
                      activeCase.nextExpectedUpdate.isDelayed
                        ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800'
                    }`}
                  >
                    {activeCase.nextExpectedUpdate.isDelayed ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    )}
                    <div>
                      <p className="font-semibold">
                        Your next update about {getStudentNeedLabel(activeCase.nextExpectedUpdate.department)} is
                        expected by {formatDate(activeCase.nextExpectedUpdate.expectedBy)}
                        {activeCase.nextExpectedUpdate.isDelayed && ' (Delayed — updated)'}
                      </p>
                      <p className="mt-0.5 opacity-85">
                        {activeCase.nextExpectedUpdate.note}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  {latestTeamUpdate && (
                    <section className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                      <p className="text-xs font-semibold text-teal-800">Latest update from {getStudentNeedLabel(latestTeamUpdate.team)}</p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-800">{latestTeamUpdate.lastUpdate}</p>
                      <p className="mt-2 text-xs text-slate-600">From {latestTeamUpdate.owner}</p>
                    </section>
                  )}
                  {(activeCase.sharedActionItems || []).length > 0 && (
                    <section className="rounded-xl border border-slate-200 bg-[#f8f7f0] p-4">
                      <p className="text-xs font-semibold text-slate-700">Practical steps in this conversation</p>
                      <ul className="mt-2 space-y-2">
                        {activeCase.sharedActionItems.map((item) => (
                          <li key={item.id} className="flex items-start gap-2 text-sm leading-relaxed text-slate-800">
                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.completed ? 'bg-teal-600' : 'bg-amber-500'}`} />
                            <span>{item.title}<span className="ml-1 text-xs text-slate-500">{item.completed ? 'Done' : 'In progress'}</span></span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-xs leading-relaxed text-slate-500">These are the current steps recorded by your support teams; proposed options can change as they review your situation.</p>
                    </section>
                  )}
                </div>

                {/* Original Story (Shown Once) */}
                <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    What you shared (you will not need to repeat it)
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {activeCase.description}
                  </p>
                </div>
              </div>

              <details className="support-more-details rounded-xl border border-slate-200 bg-white p-4">
                <summary className="cursor-pointer text-sm font-semibold text-slate-800">Team updates, sharing choices, and check-ins</summary>
                <div className="mt-4 space-y-5">
              {/* "While You Wait" Support Card (Innovation #1) */}
              {activeCase.overallStatus !== 'Resolved' && (
                <section className="rounded-3xl border border-teal-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800">
                        <BookOpen className="h-3.5 w-3.5" />
                        While You Wait — Immediate Support (No 3-Week Silence)
                      </span>
                      <h2 className="mt-2 font-display text-base font-semibold text-slate-900">
                        Bridge Resources & Interim Peer Check-In
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {getPlainLanguageNextStep(activeCase)}
                      </p>
                    </div>

                    {!hasPeerMentor ? (
                      <button
                        type="button"
                        onClick={() => connectPeerMentorNow({ caseId: activeCase.id })}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Connect Peer Mentor Now
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Peer Mentor Connected
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">While you wait, your latest updates and optional ways to ask for more support are in this page.</p>
                </section>
              )}

              {/* Department Cards */}
              <div>
                <h2 className="mb-3 font-display text-base font-semibold text-slate-900">
                  Updates around what matters to you
                </h2>
                <p className="mb-4 text-sm text-slate-600">Each update reflects a practical part of the support you asked for.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeCase.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                              {getStudentNeedLabel(task.team)}
                            </span>
                            <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                              {task.status === 'Resolved' ? 'A next step is in place' : 'Support is working on this'}
                            </h3>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                          <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            Support contact:{' '}
                            <strong className="font-medium text-slate-800">
                              {task.owner}
                            </strong>
                            {task.ownerRole ? ` (${task.ownerRole})` : ''}
                          </span>
                        </div>

                        <div className="mt-3 rounded-xl bg-slate-50 p-3">
                          <p className="text-sm leading-relaxed text-slate-700">
                            {task.lastUpdate || 'Your concern has been shared with the support team. We will show their update here.'}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-[11px] text-slate-400">
                        Updated {formatDateTime(task.updatedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

                </div>
              </details>

              <section className="rounded-2xl border border-teal-200 bg-[#f5f7f0] p-5" aria-labelledby="more-support-title">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-800">Optional suggestions</p>
                <h2 id="more-support-title" className="mt-1 font-display text-xl font-semibold text-slate-900">More support that may help</h2>
                <p className="mt-1 text-sm text-slate-600">These options are based on what you shared. Requesting one is your choice; the support team will review it before joining your conversation.</p>
                {(activeCase.referrals || []).length > 0 && (
                  <div className="mt-4 space-y-2">
                    {activeCase.referrals.map((referral) => (
                      <div key={referral.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                        <p className="font-semibold text-slate-800">{getStudentNeedLabel(referral.toTeam)} · {referral.status === 'Pending' ? 'Request sent; waiting for a reply' : referral.status === 'Accepted' ? 'Support team has joined your conversation' : 'Team could not join this time'}</p>
                        {(referral.status === 'Rejected' || referral.status === 'Declined') && referral.decisionReason && <p className="mt-1 text-xs text-slate-600">{referral.decisionReason}</p>}
                      </div>
                    ))}
                  </div>
                )}
                {referralSuggestions.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {referralSuggestions.map((suggestion) => (
                      <article key={suggestion.team} className="rounded-xl border border-slate-200 bg-white p-4">
                        <h3 className="text-sm font-semibold text-slate-900">{getStudentNeedLabel(suggestion.team)}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">You could ask this team about: {getStudentNeedDescription(suggestion.team)}</p>
                        {suggestion.team === 'Mental Health & Counselling' && <p className="mt-2 text-xs text-teal-800">This is confidential and completely optional. Requesting it sends a short reason only, not your full story.</p>}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => initiateReferral({ caseId: activeCase.id, toTeam: suggestion.team, reason: `Student requested optional support related to ${getStudentNeedLabel(suggestion.team)}.`, actorRole: 'Student', actorName: currentUser.name })} className="rounded-lg bg-[#203c37] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2c5147]">Request this support</button>
                          <button type="button" onClick={() => dismissSmartSuggestion({ caseId: activeCase.id, team: suggestion.team })} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 underline underline-offset-2">Not now</button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (activeCase.referrals || []).length === 0 ? <p className="mt-3 text-sm text-slate-600">No additional suggestions right now. You can still talk to someone about what would help.</p> : null}
              </section>

              <details className="support-more-details rounded-xl border border-slate-200 bg-white p-4">
                <summary className="cursor-pointer text-sm font-semibold text-slate-800">Sharing choices and check-ins</summary>
                <div className="mt-4 space-y-5">
              {/* Student Consent Panel ("Who Can See My Story") */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Eye className="h-4 w-4 text-teal-600" />
                  <h2 className="font-display">Choose who sees your story</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Choose whether each support team sees your full description or only a
                  task-level summary.
                </p>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {activeCase.tasks.map((task) => {
                    const level = activeCase.consentMap?.[task.team] || 'full';
                    return (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-slate-800">{getStudentNeedLabel(task.team)}</span>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateStudentConsent({
                                caseId: activeCase.id,
                                team: task.team,
                                level: 'full',
                              })
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                              level === 'full'
                                ? 'bg-[#0f2942] text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            Full Story
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateStudentConsent({
                                caseId: activeCase.id,
                                team: task.team,
                                level: 'summary',
                              })
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                              level === 'summary'
                                ? 'bg-teal-600 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            Summary Only
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Follow-Ups Scheduled */}
              {(activeCase.followUps || []).length > 0 && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Your check-ins and next meetings ({activeCase.followUps.length})
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {activeCase.followUps.map((fu) => (
                      <div
                        key={fu.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {getStudentNeedLabel(fu.assignedTeam)} • {formatDate(fu.scheduledDate)}
                          </p>
                          <p className="mt-0.5 text-slate-600">{fu.note}</p>
                          {fu.outcome && (
                            <p className="mt-1 font-medium text-emerald-700">
                              Outcome: {fu.outcome}
                            </p>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            fu.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {fu.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

                </div>
              </details>

              {/* Student Feedback System when Resolved */}
              {activeCase.overallStatus === 'Resolved' && (
                <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        How was your support experience?
                      </h2>
                      <p className="text-xs text-slate-500">
                        Your feedback helps our 12 university teams improve response
                        speed and care.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReopenBox((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Request Further Assistance
                    </button>
                  </div>

                  {showReopenBox && (
                    <form
                      onSubmit={handleReopen}
                      className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5"
                    >
                      <label
                        htmlFor="reopen-reason-input"
                        className="block text-xs font-semibold text-amber-900"
                      >
                        What additional help do you need on {activeCase.id}?
                      </label>
                      <textarea
                        id="reopen-reason-input"
                        rows={2}
                        value={reopenReason}
                        onChange={(e) => {
                          setReopenReason(e.target.value);
                          if (reopenError) setReopenError('');
                        }}
                        placeholder="Describe what still needs follow-up..."
                        className="w-full rounded-xl border border-amber-200 bg-white p-2.5 text-xs text-slate-800"
                      />
                      {reopenError && (
                        <p className="text-[11px] font-medium text-rose-600" role="alert">
                          {reopenError}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163a5f]"
                      >
                        Reopen Case & Notify Coordinator
                      </button>
                    </form>
                  )}

                  {activeCase.feedback ? (
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-900">
                      <p className="font-semibold">
                        Feedback Submitted: {activeCase.feedback.rating}/5 Stars •
                        Concern Addressed: {activeCase.feedback.addressed}
                      </p>
                      {activeCase.feedback.comment && (
                        <p className="mt-1 italic">“{activeCase.feedback.comment}”</p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <span className="mb-1 block text-xs font-semibold text-slate-700">
                            Rating
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setRating(num)}
                                aria-label={`Rate ${num} stars`}
                                className="rounded-lg p-1 hover:bg-slate-100"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    num <= rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="feedback-addressed"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Was your concern addressed?
                          </label>
                          <select
                            id="feedback-addressed"
                            value={addressed}
                            onChange={(e) => setAddressed(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
                          >
                            <option value="Yes">Yes, completely</option>
                            <option value="Partially">Partially</option>
                            <option value="No">No, still need help</option>
                          </select>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Share optional comments about your support experience..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-800"
                      />

                      <button
                        type="submit"
                        className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        Submit Feedback
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}



