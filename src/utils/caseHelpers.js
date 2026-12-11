import { CATEGORIES } from '../data/mockData';

const CONFIDENTIAL_TEAMS = new Set(
  CATEGORIES.filter((c) => c.isConfidential).map((c) => c.team)
);

export function isConfidentialTeam(teamName) {
  return CONFIDENTIAL_TEAMS.has(teamName);
}

/**
 * Self-harm & crisis keyword detection (UX #8):
 * Immediately flags high-risk language for instant Safeguarding & Crisis routing.
 */
export function detectSelfHarmRisk(text = '') {
  const lower = (text || '').toLowerCase();
  const patterns = [
    { regex: /\bsuicid(e|al)\b/, label: 'suicide' },
    { regex: /\bself[- ]?harm\b/, label: 'self-harm' },
    { regex: /\bhurt(ing)? myself\b/, label: 'hurt myself' },
    { regex: /\bend my life\b/, label: 'end my life' },
    { regex: /\bkill myself\b/, label: 'kill myself' },
    { regex: /\bhopeless\b/, label: 'hopeless' },
    { regex: /\bdon'?t want to live\b/, label: "don't want to live" },
  ];

  const matched = patterns
    .filter((p) => p.regex.test(lower))
    .map((p) => p.label);

  return {
    isCrisis: matched.length > 0,
    matchedKeywords: matched,
  };
}

/**
 * Smart Case Priority (Feature #1 + Self-harm keyword override):
 * Analyzes selected concern categories, student urgency, and text signals.
 */
export function computeSmartPriority(categories = [], urgency = 'Medium', description = '') {
  const crisis = detectSelfHarmRisk(description);
  if (crisis.isCrisis) {
    return {
      priority: 'High',
      isCrisis: true,
      matchedKeywords: crisis.matchedKeywords,
      reason:
        'Urgent crisis/wellbeing language detected — High Priority with immediate Safeguarding & Crisis routing.',
    };
  }

  const count = categories.length;
  const hasClinicalOrCrisis = categories.some((c) => isConfidentialTeam(c));
  const textLower = (description || '').toLowerCase();
  const hasHighRiskKeywords =
    /crisis|insomnia|burnout|emergency|evict|unable to pay|severe|depress|panic|anxiety|missed/.test(
      textLower
    );

  if (
    urgency === 'High' ||
    count >= 3 ||
    (count >= 2 && hasClinicalOrCrisis) ||
    (hasClinicalOrCrisis && hasHighRiskKeywords)
  ) {
    const reasons = [];
    if (count >= 3) reasons.push(`${count} interconnected departments`);
    if (hasClinicalOrCrisis) reasons.push('wellbeing/safeguarding need');
    if (urgency === 'High' || hasHighRiskKeywords) reasons.push('urgent impact signals');
    return {
      priority: 'High',
      isCrisis: false,
      matchedKeywords: [],
      reason: `Suggested High Priority (${reasons.join(', ') || 'elevated urgency'}).`,
    };
  }

  if (urgency === 'Medium' || count === 2 || hasClinicalOrCrisis) {
    return {
      priority: 'Medium',
      isCrisis: false,
      matchedKeywords: [],
      reason: 'Suggested Medium Priority (multi-area or time-sensitive coordination).',
    };
  }

  return {
    priority: 'Low',
    isCrisis: false,
    matchedKeywords: [],
    reason: 'Suggested Low Priority (single standard support inquiry).',
  };
}

/**
 * Smart Staff Assignment (Feature #2):
 * Automatically assigns the specialist working in `teamName` who currently has
 * the fewest active (non-resolved) tasks across all existing cases.
 */
export function autoAssignEmployee(teamName, cases = []) {
  const deptMeta = CATEGORIES.find((c) => c.team === teamName || c.id === teamName);
  const roster = deptMeta?.employees || [
    { name: deptMeta?.defaultOwner || 'Support Specialist', role: 'Case Specialist' },
  ];

  const activeCounts = new Map(roster.map((emp) => [emp.name, 0]));
  cases.forEach((c) => {
    (c.tasks || []).forEach((task) => {
      if (task.team === teamName && task.status !== 'Resolved') {
        activeCounts.set(task.owner, (activeCounts.get(task.owner) || 0) + 1);
      }
    });
  });

  let selected = roster[0];
  let minLoad = activeCounts.get(selected.name) ?? 0;

  for (const emp of roster) {
    const load = activeCounts.get(emp.name) ?? 0;
    if (load < minLoad) {
      minLoad = load;
      selected = emp;
    }
  }

  return {
    owner: selected.name,
    ownerRole: selected.role,
    activeLoad: minLoad,
    rosterSize: roster.length,
  };
}

export function isTaskOverdue(task) {
  if (!task || task.status === 'Resolved') return false;
  if (task.escalated) return true;
  if (!task.slaDeadline) return false;
  return Date.now() > new Date(task.slaDeadline).getTime();
}

/**
 * Early-Warning Flags for Coordinators (Innovation #4):
 */
export function computeEarlyWarningFlags(caseItem, allCases = []) {
  if (!caseItem) return [];
  const flags = [];

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentStudentCases = allCases.filter(
    (c) =>
      c.studentId === caseItem.studentId &&
      new Date(c.createdAt).getTime() >= thirtyDaysAgo
  );
  if (recentStudentCases.length >= 2) {
    flags.push({
      id: 'repeat-30d',
      label: `Repeat support: ${recentStudentCases.length} cases in 30 days`,
      severity: 'amber',
    });
  }

  const overdueOpen = (caseItem.tasks || []).filter((t) => isTaskOverdue(t));
  if (overdueOpen.length >= 2) {
    flags.push({
      id: 'two-overdue',
      label: `${overdueOpen.length} teams overdue on SLA`,
      severity: 'rose',
    });
  }

  if (caseItem.hasCrisisFlag) {
    flags.push({
      id: 'crisis-flag',
      label: 'Distress language flagged for Safeguarding',
      severity: 'rose',
    });
  }

  const hasAcademic = (caseItem.tasks || []).some((t) =>
    ['Academic Advising', 'Exams & Deferrals', 'Career & Placement'].includes(t.team)
  );
  const hasFinancial = (caseItem.tasks || []).some((t) =>
    ['Financial Aid & Bursaries', 'Tuition & Billing'].includes(t.team)
  );
  const hasWellbeing = (caseItem.tasks || []).some((t) =>
    ['Mental Health & Counselling', 'Peer Mentorship & Wellbeing'].includes(t.team)
  );
  if (hasAcademic && hasFinancial && hasWellbeing) {
    flags.push({
      id: 'compound-risk',
      label: 'Compound academic + financial + wellbeing pattern',
      severity: 'blue',
    });
  }

  return flags;
}

/**
 * Smart Referral Suggestions (Innovation #5):
 */
export function getSmartReferralSuggestions(caseItem) {
  if (!caseItem) return [];
  const assigned = new Set((caseItem.tasks || []).map((t) => t.team));
  const pendingRefs = new Set(
    (caseItem.referrals || [])
      .filter((r) => r.status === 'Pending')
      .map((r) => r.toTeam)
  );
  const dismissed = new Set(caseItem.dismissedSuggestions || []);
  const text = (caseItem.description || '').toLowerCase();

  const suggestions = [];

  const canSuggest = (team) =>
    !assigned.has(team) && !pendingRefs.has(team) && !dismissed.has(team);

  const hasFinancialSignal =
    assigned.has('Financial Aid & Bursaries') ||
    assigned.has('Tuition & Billing') ||
    /fee|tuition|rent|money|bursary|financial|job/.test(text);
  const hasExamOrAcademicSignal =
    assigned.has('Academic Advising') ||
    assigned.has('Exams & Deferrals') ||
    /exam|marks|grade|assignment|midterm|extension/.test(text);
  const hasStressSignal =
    /stress|sleep|insomnia|anxiety|burnout|overwhelm|tired/.test(text);

  if (
    (hasFinancialSignal && hasExamOrAcademicSignal || hasStressSignal) &&
    canSuggest('Mental Health & Counselling')
  ) {
    suggestions.push({
      team: 'Mental Health & Counselling',
      reason:
        'Fee/academic pressure and stress signals detected — consider confidential Mental Health & Counselling.',
    });
  }

  if (
    assigned.has('Mental Health & Counselling') &&
    canSuggest('Peer Mentorship & Wellbeing')
  ) {
    suggestions.push({
      team: 'Peer Mentorship & Wellbeing',
      reason:
        'Provide an immediate 16-hour peer check-in bridge while full counselling sessions are scheduled.',
    });
  }

  if (/sleep|fatigue|insomnia/.test(text) && canSuggest('Campus Health Clinic')) {
    suggestions.push({
      team: 'Campus Health Clinic',
      reason: 'Sleep or fatigue concerns can also be discussed with the campus health clinic if you would like.',
    });
  }

  if (/visa|international|overseas|wire/.test(text) && canSuggest('International Student Office')) {
    suggestions.push({
      team: 'International Student Office',
      reason: 'International/visa context mentioned — consider looping in International Student Office.',
    });
  }

  if (/injury|crutch|mobility|access|seating|medical/.test(text) && canSuggest('Disability & Accessibility')) {
    suggestions.push({
      team: 'Disability & Accessibility',
      reason: 'Physical or classroom accommodation cues found — consider Disability & Accessibility.',
    });
  }

  return suggestions;
}

/**
 * Simulated AI Case Handoff Summary (Innovation #2):
 */
export function generateAiHandoffSummary(caseItem) {
  if (!caseItem) return '';
  const teamNames = (caseItem.tasks || []).map((t) => t.team).join(', ');
  const resolved = (caseItem.tasks || []).filter((t) => t.status === 'Resolved');
  const active = (caseItem.tasks || []).filter((t) => t.status !== 'Resolved');

  const snippet = (caseItem.description || '').trim();
  const shortStory = snippet.length > 160 ? `${snippet.slice(0, 157)}...` : snippet;

  const lines = [
    `• Core Need (${caseItem.priority || caseItem.urgency} Priority): ${shortStory}`,
    `• Progress Across ${caseItem.tasks?.length || 0} Teams (${teamNames}): ${
      resolved.length > 0
        ? `${resolved.map((t) => t.team).join(', ')} resolved`
        : 'No tasks resolved yet'
    }; active with ${
      active.length > 0
        ? active.map((t) => `${t.team} (${t.owner})`).join(', ')
        : 'none'
    }.`,
    `• Next Action: ${
      caseItem.nextExpectedUpdate
        ? `${caseItem.nextExpectedUpdate.department} update due ${formatDate(
            caseItem.nextExpectedUpdate.expectedBy
          )} (${caseItem.nextExpectedUpdate.note})`
        : 'Coordinator monitoring progress.'
    }`,
  ];
  return lines.join('\n');
}

/**
 * Plain-Language Progress Sentence (UX #10):
 */
export function getPlainLanguageNextStep(caseItem) {
  if (!caseItem) return '';
  if (caseItem.overallStatus === 'Resolved') {
    return 'All assigned departments have finished their work on your case. You can leave feedback or request further help anytime.';
  }

  const next = caseItem.nextExpectedUpdate;
  if (next) {
    const targetTask = (caseItem.tasks || []).find((t) => t.team === next.department);
    const person = targetTask?.owner || `A specialist from ${next.department}`;
    const when = formatDate(next.expectedBy);
    return `${person} (${next.department}) will contact you with an update by ${when}${
      next.note ? ` — ${next.note}` : '.'
    }`;
  }

  const firstOpen = (caseItem.tasks || []).find((t) => t.status !== 'Resolved');
  if (firstOpen) {
    return `${firstOpen.owner} from ${firstOpen.team} is currently handling your request and will post the next update soon.`;
  }

  return 'Your case coordinator is reviewing your request and will reach out shortly.';
}

export function computeOverallStatus(tasks) {
  if (!tasks || tasks.length === 0) return 'Submitted';
  const statuses = tasks.map((t) => t.status);
  if (statuses.every((s) => s === 'Resolved')) return 'Resolved';
  if (statuses.some((s) => s === 'In Progress' || s === 'Resolved')) return 'In Progress';
  if (statuses.some((s) => s === 'Assigned')) return 'Assigned';
  return 'Submitted';
}

export function computeCaseProgress(caseItem) {
  if (!caseItem || !caseItem.tasks || caseItem.tasks.length === 0) {
    return caseItem?.overallStatus === 'Resolved' ? 100 : 15;
  }

  const weights = {
    Submitted: 15,
    Assigned: 35,
    'In Progress': 68,
    Resolved: 100,
  };

  const total = caseItem.tasks.reduce((sum, t) => sum + (weights[t.status] ?? 15), 0);
  return Math.round(total / caseItem.tasks.length);
}

export function computeEstimatedResolution(categories, urgency, tasks = []) {
  if (tasks.length > 0 && tasks.every((t) => t.status === 'Resolved')) {
    return 'All tasks resolved';
  }

  const maxHours = categories.reduce((max, catName) => {
    const found = CATEGORIES.find((c) => c.id === catName);
    return Math.max(max, found ? found.estimatedHours : 48);
  }, 24);

  const multiplier = urgency === 'High' ? 0.75 : 1;
  const adjusted = Math.max(12, Math.round(maxHours * multiplier));

  if (adjusted <= 24) return 'Within 24 hours';
  const days = Math.ceil(adjusted / 24);
  return `${days}–${days + 1} business days`;
}

export function computeDefaultNextUpdate(tasks = [], createdAt = new Date().toISOString()) {
  const openTasks = tasks.filter((t) => t.status !== 'Resolved');
  const nextTask = openTasks[0] || tasks[0];
  const baseDate = new Date(createdAt);
  baseDate.setDate(baseDate.getDate() + 2);
  return {
    expectedBy: baseDate.toISOString().slice(0, 10),
    department: nextTask?.team || 'Support Team',
    note: nextTask
      ? `Initial assessment & next action update from ${nextTask.team}.`
      : 'Case update scheduled.',
    isDelayed: false,
  };
}

export function getNextCaseId(cases) {
  const maxNum = cases.reduce((max, c) => {
    const match = /^UC-(\d+)$/.exec(c.id || '');
    if (!match) return max;
    return Math.max(max, Number(match[1]));
  }, 1000);
  return `UC-${maxNum + 1}`;
}

export function getVisibleTimelineEntries(timeline = [], viewerRole = 'Student') {
  return timeline.map((entry) => {
    const isSensitiveEntry =
      entry.isSensitiveCounselling || isConfidentialTeam(entry.actorTeam);

    if (!isSensitiveEntry) {
      return { ...entry, isRedacted: false };
    }

    if (viewerRole === entry.actorTeam) {
      return { ...entry, isRedacted: false, showConfidentialDetail: true };
    }

    if (viewerRole === 'Student') {
      return {
        ...entry,
        confidentialDetail: undefined,
        isRedacted: false,
      };
    }

    return {
      ...entry,
      title: `${entry.actorTeam} (${entry.status || 'Update'})`,
      note: `Confidential update — clinical details restricted to ${entry.actorTeam}.`,
      confidentialDetail: undefined,
      isRedacted: true,
    };
  });
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(isoString)
    ? `${isoString}T12:00:00`
    : isoString;
  const date = new Date(normalized);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Department Performance Analytics, Bottleneck Detection & Impact Counter
 */
export function computeAdminMetrics(cases) {
  const totalCases = cases.length;
  const openCases = cases.filter((c) => c.overallStatus !== 'Resolved').length;
  const resolvedCases = cases.filter((c) => c.overallStatus === 'Resolved');
  const multiDeptCases = cases.filter((c) => (c.tasks?.length || 0) > 1).length;
  const highPriorityOpen = cases.filter(
    (c) => (c.priority || c.urgency) === 'High' && c.overallStatus !== 'Resolved'
  ).length;

  // Impact Counter (Innovation #6): each extra connected department avoids 1 repeat story
  const repeatsAvoided = cases.reduce(
    (sum, c) => sum + Math.max(0, (c.tasks?.length || 1) - 1),
    0
  );
  // Traditional sequential wait in PPT = ~3 weeks (21 days) per multi-dept cycle
  const daysWaitSaved = multiDeptCases * 18;

  let avgResolutionHours = 0;
  if (resolvedCases.length > 0) {
    const totalHours = resolvedCases.reduce((sum, c) => {
      const start = new Date(c.createdAt).getTime();
      const end = new Date(c.resolvedAt || c.updatedAt).getTime();
      const diffHrs = Math.max(1, (end - start) / (1000 * 60 * 60));
      return sum + diffHrs;
    }, 0);
    avgResolutionHours = Math.round(totalHours / resolvedCases.length);
  }

  const allResponses = cases
    .flatMap((c) => c.tasks || [])
    .map((t) => t.firstResponseHours)
    .filter((h) => typeof h === 'number');
  const avgResponseHours =
    allResponses.length > 0
      ? Math.round(allResponses.reduce((a, b) => a + b, 0) / allResponses.length)
      : 0;

  const departmentCounts = CATEGORIES.map((cat) => {
    const matchingEntries = cases.flatMap((c) =>
      (c.tasks || [])
        .filter((t) => t.team === cat.team)
        .map((t) => ({ caseItem: c, task: t }))
    );
    const total = matchingEntries.length;
    const active = matchingEntries.filter((e) => e.task.status !== 'Resolved').length;
    const resolved = matchingEntries.filter((e) => e.task.status === 'Resolved').length;
    const overdueCount = matchingEntries.filter(
      (e) => e.task.status !== 'Resolved' && isTaskOverdue(e.task)
    ).length;

    const respList = matchingEntries
      .map((e) => e.task.firstResponseHours)
      .filter((h) => typeof h === 'number');
    const deptAvgResponse =
      respList.length > 0
        ? Math.round(respList.reduce((a, b) => a + b, 0) / respList.length)
        : null;

    const resolvedTimes = matchingEntries
      .filter((e) => e.task.status === 'Resolved')
      .map((e) => {
        const start = new Date(e.caseItem.createdAt).getTime();
        const end = new Date(e.task.updatedAt).getTime();
        return Math.max(1, (end - start) / (1000 * 60 * 60));
      });
    const deptAvgResolution =
      resolvedTimes.length > 0
        ? Math.round(resolvedTimes.reduce((a, b) => a + b, 0) / resolvedTimes.length)
        : null;

    const isBottleneck = active >= 2 || overdueCount > 0;

    return {
      department: cat.shortName,
      fullTeam: cat.team,
      total,
      active,
      resolved,
      overdueCount,
      avgResponseHours: deptAvgResponse,
      avgResolutionHours: deptAvgResolution,
      isBottleneck,
    };
  });

  const bottlenecks = departmentCounts.filter((d) => d.isBottleneck);

  const escalatedTasks = cases.flatMap((c) =>
    (c.tasks || [])
      .filter((t) => t.status !== 'Resolved' && isTaskOverdue(t))
      .map((t) => ({
        caseId: c.id,
        studentName: c.studentName,
        coordinator: c.coordinator,
        team: t.team,
        owner: t.owner,
        reason: t.escalationReason || 'Exceeded expected SLA response window.',
      }))
  );

  const statusBreakdown = {
    Submitted: cases.filter((c) => c.overallStatus === 'Submitted').length,
    Assigned: cases.filter((c) => c.overallStatus === 'Assigned').length,
    'In Progress': cases.filter((c) => c.overallStatus === 'In Progress').length,
    Resolved: resolvedCases.length,
  };

  const ratedCases = cases.filter((c) => c.feedback && c.feedback.rating);
  const avgSatisfaction =
    ratedCases.length > 0
      ? (
          ratedCases.reduce((sum, c) => sum + c.feedback.rating, 0) / ratedCases.length
        ).toFixed(1)
      : null;

  return {
    totalCases,
    openCases,
    resolvedCount: resolvedCases.length,
    multiDeptCases,
    highPriorityOpen,
    storiesToldOnce: totalCases,
    repeatsAvoided,
    daysWaitSaved,
    totalDepartments: CATEGORIES.length,
    avgResponseHours,
    avgResolutionHours,
    departmentCounts,
    bottlenecks,
    escalatedTasks,
    statusBreakdown,
    avgSatisfaction,
    ratedCount: ratedCases.length,
  };
}
