import { useState } from 'react';
import { LifeBuoy, PhoneCall, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';

export function CrisisSupportBar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      role="region"
      aria-label="Urgent crisis support resources"
      className="crisis-bar border-b border-rose-200/80 bg-rose-50/90 text-rose-950"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
            <LifeBuoy className="h-3.5 w-3.5 shrink-0" />
            <span>Need urgent help?</span>
          </span>
          <span className="text-rose-900">
            24/7 confidential human support is always available:
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-rose-900 border border-rose-200">
            <PhoneCall className="h-3 w-3 text-rose-700" />
            <a className="underline-offset-2 hover:underline focus-visible:underline" href="tel:988">
              Call
            </a>
            <span aria-hidden="true">or</span>
            <a className="underline-offset-2 hover:underline focus-visible:underline" href="sms:988">
              Text
            </a>
            <span>988</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-rose-900 border border-rose-200">
            Campus Crisis Desk: ext. 5555
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="crisis-contact-details"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        >
          <span>{expanded ? 'Hide crisis options' : 'All crisis contacts'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <div
        id="crisis-contact-details"
        hidden={!expanded}
        className="border-t border-rose-200/70 bg-white/80"
      >
          <div className="mx-auto grid max-w-7xl gap-3 px-4 py-3 text-xs sm:grid-cols-3 sm:px-6">
            <div className="rounded-xl border border-rose-200 bg-white p-3">
              <p className="font-bold text-rose-900">988 Suicide & Crisis Lifeline</p>
              <p className="mt-0.5 text-slate-600">
                Free, confidential 24/7 support by{' '}
                <a className="font-semibold underline underline-offset-2" href="tel:988">
                  phone
                </a>{' '}
                or{' '}
                <a className="font-semibold underline underline-offset-2" href="sms:988">
                  SMS
                </a>{' '}
                at <strong>988</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-white p-3">
              <p className="font-bold text-rose-900">Campus Safeguarding & Safe-Walk</p>
              <p className="mt-0.5 text-slate-600">
                Immediate on-campus human response at <strong>ext. 5555</strong> (Building A, Ground Floor).
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-white p-3">
              <p className="font-bold text-rose-900 inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5 text-rose-700" />
                Crisis Text Line
              </p>
              <p className="mt-0.5 text-slate-600">
                Text{' '}
                <a className="font-semibold underline underline-offset-2" href="sms:741741?body=HOME">
                  HOME to 741741
                </a>{' '}
                to connect with a crisis counselor.
              </p>
            </div>
          </div>
      </div>
    </div>
  );
}
