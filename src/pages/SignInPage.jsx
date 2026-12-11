import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Layers,
  Network,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { COORDINATOR_ROLE } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';

export function SignInPage() {
  const { signInStudent, switchRole, startProcessDemo } = useUniConnect();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [program, setProgram] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!studentId.trim()) {
      setError('Please enter your student ID (e.g., STU-2026-801).');
      return;
    }
    setError('');
    signInStudent({ name, id: studentId, program });
    navigate('/welcome');
  };

  return (
    <div className="page-shell signin-page mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Track 03 Pitch & Coordinator Quick-Launch Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-white px-5 py-4 shadow-2xs">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800">
            <Network className="h-3.5 w-3.5" />
            ServiceNow Co-Innovation Day · Track 03: Joined-Up Case Management
          </span>
          <p className="mt-0.5 text-xs text-slate-600">
            Connect 12 university support teams around one shared view — with clinical privacy boundaries and zero repeated student stories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              switchRole(COORDINATOR_ROLE);
              navigate('/staff');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2942] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#163a5f]"
          >
            <Network className="h-3.5 w-3.5" />
            Open Coordinator Shared View
          </button>
          <button
            type="button"
            onClick={() => {
              startProcessDemo();
              navigate('/guided-demo');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            Launch Track 3 Pitch Demo
          </button>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Overview & 3-Step Workflow */}
        <div className="signin-context order-2 space-y-6 lg:order-1 lg:col-span-7">
          <div className="signin-hero rounded-3xl bg-gradient-to-br from-[#0f2942] via-[#163a5f] to-[#0d9488] p-7 text-white shadow-lg sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              A place to start
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              You do not have to carry it all alone.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Tell us what is weighing on you. We help bring practical campus support
              and someone who can listen into one conversation, so you can focus on
              finding a next step that works for you.
            </p>
          </div>

          {/* 3-Step Clarity Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="signin-step rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0f2942]">
                <Layers className="h-4 w-4" />
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-slate-900">
                1. Start with what is happening
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                A few words are enough to begin. Share only what feels comfortable.
              </p>
            </div>

            <div className="signin-step rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <UserCheck className="h-4 w-4" />
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-slate-900">
                2. We connect the right people
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Support teams coordinate behind the scenes, so you do not have to
                repeat your story at every office.
              </p>
            </div>

            <div className="signin-step rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Clock className="h-4 w-4" />
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-slate-900">
                3. Find a way forward
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                See practical next steps, check-ins, and updates together in one place.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Student Sign-In Form */}
        <div className="signin-entry order-1 lg:order-2 lg:col-span-5">
          <div className="signin-form rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2 text-teal-700">
              <Sparkles className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Your support space
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
              Sign in to UniConnect
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your name and student ID to access your personal support portal.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="student-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Jordan Patel"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="student-id"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Student ID <span className="text-rose-500">*</span>
                </label>
                <input
                  id="student-id"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g., STU-2026-801"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="student-program"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Program / Major{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="student-program"
                  type="text"
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  placeholder="e.g., B.A. Psychology"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#163a5f]"
              >
                <span>Continue to UniConnect</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
