import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Circle, ClipboardCheck, ExternalLink, HeartHandshake, Network, Play, RotateCcw, ShieldCheck, WalletCards } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { COORDINATOR_ROLE } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';
import { getSupportGuidance } from '../utils/supportGuidance';
import { getStudentNeedLabel } from '../utils/studentSupportCopy';
import { formatDate } from '../utils/caseHelpers';

const STORY = 'I am struggling to pay an overdue tuition fee. The uncertainty is causing a lot of stress and affecting my sleep.';
const BILLING_NOTE = 'Billing review opened: checking payment-plan and late-fee hold options with Maya before the payment date.';
const STEPS = [
  ['Student intake', 'Maya chooses what support to include'],
  ['System routing', 'One request becomes coordinated tasks'],
  ['Financial response', 'Billing records a practical next step'],
  ['Warm referral', 'Maya agrees to an optional handoff'],
  ['Team decision', 'The receiving team accepts'],
  ['Student outcome', 'Review updates and next steps'],
  ['Campus view', 'Open the aggregate admin dashboard'],
];

function EventLog({ entries = [], notifications = [] }) {
  const sorted = [...entries].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  return (
    <aside className="guided-process-log" aria-label="Live activity from the demo case">
      <div className="guided-process-log-heading"><span className="guided-process-live-dot" /><div><p className="page-eyebrow">Live case record</p><h2>Cause → handoff → response</h2></div></div>
      {sorted.length ? (
        <ol className="guided-process-events">
          {sorted.map((entry) => (
            <li key={entry.id}>
              <span className="guided-process-event-mark"><Check size={12} /></span>
              <div><p className="guided-process-event-actor">{entry.actorTeam === 'System' ? 'UniConnect System' : entry.actorTeam === 'Student' ? 'Student' : 'Support team'} · {formatDate(entry.timestamp)}</p><h3>{entry.title}</h3><p>{entry.note}</p></div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="guided-process-empty-log">When Maya submits, the real case timeline will appear here.</p>
      )}
      {notifications.length > 0 && (
        <div className="guided-process-notification"><p className="page-eyebrow">Student notification</p><p>{notifications[0].message}</p></div>
      )}
    </aside>
  );
}

export function GuidedProcessDemoPage() {
  const {
    processDemoActive,
    processDemoStage,
    setProcessDemoStage,
    processDemoCaseId,
    setProcessDemoCaseId,
    startProcessDemo,
    stopProcessDemo,
    currentUser,
    activeRole,
    switchRole,
    cases,
    notifications,
    submitConcern,
    updateDepartmentTask,
    initiateReferral,
    respondToReferral,
  } = useUniConnect();
  const navigate = useNavigate();
  const [includedSuggestions, setIncludedSuggestions] = useState([]);
  const [studentAgreedToReferral, setStudentAgreedToReferral] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (processDemoActive && !processDemoCaseId) {
      setIncludedSuggestions([]);
      setStudentAgreedToReferral(false);
      setActionError('');
    }
  }, [processDemoActive, processDemoCaseId]);

  const stage = processDemoStage || 1;
  const caseItem = cases.find((item) => item.id === processDemoCaseId) || null;
  const guidance = useMemo(() => getSupportGuidance(['Tuition & Billing'], STORY), []);
  const selectedCategories = [...new Set(['Tuition & Billing', ...includedSuggestions])];
  const billingTask = caseItem?.tasks.find((task) => task.team === 'Tuition & Billing');
  const hasBillingUpdate = Boolean(billingTask?.lastUpdate === BILLING_NOTE);
  const referralTeam = caseItem?.tasks.some((task) => task.team === 'Mental Health & Counselling')
    ? 'Campus Health Clinic'
    : 'Mental Health & Counselling';
  const referral = caseItem?.referrals?.find((item) => item.toTeam === referralTeam) || null;
  const receivingTask = caseItem?.tasks.find((task) => task.team === referralTeam) || null;
  const hasReferralAccepted = referral?.status === 'Accepted' && Boolean(receivingTask);
  const caseNotifications = notifications.filter((notification) => notification.caseId === processDemoCaseId && notification.audience === 'student');

  const roleForStage = (nextStage) => {
    if (nextStage === 1 || nextStage === 2 || nextStage === 6) return 'Student';
    if (nextStage === 3 || nextStage === 4) return 'Tuition & Billing';
    if (nextStage === 5) return referralTeam;
    return 'Admin';
  };

  const goToStage = (nextStage) => {
    const boundedStage = Math.max(1, Math.min(7, nextStage));
    setProcessDemoStage(boundedStage);
    const nextRole = roleForStage(boundedStage);
    if (activeRole !== nextRole) switchRole(nextRole);
    setActionError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (processDemoCaseId) {
      goToStage(2);
      return;
    }
    const created = submitConcern({
      categories: selectedCategories,
      description: STORY,
      urgency: 'Medium',
      consentMap: Object.fromEntries(selectedCategories.map((team) => [team, 'summary'])),
    });
    if (!created) {
      setActionError('The demo could not create a case. Restart the demo and try again.');
      return;
    }
    setProcessDemoCaseId(created.id);
    goToStage(2);
  };

  const handleBillingUpdate = () => {
    if (!caseItem || !billingTask) return;
    updateDepartmentTask({
      caseId: caseItem.id,
      taskId: billingTask.id,
      newStatus: 'In Progress',
      actionNote: BILLING_NOTE,
      ownerName: billingTask.owner,
      actorRole: 'Tuition & Billing',
    });
    setActionError('');
  };

  const handleReferral = () => {
    if (!caseItem || !billingTask || !studentAgreedToReferral) return;
    initiateReferral({
      caseId: caseItem.id,
      toTeam: referralTeam,
      reason: 'Maya agreed to an optional confidential conversation about stress and sleep. A summary-only handoff was requested.',
      actorRole: 'Tuition & Billing',
      actorName: billingTask.owner,
    });
    setActionError('');
  };

  const handleAcceptReferral = () => {
    if (!caseItem || !referral || referral.status !== 'Pending') return;
    respondToReferral({
      caseId: caseItem.id,
      referralId: referral.id,
      decision: 'Accepted',
      decisionReason: 'The team can offer a confidential conversation about stress and sleep. Maya can choose what more to share.',
      actorRole: referralTeam,
      actorName: referralTeam === 'Mental Health & Counselling' ? 'Dr. Samuel Brooks' : 'Nurse Maya Kapoor',
    });
    setActionError('');
  };

  const handleExit = () => {
    stopProcessDemo();
    navigate('/welcome');
  };

  if (!processDemoActive) {
    return (
      <div className="page-shell guided-process-page mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <section className="guided-process-start">
          <span className="guided-process-kicker"><Play size={14} /> Track 03 · Joined-Up Case Management</span>
          <h1 className="mt-4 font-display text-3xl text-[#203b36] sm:text-4xl">Follow one shared case across 12 support teams.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">Watch Maya’s fee and sleep-stress concern become a single shared Case ID, see Tuition &amp; Billing coordinate without repeating her story, and complete a privacy-safe warm referral into Counselling.</p>
          <button type="button" onClick={() => { setIncludedSuggestions([]); setStudentAgreedToReferral(false); startProcessDemo(); }} className="guided-process-primary mt-6"><RotateCcw size={16} /> Start or restart the scenario</button>
          <p className="mt-3 text-xs text-slate-500">This is a guided simulation using local prototype data. It demonstrates Track 03’s shared view end to end.</p>
        </section>
      </div>
    );
  }

  const nextLocked =
    (stage === 3 && !hasBillingUpdate) ||
    (stage === 4 && referral?.status !== 'Pending') ||
    (stage === 5 && !hasReferralAccepted);

  return (
    <div className="page-shell guided-process-page mx-auto max-w-7xl px-4 py-5 sm:px-6">
      <div className="guided-process-heading">
        <div><span className="guided-process-kicker"><Play size={14} /> Guided simulation · local prototype</span><h1 className="mt-2 font-display text-2xl text-[#203b36] sm:text-3xl">Maya’s fee and wellbeing support</h1><p className="mt-1 text-sm text-slate-600">Follow what happens to one request as each person takes a real action.</p></div>
        <button type="button" onClick={handleExit} className="guided-process-exit">Exit demo</button>
      </div>

      <nav className="guided-process-rail" aria-label="Demo process stages">
        {STEPS.map(([label], index) => {
          const number = index + 1;
          const reached = number < stage || (number === 1 && Boolean(processDemoCaseId));
          return <div key={label} className={`guided-process-rail-step ${number === stage ? 'is-current' : ''} ${reached ? 'is-done' : ''}`}><span>{reached ? <Check size={13} /> : number}</span><small>{label}</small></div>;
        })}
      </nav>

      <div className="guided-process-layout">
        <main className="guided-process-main">
          <div className="guided-process-stage-head"><span>Stage {stage} of 7</span><span className="guided-process-actor">{stage === 2 ? 'UniConnect System' : stage === 7 ? 'Admin view' : stage === 3 || stage === 4 ? 'Tuition & Billing' : stage === 5 ? getStudentNeedLabel(referralTeam) : 'Student'}</span></div>

          {stage === 1 && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Student intake</p>
              <h2 className="mt-1 font-display text-xl">What Maya wants help with</h2>
              <div className="guided-process-story"><HeartHandshake size={18} /><p>“{STORY}”</p></div>
              <p className="mt-4 text-sm font-semibold text-slate-800">Rule-based support options are based on what Maya shared. She chooses what to include.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="guided-process-choice is-selected"><WalletCards size={17} /><div><strong>Worried about tuition fees</strong><small>Selected by Maya</small></div><Check size={15} /></div>
                {guidance.map((item) => {
                  const included = includedSuggestions.includes(item.team);
                  return (
                    <button key={item.team} type="button" aria-pressed={included} onClick={() => setIncludedSuggestions((current) => included ? current.filter((team) => team !== item.team) : [...current, item.team])} className={`guided-process-choice ${included ? 'is-selected' : ''}`}>
                      {item.sensitive ? <HeartHandshake size={17} /> : <ClipboardCheck size={17} />}<div><strong>{item.label}</strong><small>{item.reason}</small>{included && <em>Summary-only sharing selected</em>}</div>{included ? <Check size={15} /> : <Circle size={15} />}
                    </button>
                  );
                })}
              </div>
              <p className="guided-process-privacy"><ShieldCheck size={15} /> The suggested wellbeing conversation is optional. If Maya includes a suggested team, only a short summary is shared unless she changes that choice.</p>
              {actionError && <p role="alert" className="mt-3 text-sm font-medium text-rose-700">{actionError}</p>}
              <div className="guided-process-footer"><span>{currentUser?.name || 'Maya Lin'} · {selectedCategories.map(getStudentNeedLabel).join(' + ')}</span><button type="button" onClick={handleSubmit} className="guided-process-primary"><Check size={16} /> {processDemoCaseId ? 'Continue to routing' : 'Submit Maya’s concern'}</button></div>
            </section>
          )}

          {stage === 2 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">UniConnect system · actual case state</p>
              <div className="guided-process-case-heading"><h2 className="font-display text-2xl">Request {caseItem.id}</h2><span className="guided-process-priority">{caseItem.priority} priority</span></div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">The system created one case, assigned the support people, selected a coordinator, and set the first expected update.</p>
              <div className="guided-process-summary-grid mt-4"><div><small>Coordinator</small><strong>{caseItem.coordinator}</strong><span>{getStudentNeedLabel(caseItem.coordinatorTeam)}</span></div><div><small>Next update expected</small><strong>{formatDate(caseItem.nextExpectedUpdate?.expectedBy)}</strong><span>From {getStudentNeedLabel(caseItem.nextExpectedUpdate?.department)}</span></div></div>
              <h3 className="mt-5 text-sm font-semibold text-slate-800">Tasks created from Maya’s choices</h3>
              <ul className="guided-process-task-list">{caseItem.tasks.map((task) => <li key={task.id}><span className="guided-process-task-icon"><Check size={13} /></span><div><strong>{getStudentNeedLabel(task.team)}</strong><small>{task.owner} · {task.status}</small></div></li>)}</ul>
              <p className="mt-3 rounded-lg bg-[#f3f3eb] p-3 text-xs leading-relaxed text-slate-600">The live case history at right includes both “Concern submitted” and the system’s routing entry for this case.</p>
              <StageNavigation stage={stage} onBack={() => goToStage(1)} onNext={() => goToStage(3)} nextLabel="See the billing response" />
            </section>
          )}

          {stage === 3 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Support team · Tuition & Billing</p><h2 className="mt-1 font-display text-xl">A financial team responds</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">The billing specialist records a concrete review step. This updates Maya’s task, appends a team timeline event, and sends a student notification through the existing workflow.</p>
              <div className="guided-process-action-preview"><strong>Action note</strong><p>{BILLING_NOTE}</p><small>Recorded by {billingTask?.owner || 'Billing specialist'}</small></div>
              <button type="button" disabled={!billingTask || hasBillingUpdate} onClick={handleBillingUpdate} className="guided-process-primary mt-4"><Check size={16} /> {hasBillingUpdate ? 'Billing update recorded' : 'Record billing update'}</button>
              <StageNavigation stage={stage} onBack={() => goToStage(2)} onNext={() => goToStage(4)} nextDisabled={!hasBillingUpdate} nextLabel="Continue to handoff" />
            </section>
          )}

          {stage === 4 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Student choice · warm referral</p><h2 className="mt-1 font-display text-xl">Would Maya like a confidential conversation?</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">The billing update has surfaced sleep and stress concerns. A handoff to a wellbeing team is optional. Maya must agree before the existing referral action is called.</p>
              <label className="guided-process-consent mt-4"><input type="checkbox" checked={studentAgreedToReferral} onChange={(event) => setStudentAgreedToReferral(event.target.checked)} disabled={Boolean(referral)} /><span><strong>Maya agrees to ask {getStudentNeedLabel(referralTeam)} to join</strong><small>Send a short reason only. Her full story stays hidden; new accepted referrals start summary-only.</small></span></label>
              {referral && <p className="mt-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-900">Referral status: <strong>{referral.status === 'Pending' ? 'Waiting for the receiving team' : referral.status === 'Accepted' ? 'Accepted by the receiving team' : 'Declined by the receiving team'}</strong></p>}
              {actionError && <p role="alert" className="mt-3 text-sm font-medium text-rose-700">{actionError}</p>}
              <button type="button" disabled={!studentAgreedToReferral || Boolean(referral)} onClick={handleReferral} className="guided-process-primary mt-4"><ArrowRight size={16} /> {referral ? 'Referral is pending' : 'Send consented referral'}</button>
              <StageNavigation stage={stage} onBack={() => goToStage(3)} onNext={() => goToStage(5)} nextDisabled={!['Pending', 'Accepted'].includes(referral?.status)} nextLabel={referral?.status === 'Accepted' ? 'Review accepted handoff' : 'Show receiving team'} />
            </section>
          )}

          {stage === 5 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Receiving team · {getStudentNeedLabel(referralTeam)}</p><h2 className="mt-1 font-display text-xl">The receiving team reviews the handoff</h2>
              <div className="guided-process-action-preview mt-3"><strong>Pending referral</strong><p>{referral?.reason}</p><small>Shared context: summary only</small></div>
              {referral?.status === 'Pending' && <button type="button" onClick={handleAcceptReferral} className="guided-process-primary mt-4"><Check size={16} /> Accept referral</button>}
              {hasReferralAccepted && <div className="guided-process-success mt-4"><Check size={16} /> Accepted — a new support task has joined this case.</div>}
              <StageNavigation stage={stage} onBack={() => goToStage(4)} onNext={() => goToStage(6)} nextDisabled={!hasReferralAccepted} nextLabel="Review Maya’s outcome" />
            </section>
          )}

          {stage === 6 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Student view · current case outcome</p><h2 className="mt-1 font-display text-xl">Maya can see the whole support story</h2>
              <div className="guided-process-outcome mt-3"><p><strong>Practical concern:</strong> {caseItem.tasks.find((task) => task.team === 'Tuition & Billing')?.lastUpdate}</p><p><strong>Wellbeing handoff:</strong> {referral?.status === 'Accepted' ? `${getStudentNeedLabel(referralTeam)} accepted. Summary-only sharing is active.` : 'No receiving-team response yet.'}</p></div>
              <h3 className="mt-4 text-sm font-semibold text-slate-800">Current support updates</h3>
              <ul className="guided-process-outcome-list">{caseItem.tasks.map((task) => <li key={task.id}><span>{getStudentNeedLabel(task.team)}</span><p>{task.lastUpdate}</p><small>{task.owner} · {task.status}</small></li>)}</ul>
              <p className="mt-3 text-xs text-slate-500">No follow-up is scheduled yet. A support team can arrange one if Maya and the team decide it would help.</p>
              <button type="button" onClick={() => { switchRole('Student'); navigate(`/dashboard?case=${caseItem.id}`); }} className="guided-process-secondary mt-4"><ExternalLink size={15} /> Open this actual student case</button>
              <StageNavigation stage={stage} onBack={() => goToStage(5)} onNext={() => goToStage(7)} nextLabel="See the campus view" />
            </section>
          )}

          {stage === 7 && caseItem && (
            <section className="guided-process-panel">
              <p className="page-eyebrow">Track 03 impact · Shared Case View</p><h2 className="mt-1 font-display text-xl">12 fragmented teams connected around one Case ID</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Instead of a 3-week sequential handoff where Maya repeats her story at multiple desks, all teams coordinate inside <strong>{caseItem.id}</strong> while clinical privacy stays locked inside Counselling.</p>
              <div className="guided-process-summary-grid mt-4">
                <div><small>Before UniConnect</small><strong>3-week fragmented wait</strong><span>Story repeated at every office</span></div>
                <div><small>With Track 03 Shared View</small><strong>1 unified Case ({caseItem.id})</strong><span>{caseItem.tasks.length} teams aligned · {referral?.status || 'Pending'} handoff</span></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => { switchRole(COORDINATOR_ROLE); navigate(`/staff?case=${caseItem.id}`); }} className="guided-process-primary"><Network size={15} /> Open in Coordinator Shared View</button>
                <button type="button" onClick={() => { switchRole('Admin'); navigate('/admin'); }} className="guided-process-secondary"><ExternalLink size={15} /> Open Admin Metrics</button>
              </div>
              <div className="guided-process-footer mt-5"><button type="button" onClick={() => goToStage(6)} className="guided-process-back"><ArrowLeft size={15} /> Back to outcome</button><button type="button" onClick={handleExit} className="guided-process-primary">Finish demo</button></div>
            </section>
          )}
        </main>

        <EventLog entries={caseItem?.timeline || []} notifications={caseNotifications} />
      </div>

      <div className="guided-process-global-nav"><span>Active view: <strong>{stage === 2 ? 'UniConnect System' : activeRole}</strong></span><button type="button" onClick={handleExit}>Exit to student home</button></div>
    </div>
  );
}

function StageNavigation({ stage, onBack, onNext, nextDisabled = false, nextLabel = 'Next' }) {
  return <div className="guided-process-stage-nav"><button type="button" onClick={onBack} className="guided-process-back"><ArrowLeft size={15} /> Back</button><span>{STEPS[stage - 1][0]}</span><button type="button" disabled={nextDisabled} onClick={onNext} className="guided-process-next">{nextLabel} <ArrowRight size={15} /></button></div>;
}
