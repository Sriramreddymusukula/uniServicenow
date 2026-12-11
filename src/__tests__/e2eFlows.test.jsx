import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('UniConnect End-to-End Flows (Track 03: Joined-Up Case Management)', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('verifies core end-to-end flows across Student, Staff, Coordinator, Privacy, Referrals, Escalation, Analytics, Feedback, and Persistence', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // 1. Sign in as new custom Student A: Jordan Patel
    expect(screen.getByText(/Sign in to UniConnect/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Full Name/i), 'Jordan Patel');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-801');
    await user.type(screen.getByLabelText(/Program \/ Major/i), 'B.A. Psychology');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    expect(
      await screen.findByRole('heading', {
        name: /You do not have to figure it all out alone\./i,
      })
    ).toBeInTheDocument();

    // 2. Guided 3-Step Submit Concern with Smart Priority + Smart Staff Assignment
    expect(screen.getByText(/Need urgent help\?/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: /Get Support/i })[0]);
    await user.click(screen.getByRole('button', { name: /I am falling behind in class/i }));
    await user.click(screen.getByRole('button', { name: /I need help with study or living costs/i }));
    await user.click(screen.getByRole('button', { name: /Stress or anxiety is getting hard to manage/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    await user.type(
      screen.getByLabelText(/What is happening, and how is it affecting you\?/i),
      'My exam marks dropped after a family financial crisis. I cannot pay fees and the stress is causing severe insomnia.'
    );
    expect(screen.getByText(/You choose what each team can see/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    await user.click(screen.getByRole('button', { name: /High/i }));

    // Smart Case Priority preview
    expect(screen.getByText(/Suggested response pace: High/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Send this for support/i }));

    // 3. Student Dashboard: plain-language next step + next expected update + story captured once
    expect(
      await screen.findByRole('heading', { name: /Your support/i }, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText(/No need to repeat your story/i)).toBeInTheDocument();
    expect(screen.getByText(/Your next step/i)).toBeInTheDocument();
    expect(screen.getByText(/Your next update about/i)).toBeInTheDocument();

    // 4. Student Progress Tracker Timeline
    await user.click(screen.getByRole('link', { name: /See what happens next/i }));
    expect(await screen.findByRole('heading', { name: /What happens next/i })).toBeInTheDocument();
    await user.click(screen.getByText(/See the full activity history/i));
    expect(await screen.findByText(/Concern submitted \(told story once\)/i)).toBeInTheDocument();

    // 5. Staff Workspace: Financial Aid updates task & escalates delay
    await user.selectOptions(screen.getByLabelText('View:'), 'Financial Aid & Bursaries');
    expect(
      await screen.findByRole('heading', { name: /Financial Aid & Bursaries Workspace/i })
    ).toBeInTheDocument();

    // Check Incoming Warm Referral banner from seeded UC-1003
    expect(screen.getByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /UC-1007/i }));
    await user.selectOptions(screen.getByLabelText(/Task Status/i), 'In Progress');
    await user.type(
      screen.getByLabelText(/Shared Action Note/i),
      'Emergency grant eligibility verified; processing disbursement.'
    );
    await user.click(screen.getByRole('button', { name: /Save & Notify Student/i }));
    expect(
      (await screen.findAllByText(/Emergency grant eligibility verified; processing disbursement\./i)).length
    ).toBeGreaterThanOrEqual(1);

    // Escalate Delay
    await user.click(screen.getByRole('button', { name: /Escalate Delay/i }));
    expect(await screen.findByText(/SLA Escalation Active/i)).toBeInTheDocument();

    // 6. Mental Health & Counselling: Confidential Note + Privacy Audit Log
    await user.selectOptions(screen.getByLabelText('View:'), 'Mental Health & Counselling');
    await user.click(screen.getByRole('button', { name: /UC-1007/i }));
    await user.selectOptions(screen.getByLabelText(/Task Status/i), 'In Progress');
    await user.type(
      screen.getByLabelText(/Shared Action Note/i),
      'Initial wellbeing check-in scheduled for tomorrow 10 AM.'
    );
    const clinicalField = screen.getByLabelText(/Confidential Clinical Note/i);
    await user.clear(clinicalField);
    await user.type(clinicalField, 'Private clinical triage: moderate anxiety.');
    await user.click(screen.getByRole('button', { name: /Save & Notify Student/i }));
    expect(await screen.findByText(/Privacy Access Audit Log:/i)).toBeInTheDocument();

    // 7. Academic Advising (Coordinator): Priority Override + Collaborate & Warm Referral + Follow-up
    await user.selectOptions(screen.getByLabelText('View:'), 'Academic Advising');
    await user.click(screen.getByRole('button', { name: /UC-1007/i }));

    // Verify Counselling clinical privacy redaction
    expect(
      screen.queryByText(/Private clinical triage: moderate anxiety\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Confidential update — clinical details restricted to Mental Health & Counselling\./i)
    ).toBeInTheDocument();

    // Switch to Collaborate & Refer tab
    await user.click(screen.getByRole('button', { name: /Collaborate & Refer/i }));
    await user.type(
      screen.getByPlaceholderText(/Write an internal coordination note/i),
      'Please prioritize bursary before exam registration.'
    );
    await user.click(screen.getByRole('button', { name: /Post Note/i }));
    expect(
      (await screen.findAllByText(/Please prioritize bursary before exam registration\./i)).length
    ).toBeGreaterThanOrEqual(1);

    // Shared Action Item
    await user.type(
      screen.getByPlaceholderText(/Add shared action item/i),
      'Confirm fee waiver status'
    );
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(await screen.findByText('Confirm fee waiver status')).toBeInTheDocument();

    // Initiate Warm Referral to Peer Mentorship & Wellbeing
    await user.selectOptions(
      screen.getByLabelText(/Select department to refer/i),
      'Peer Mentorship & Wellbeing'
    );
    await user.type(
      screen.getByPlaceholderText(/Referral reason/i),
      'Student needs interim peer check-in while waiting.'
    );
    await user.click(screen.getByRole('button', { name: /Send Warm Referral/i }));
    expect(
      await screen.findByText(/Academic Advising → Peer Mentorship & Wellbeing/i)
    ).toBeInTheDocument();

    // Next Update & Follow-ups tab
    await user.click(screen.getByRole('button', { name: /Next Update & Follow-ups/i }));
    await user.type(
      screen.getByPlaceholderText(/Follow-up goal/i),
      'Weekly progress check-in'
    );
    await user.click(screen.getByRole('button', { name: /Schedule/i }));
    expect(
      (await screen.findAllByText(/Weekly progress check-in/i)).length
    ).toBeGreaterThanOrEqual(1);

    // 8. Receiving Department (Peer Mentorship & Wellbeing) Accepts Warm Referral
    await user.selectOptions(screen.getByLabelText('View:'), 'Peer Mentorship & Wellbeing');
    expect(
      await screen.findByText(/Incoming Warm Referrals for Peer Mentorship & Wellbeing/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Accept Referral/i }));
    expect(
      await screen.findByText(/Connected Departments on UC-1007 \(4 of 12\)/i)
    ).toBeInTheDocument();

    // 9. Admin Dashboard: Department Performance Analytics, Bottlenecks & Escalations
    await user.selectOptions(screen.getByLabelText('View:'), 'Admin');
    expect(
      await screen.findByRole('heading', { name: /Admin Dashboard/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Bottleneck Detection/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Case Escalations/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Department Performance Analytics \(All 12 Departments\)/i)
    ).toBeInTheDocument();

    // 10. Student Feedback System on a Resolved Case (Maya Lin -> UC-1002)
    await user.selectOptions(screen.getByLabelText('View:'), 'Student');
    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    await user.type(screen.getByLabelText(/Full Name/i), 'Maya Lin');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-104');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    await user.click(screen.getAllByRole('link', { name: /Your support/i })[0]);
    await user.click(screen.getByRole('button', { name: /Requesting a reschedule for overlapping winter lab exam/i }));
    expect(
      await screen.findByText(/How was your support experience\?/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Rate 4 stars/i }));
    await user.type(
      screen.getByPlaceholderText(/Share optional comments/i),
      'Coordinated support resolved my exam clash fast.'
    );
    await user.click(screen.getByRole('button', { name: /Submit Feedback/i }));
    expect(
      await screen.findByText(/Feedback Submitted: 4\/5 Stars/i)
    ).toBeInTheDocument();

    // Confirm Maya Lin cannot see Jordan Patel's description
    expect(
      screen.queryByText(/My exam marks dropped after a family financial crisis\./i)
    ).not.toBeInTheDocument();

    // 11. Persistence across unmount/remount
    unmount();
    render(<App />);
    expect(
      await screen.findByText(/Feedback Submitted: 4\/5 Stars/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
  }, 30000);

  it('verifies validations, URL case switching, referral rejection, SLA auto-escalation, follow-up completion, reopen flow, and role guards', async () => {
    const user = userEvent.setup();

    // 1. Role guard check: unauthenticated access to /dashboard redirects cleanly
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByText(/Sign in to UniConnect/i)).toBeInTheDocument();

    // Sign in as Liam Chen (has resolved UC-1005)
    await user.type(screen.getByLabelText(/Full Name/i), 'Liam Chen');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-415');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    // 2. Reopen validation + reopen flow on UC-1005
    await user.click(screen.getAllByRole('link', { name: /Your support/i })[0]);
    expect(
      await screen.findByText(/Following a knee injury, I need medical documentation reviewed/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Request Further Assistance/i }));
    await user.click(
      screen.getByRole('button', { name: /Reopen Case & Notify Coordinator/i })
    );
    expect(
      await screen.findByText(/Please describe what additional support you need/i)
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/What additional help do you need/i),
      'Need 1 extra week of recorded lectures due to physical therapy.'
    );
    await user.click(
      screen.getByRole('button', { name: /Reopen Case & Notify Coordinator/i })
    );
    expect(
      await screen.findByText(/Your next step/i)
    ).toBeInTheDocument();

    // 3. Auto-SLA overdue detection on UC-1003 (Residence & Housing) + Admin view
    await user.selectOptions(screen.getByLabelText('View:'), 'Admin');
    expect(
      await screen.findByRole('heading', { name: /Admin Dashboard/i })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Residence & Housing/i).length
    ).toBeGreaterThanOrEqual(1);

    // 4. Referral rejection validation in Financial Aid & Bursaries (incoming UC-1003 referral)
    await user.selectOptions(screen.getByLabelText('View:'), 'Financial Aid & Bursaries');
    expect(
      await screen.findByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)
    ).toBeInTheDocument();

    // Try rejecting without reason
    await user.click(screen.getByRole('button', { name: /^Reject$/i }));
    expect(
      await screen.findByText(/Please enter a reason before rejecting this referral/i)
    ).toBeInTheDocument();

    // Reject with valid reason
    await user.type(
      screen.getByPlaceholderText(/Acceptance note \(optional\) or rejection reason/i),
      'Student should apply through International Office wire-deferral first.'
    );
    await user.click(screen.getByRole('button', { name: /^Reject$/i }));
    expect(
      screen.queryByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)
    ).not.toBeInTheDocument();

    // 5. Notification bell navigation (?case=UC-1001) + verifying user can switch to UC-1006 afterward
    await user.click(screen.getByRole('button', { name: /Notifications/i }));
    const notifBtn = await screen.findByText(/Mention from Dr\. Elena Vance on UC-1001/i);
    await user.click(notifBtn);
    expect(
      await screen.findByText(/Connected Departments on UC-1001/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /UC-1006/i }));
    expect(
      await screen.findByText(/Connected Departments on UC-1006/i)
    ).toBeInTheDocument();

    // 6. Staff inline validations & Priority Override + Follow-up completion
    await user.selectOptions(screen.getByLabelText(/Priority:/i), 'Medium');
    expect(
      await screen.findByText(/Financial Aid & Bursaries manually adjusted case priority/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Collaborate & Refer/i }));
    await user.click(screen.getByRole('button', { name: /Post Note/i }));
    expect(
      await screen.findByText(/Please enter a message before posting/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(
      await screen.findByText(/Please describe the shared action item/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next Update & Follow-ups/i }));
    await user.click(screen.getByRole('button', { name: /Schedule/i }));
    expect(
      await screen.findByText(/Please enter a brief goal for the follow-up/i)
    ).toBeInTheDocument();

    // Complete existing follow-up on UC-1001
    await user.click(screen.getByRole('button', { name: /UC-1001/i }));
    await user.type(
      screen.getByPlaceholderText(/Record follow-up outcome/i),
      'Student doing much better after bursary approval.'
    );
    await user.click(screen.getByRole('button', { name: /^Complete$/i }));
    expect(
      await screen.findByText(/Outcome: Student doing much better after bursary approval\./i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
  }, 30000);

  it('verifies crisis keyword auto-routing, saved draft, consent panel, while-you-wait peer mentor, My Day view, AI handoff summary, smart suggestions, impact counter, and Track 3 guided demo', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Expand Crisis Support Bar
    await user.click(screen.getByRole('button', { name: /All crisis contacts/i }));
    expect(await screen.findByText(/988 Suicide & Crisis Lifeline/i)).toBeInTheDocument();

    // Sign in as student
    await user.type(screen.getByLabelText(/Full Name/i), 'Alex Rivera');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-990');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    await user.click(screen.getAllByRole('link', { name: /Get Support/i })[0]);
    await user.click(screen.getByRole('button', { name: /I am falling behind in class/i }));
    await user.click(screen.getByRole('button', { name: /I need help with study or living costs/i }));
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Enter distress/self-harm keyword ("hopeless")
    await user.type(
      screen.getByLabelText(/What is happening, and how is it affecting you\?/i),
      'I feel hopeless about my exams and fees and do not know what to do.'
    );
    expect(
      await screen.findByText(/You are not alone — immediate human support is ready for you/i)
    ).toBeInTheDocument();

    // Set Summary Only consent for Academic Advising
    const summaryButtons = screen.getAllByRole('button', { name: /^Summary Only$/i });
    await user.click(summaryButtons[1]);

    // Simulate reload to verify Saved Draft restores Step 2 & text
    unmount();
    render(<App />);
    expect(
      await screen.findByDisplayValue(/I feel hopeless about my exams and fees/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    expect(screen.getByText(/I do not feel safe or need urgent help/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Send this for support/i }));

    // Verify Safeguarding alert + While You Wait Peer Mentor button inside details
    expect(
      await screen.findByText(/A safeguarding specialist has been alerted/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
    await user.click(screen.getByText(/Team updates, sharing choices, and check-ins/i));
    await user.click(screen.getByRole('button', { name: /Connect Peer Mentor Now/i }));
    expect((await screen.findAllByText(/Peer Mentor Connected/i)).length).toBeGreaterThanOrEqual(1);

    // Verify Academic Advising sees Summary Only consent restriction + AI Handoff Summary + Smart Referral Suggestion
    await user.selectOptions(screen.getByLabelText('View:'), 'Academic Advising');
    expect(
      await screen.findByText(/Student set consent to Summary Only for Academic Advising/i)
    ).toBeInTheDocument();

    // My Day view
    await user.click(screen.getByRole('button', { name: /My Day/i }));
    expect(
      await screen.findByText(/Early Warning: Distress language flagged for Safeguarding/i)
    ).toBeInTheDocument();

    // AI Handoff Summary
    await user.click(screen.getByRole('button', { name: /Generate Handoff Summary/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Handoff Summary/i }));
    expect(await screen.findByText(/Confirmed by/i)).toBeInTheDocument();

    // Smart Referral Suggestion
    expect(
      screen.getByText(/Smart Referral Suggestion: Consider Mental Health & Counselling/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Accept & Refer/i }));
    expect(
      screen.queryByText(/Smart Referral Suggestion: Consider Mental Health & Counselling/i)
    ).not.toBeInTheDocument();

    // Admin Wait-Time & Impact Counter
    await user.selectOptions(screen.getByLabelText('View:'), 'Admin');
    expect(
      await screen.findByText(/repeat explanations avoided/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Est\. Wait Saved/i)).toBeInTheDocument();

    // Track 3 Guided Process Demo
    await user.click(screen.getByRole('button', { name: /Track 3 Demo/i }));
    expect(await screen.findByText(/Stage 1 of 7/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Submit Maya’s concern/i }));
    expect(await screen.findByText(/Stage 2 of 7/i)).toBeInTheDocument();
  }, 30000);

  it('verifies Case Coordinator Shared View, 1-click lens switching, and role-based clinical privacy redaction', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Quick-launch directly into Track 03 Coordinator Shared View from landing page
    await user.click(screen.getByRole('button', { name: /Open Coordinator Shared View/i }));
    expect(
      await screen.findByRole('heading', { name: /Case Coordinator Shared View/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Pending Warm Referrals Across Teams/i)).toBeInTheDocument();

    // Select UC-1001 and verify Coordinator sees Cross-Team Tasks while clinical details remain redacted
    await user.click(screen.getByRole('button', { name: /UC-1001/i }));
    expect(screen.getByText(/Connected Departments on UC-1001 \(4 of 12\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Cross-Team Tasks \(4\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Student reports acute sleep disruption tied to sudden income loss\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Clinical notes restricted to Mental Health & Counselling/i).length
    ).toBeGreaterThanOrEqual(1);

    // 1-click Switch Lens to Mental Health & Counselling -> clinical notes unlock & audit log records
    const switchButtons = screen.getAllByRole('button', { name: /Switch Lens/i });
    // UC-1001 has Academic Advising, Financial Aid & Bursaries, Mental Health & Counselling, Peer Mentorship & Wellbeing
    await user.click(switchButtons[2]);
    expect(
      await screen.findByRole('heading', { name: /Mental Health & Counselling Workspace/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByDisplayValue(/Student reports acute sleep disruption tied to sudden income loss\./i)
    ).toBeInTheDocument();
    expect(await screen.findByText(/Privacy Access Audit Log:/i)).toBeInTheDocument();

    // 1-click Back to Coordinator Shared View
    await user.click(screen.getByRole('button', { name: /Back to Coordinator Shared View/i }));
    expect(
      await screen.findByRole('heading', { name: /Case Coordinator Shared View/i })
    ).toBeInTheDocument();
  }, 30000);
});
