import {
  Lock,
  Bot,
  User,
  GraduationCap,
  Wallet,
  HeartHandshake,
  Building2,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import {
  formatDateTime,
  getVisibleTimelineEntries,
  isConfidentialTeam,
} from '../utils/caseHelpers';

function getTeamIcon(actorTeam, isRedacted) {
  if (isRedacted) return Lock;
  if (actorTeam === 'Student') return User;
  if (actorTeam === 'System') return Bot;
  if (isConfidentialTeam(actorTeam)) return HeartHandshake;
  if (
    actorTeam.includes('Financial') ||
    actorTeam.includes('Tuition')
  ) {
    return Wallet;
  }
  if (
    actorTeam.includes('Academic') ||
    actorTeam.includes('Exams') ||
    actorTeam.includes('Career')
  ) {
    return GraduationCap;
  }
  return Building2;
}

function getTeamBadgeColor(actorTeam, isRedacted) {
  if (isRedacted) return 'bg-slate-100 text-slate-500 border-slate-200';
  if (actorTeam === 'Student') return 'bg-slate-100 text-slate-700 border-slate-200';
  if (actorTeam === 'System') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (isConfidentialTeam(actorTeam)) return 'bg-teal-50 text-teal-700 border-teal-200';
  if (actorTeam.includes('Financial') || actorTeam.includes('Tuition')) {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (
    actorTeam.includes('Academic') ||
    actorTeam.includes('Exams') ||
    actorTeam.includes('Career')
  ) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
  return 'bg-sky-50 text-sky-700 border-sky-200';
}

export function Timeline({ entries = [], viewerRole = 'Student' }) {
  const visibleEntries = getVisibleTimelineEntries(entries, viewerRole);

  if (!visibleEntries.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
        No timeline activity recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-6 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {visibleEntries.map((entry) => {
        const Icon = getTeamIcon(entry.actorTeam, entry.isRedacted);
        const badgeStyle = getTeamBadgeColor(entry.actorTeam, entry.isRedacted);

        return (
          <li key={entry.id} className="relative pl-14">
            <span
              className={`absolute left-0 top-0.5 flex h-10 w-10 items-center justify-center rounded-full border shadow-xs ${badgeStyle}`}
            >
              <Icon className="h-4 w-4" />
            </span>

            <div
              className={`rounded-xl border p-4 shadow-2xs transition-colors ${
                entry.isRedacted
                  ? 'border-slate-200 bg-slate-50/80'
                  : 'border-slate-200/90 bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {entry.title}
                  </span>
                  {entry.status && <StatusBadge status={entry.status} size="sm" />}
                  {entry.isRedacted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      <Lock className="h-3 w-3" />
                      Privacy Protected
                    </span>
                  )}
                </div>
                <time className="text-xs font-medium text-slate-500">
                  {formatDateTime(entry.timestamp)}
                </time>
              </div>

              <p
                className={`mt-1.5 text-sm leading-relaxed ${
                  entry.isRedacted ? 'italic text-slate-500' : 'text-slate-600'
                }`}
              >
                {entry.note}
              </p>

              {entry.showConfidentialDetail && entry.confidentialDetail && (
                <div className="mt-2.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs text-teal-900">
                  <span className="font-semibold">Confidential Clinical Note: </span>
                  {entry.confidentialDetail}
                </div>
              )}

              <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                <span>{entry.actorTeam}</span>
                {!entry.isRedacted && entry.actorName && (
                  <>
                    <span>•</span>
                    <span>{entry.actorName}</span>
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
