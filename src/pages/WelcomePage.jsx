import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, MessageCircleHeart, ShieldCheck, WalletCards } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate } from '../utils/caseHelpers';

export function WelcomePage() {
  const { currentUser, studentCases } = useUniConnect();
  if (!currentUser) return null;

  const latestCase = studentCases[0];

  return (
    <div className="page-shell welcome-page mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-9">
      <section className="welcome-hero relative overflow-hidden p-6 sm:p-9 lg:p-10">
        <div className="welcome-hero-copy relative z-10 max-w-2xl">
          <span className="welcome-kicker"><HeartHandshake size={15} /> A place to start</span>
          <p className="mt-5 text-sm text-white/75">Hi {currentUser.name.split(' ')[0]},</p>
          <h1 className="mt-2 font-display text-4xl font-medium leading-tight sm:text-5xl">You do not have to figure it all out alone.</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">Tell us what is weighing on you. We can help connect practical support with someone who can listen, without sending you from office to office.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link to="/submit" className="welcome-primary-action"><MessageCircleHeart size={17} /> Talk about what is going on <ArrowRight size={16} /></Link>
            {studentCases.length > 0 && <Link to="/dashboard" className="welcome-secondary-action">See your support</Link>}
          </div>
          <p className="mt-3 text-xs text-white/70">You choose what to share. Optional suggestions are never added without your say-so.</p>
        </div>
        <div className="welcome-note" aria-label="Fee support and wellbeing can work together">
          <span className="welcome-note-label">One concern can have more than one part</span>
          <div className="welcome-note-row"><span className="welcome-note-icon"><WalletCards size={18} /></span><span><strong>Fees feel unmanageable</strong><small>Ask about payment plans or financial help</small></span></div>
          <div className="welcome-note-connector"><span /> one connected conversation <span /></div>
          <div className="welcome-note-row"><span className="welcome-note-icon warm"><HeartHandshake size={18} /></span><span><strong>The stress is building</strong><small>Choose a confidential wellbeing conversation</small></span></div>
          <p className="welcome-note-foot"><ShieldCheck size={14} /> Wellbeing support is always your choice.</p>
        </div>
      </section>

      <section className="welcome-summary mt-7" aria-label="How support works and your recent updates">
        <div className="welcome-summary-how">
          <p className="page-eyebrow">How it works</p>
          <h2 className="mt-1 font-display text-xl">One conversation, connected support</h2>
          <ol className="welcome-summary-steps mt-3">
            <li><span>1</span><p>Tell us what is happening in your own words.</p></li>
            <li><span>2</span><p>Review practical suggestions and choose what to include.</p></li>
            <li><span>3</span><p>See support updates and the next step in one place.</p></li>
          </ol>
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-600"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />New suggested teams start with a short summary. You can choose if they see more.</p>
        </div>

        <div className="welcome-summary-recent">
          <div className="flex items-center justify-between gap-3">
            <div><p className="page-eyebrow">Your space</p><h2 className="mt-1 font-display text-xl">Recent support</h2></div>
            {studentCases.length > 1 && <Link to="/dashboard" className="welcome-text-link">All updates <ArrowRight size={14} /></Link>}
          </div>
          {latestCase ? (
            <Link to={`/dashboard?case=${latestCase.id}`} className="welcome-latest mt-3">
              <div><span className="welcome-latest-label">{latestCase.overallStatus === 'Resolved' ? 'Previously supported' : 'Latest conversation'}</span><p className="mt-1 line-clamp-2 text-sm font-medium text-slate-800">{latestCase.description}</p><span className="mt-1 block text-xs text-slate-500">Updated {formatDate(latestCase.updatedAt || latestCase.createdAt)}</span></div>
              <div className="flex items-center gap-2"><StatusBadge status={latestCase.overallStatus} size="sm" /><ArrowRight className="h-4 w-4 shrink-0 text-teal-700" /></div>
            </Link>
          ) : (
            <div className="welcome-empty mt-3"><div><h3>Whenever you are ready</h3><p>A few sentences are enough to begin.</p></div><Link to="/submit" className="welcome-text-link">Start here <ArrowRight size={14} /></Link></div>
          )}
        </div>
      </section>
    </div>
  );
}
