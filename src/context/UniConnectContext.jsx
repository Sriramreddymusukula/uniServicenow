import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  CATEGORIES,
  COORDINATOR_ROLE,
  INITIAL_CASES,
  INITIAL_NOTIFICATIONS,
} from '../data/mockData';
import {
  autoAssignEmployee,
  computeDefaultNextUpdate,
  computeEstimatedResolution,
  computeOverallStatus,
  computeSmartPriority,
  getNextCaseId,
  isConfidentialTeam,
  isTaskOverdue,
} from '../utils/caseHelpers';

const STORAGE_KEYS = {
  USER: 'uniconnect_current_user',
  ROLE: 'uniconnect_active_role',
  CASES: 'uniconnect_cases_v3',
  NOTIFICATIONS: 'uniconnect_notifications_v3',
};

const UniConnectContext = createContext(null);

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function UniConnectProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() =>
    loadFromStorage(STORAGE_KEYS.USER, null)
  );
  const [activeRole, setActiveRole] = useState(() =>
    loadFromStorage(STORAGE_KEYS.ROLE, 'Student')
  );
  const [cases, setCases] = useState(() =>
    loadFromStorage(STORAGE_KEYS.CASES, INITIAL_CASES)
  );
  const [notifications, setNotifications] = useState(() =>
    loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS)
  );
  const [toasts, setToasts] = useState([]);
  const [processDemoActive, setProcessDemoActive] = useState(false);
  const [processDemoStage, setProcessDemoStage] = useState(1);
  const [processDemoCaseId, setProcessDemoCaseId] = useState(null);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROLE, JSON.stringify(activeRole));
    } catch {
      // ignore
    }
  }, [activeRole]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CASES, JSON.stringify(cases));
    } catch {
      // ignore
    }
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch {
      // ignore
    }
  }, [notifications]);

  // Automatic SLA overdue escalation check on mount (#7 / #12)
  useEffect(() => {
    const now = new Date().toISOString();
    const generatedAlerts = [];
    let anyEscalated = false;

    setCases((prev) =>
      prev.map((c) => {
        const newlyOverdue = (c.tasks || []).filter(
          (t) => isTaskOverdue(t) && !t.escalated
        );
        if (newlyOverdue.length === 0) return c;
        anyEscalated = true;

        const overdueIds = new Set(newlyOverdue.map((t) => t.id));
        const updatedTasks = c.tasks.map((t) =>
          overdueIds.has(t.id)
            ? {
                ...t,
                escalated: true,
                escalationReason: 'Auto-flagged overdue: exceeded expected SLA response deadline.',
              }
            : t
        );

        const newTimelineEntries = newlyOverdue.map((t, idx) => {
          generatedAlerts.push({
            audience: 'staff',
            targetTeam: t.team,
            caseId: c.id,
            message: `Auto-Escalation on ${c.id}: ${t.team} task exceeded SLA deadline.`,
          });
          if (c.coordinatorTeam && c.coordinatorTeam !== t.team) {
            generatedAlerts.push({
              audience: 'staff',
              targetTeam: c.coordinatorTeam,
              caseId: c.id,
              message: `Coordinator Alert (${c.coordinator}): ${t.team} task on ${c.id} is overdue.`,
            });
          }
          generatedAlerts.push({
            audience: 'admin',
            caseId: c.id,
            message: `Auto-escalation: ${c.id} (${t.team}) exceeded SLA deadline.`,
          });

          return {
            id: `tl-auto-esc-${Date.now()}-${idx}`,
            timestamp: now,
            actorTeam: 'System',
            actorName: 'UniConnect SLA Monitor',
            title: `Auto-escalated overdue ${t.team} task to Coordinator`,
            note: `Task owned by ${t.owner} passed its SLA deadline and alerted ${c.coordinator} (${c.coordinatorTeam}).`,
            status: c.overallStatus,
            isSensitiveCounselling: false,
          };
        });

        return {
          ...c,
          tasks: updatedTasks,
          timeline: [...c.timeline, ...newTimelineEntries],
        };
      })
    );

    if (anyEscalated && generatedAlerts.length > 0) {
      setNotifications((prev) => [
        ...generatedAlerts.map((n, idx) => ({
          id: `notif-esc-${Date.now()}-${idx}`,
          timestamp: now,
          read: false,
          ...n,
        })),
        ...prev,
      ]);
    }
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', title = 'Status Update') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const pushNotification = useCallback((notif) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
        ...notif,
      },
      ...prev,
    ]);
  }, []);

  const signInStudent = useCallback(
    ({ name, id, program }) => {
      const trimmedName = name.trim();
      const trimmedId = id.trim().toUpperCase();
      const userObj = {
        id: trimmedId,
        name: trimmedName,
        program: (program || '').trim() || 'Undergraduate Studies',
      };
      setCurrentUser(userObj);
      setActiveRole('Student');
      addToast(`Signed in as ${userObj.name} (${userObj.id})`, 'success', 'Welcome');
      return userObj;
    },
    [addToast]
  );

  const signOut = useCallback(() => {
    setCurrentUser(null);
    setActiveRole('Student');
  }, []);

  const switchRole = useCallback(
    (newRole) => {
      setActiveRole(newRole);
      addToast(`Switched view to ${newRole}`, 'info', 'Role Switched');
    },
    [addToast]
  );

  // 1. Submit Concern + Smart Case Priority + Self-Harm Crisis Routing + Smart Staff Assignment
  const submitConcern = useCallback(
    ({ categories, description, urgency, consentMap = {} }) => {
      if (!currentUser) return null;

      const now = new Date().toISOString();
      const caseId = getNextCaseId(cases);
      const smart = computeSmartPriority(categories, urgency, description);

      // Self-harm / crisis keywords immediately add Safeguarding & Crisis (#8)
      const finalCategories =
        smart.isCrisis && !categories.includes('Safeguarding & Crisis')
          ? ['Safeguarding & Crisis', ...categories]
          : [...categories];

      const tasks = finalCategories.map((categoryName, idx) => {
        const meta = CATEGORIES.find((c) => c.id === categoryName);
        const teamName = meta ? meta.team : categoryName;
        const assignment = autoAssignEmployee(teamName, cases);
        const slaHours = meta ? meta.estimatedHours : 48;
        const deadline = new Date(
          Date.now() + slaHours * 60 * 60 * 1000
        ).toISOString();

        return {
          id: `${caseId}-task-${idx + 1}`,
          category: categoryName,
          team: teamName,
          owner: assignment.owner,
          ownerRole: assignment.ownerRole,
          status: 'Assigned',
          estimatedHours: slaHours,
          firstResponseHours: null,
          slaDeadline: deadline,
          escalated: Boolean(smart.isCrisis && teamName === 'Safeguarding & Crisis'),
          escalationReason:
            smart.isCrisis && teamName === 'Safeguarding & Crisis'
              ? 'Urgent distress/self-harm keywords detected — immediate human safeguarding review.'
              : undefined,
          lastUpdate:
            smart.isCrisis && teamName === 'Safeguarding & Crisis'
              ? `URGENT: Auto-routed to ${assignment.owner} (${assignment.ownerRole}) for immediate human outreach.`
              : `Auto-assigned to ${assignment.owner} (${assignment.ownerRole}) based on lowest active workload (${assignment.activeLoad} open).`,
          confidentialNotes: meta?.isConfidential
            ? `Initial confidential intake pending review by ${assignment.owner}.`
            : undefined,
          updatedAt: now,
        };
      });

      const leadTask = tasks[0];
      const coordinator = leadTask ? leadTask.owner : 'UniConnect Coordinator';
      const coordinatorTeam = leadTask ? leadTask.team : 'Academic Advising';

      const overallStatus = computeOverallStatus(tasks);
      const teamNames = tasks.map((t) => t.team).join(', ');
      const nextExpectedUpdate = computeDefaultNextUpdate(tasks, now);

      const initialConsentMap = {};
      tasks.forEach((t) => {
        initialConsentMap[t.team] = consentMap[t.team] || 'full';
      });

      const timelineEntries = [
        {
          id: `tl-${Date.now()}-1`,
          timestamp: now,
          actorTeam: 'Student',
          actorName: currentUser.name,
          title: 'Concern submitted (told story once)',
          note: `Submitted ${finalCategories.length} connected ${
            finalCategories.length === 1 ? 'concern' : 'concerns'
          }: ${finalCategories.join(', ')}.`,
          status: 'Submitted',
          isSensitiveCounselling: false,
        },
        {
          id: `tl-${Date.now()}-2`,
          timestamp: new Date(Date.now() + 1000).toISOString(),
          actorTeam: 'System',
          actorName: 'UniConnect Automation',
          title: `Parallel routing across ${tasks.length} of ${CATEGORIES.length} departments (${smart.priority} Priority)`,
          note: `Coordinator: ${coordinator} (${coordinatorTeam}). Assigned simultaneously to ${teamNames} under Case ${caseId}.`,
          status: 'Assigned',
          isSensitiveCounselling: false,
        },
      ];

      if (smart.isCrisis) {
        timelineEntries.push({
          id: `tl-${Date.now()}-3`,
          timestamp: new Date(Date.now() + 1500).toISOString(),
          actorTeam: 'System',
          actorName: 'UniConnect Crisis Safety',
          title: 'Immediate Safeguarding & Crisis routing triggered',
          note: 'Urgent wellbeing language detected — routed straight to a human Safeguarding specialist at High Priority.',
          status: 'Assigned',
          isSensitiveCounselling: false,
        });
      }

      const newCase = {
        id: caseId,
        studentId: currentUser.id,
        studentName: currentUser.name,
        studentProgram: currentUser.program,
        coordinator,
        coordinatorTeam,
        categories: finalCategories,
        description: description.trim(),
        urgency: smart.isCrisis ? 'High' : urgency,
        priority: smart.priority,
        suggestedPriority: smart.priority,
        priorityReason: smart.reason,
        hasCrisisFlag: Boolean(smart.isCrisis),
        consentMap: initialConsentMap,
        aiSummary: null,
        dismissedSuggestions: [],
        overallStatus,
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
        estimatedResolutionText: computeEstimatedResolution(
          finalCategories,
          smart.priority,
          tasks
        ),
        nextExpectedUpdate,
        tasks,
        referrals: [],
        collaborationMessages: [],
        sharedActionItems: [],
        followUps: [],
        sensitiveAuditLog: [],
        feedback: null,
        timeline: timelineEntries,
      };

      setCases((prev) => [newCase, ...prev]);

      // Notify Student
      pushNotification({
        audience: 'student',
        studentId: currentUser.id,
        caseId,
        message: smart.isCrisis
          ? `Urgent Care Active on ${caseId}: A human specialist from Safeguarding & Crisis is prioritizing your request.`
          : `Case ${caseId} (${smart.priority} Priority) created and assigned to ${teamNames}.`,
      });

      // Notify Assigned Staff Departments
      tasks.forEach((t) => {
        pushNotification({
          audience: 'staff',
          targetTeam: t.team,
          caseId,
          message:
            smart.isCrisis && t.team === 'Safeguarding & Crisis'
              ? `URGENT CRISIS ROUTE on ${caseId}: Immediate human outreach required (${t.owner}).`
              : `New ${smart.priority}-priority task on ${caseId} assigned to ${t.owner}.`,
        });
      });

      if (smart.isCrisis) {
        pushNotification({
          audience: 'admin',
          caseId,
          message: `Crisis safety auto-route triggered on ${caseId} to Safeguarding & Crisis.`,
        });
      }

      addToast(
        smart.isCrisis
          ? `Urgent care activated on ${caseId} — routed immediately to Safeguarding & Crisis.`
          : `Case ${caseId} (${smart.priority} Priority) routed to ${tasks.length} ${
              tasks.length === 1 ? 'department' : 'departments'
            }.`,
        smart.isCrisis ? 'error' : 'success',
        smart.isCrisis ? 'Urgent Support Routed' : 'Case Created'
      );

      return newCase;
    },
    [cases, currentUser, addToast, pushNotification]
  );

  // Manual priority override by staff/coordinator
  const updateCasePriority = useCallback(
    ({ caseId, newPriority, actorRole, actorName }) => {
      const now = new Date().toISOString();
      setCases((prev) =>
        prev.map((c) => {
          const currentPriority = c.priority || c.urgency;
          if (c.id !== caseId || currentPriority === newPriority) return c;
          return {
            ...c,
            priority: newPriority,
            updatedAt: now,
            estimatedResolutionText: computeEstimatedResolution(
              c.categories,
              newPriority,
              c.tasks
            ),
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorName || actorRole,
                title: `Priority changed to ${newPriority}`,
                note: `${actorRole} manually adjusted case priority from ${currentPriority} to ${newPriority}.`,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );
      addToast(`${caseId} priority updated to ${newPriority}.`, 'info', 'Priority Updated');
    },
    [addToast]
  );

  // Update department task + audit sensitive edits
  const updateDepartmentTask = useCallback(
    ({ caseId, taskId, newStatus, actionNote, confidentialNote, ownerName, actorRole }) => {
      const now = new Date().toISOString();
      let updatedStudentId = null;
      let teamLabel = actorRole;
      let previousStatus = '';

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          updatedStudentId = c.studentId;

          const updatedTasks = c.tasks.map((task) => {
            if (task.id !== taskId) return task;
            teamLabel = task.team;
            previousStatus = task.status;
            const trimmedNote = (actionNote || '').trim();
            const firstResp =
              task.firstResponseHours ??
              Math.max(
                1,
                Math.round(
                  (Date.now() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60)
                )
              );

            return {
              ...task,
              status: newStatus,
              owner: (ownerName || '').trim() || task.owner,
              firstResponseHours: firstResp,
              escalated: newStatus === 'Resolved' ? false : task.escalated,
              lastUpdate:
                trimmedNote ||
                (newStatus !== task.status
                  ? `Status updated to ${newStatus}.`
                  : task.lastUpdate),
              confidentialNotes:
                isConfidentialTeam(task.team) && confidentialNote !== undefined
                  ? confidentialNote
                  : task.confidentialNotes,
              updatedAt: now,
            };
          });

          const newOverall = computeOverallStatus(updatedTasks);
          const isSensitive = isConfidentialTeam(teamLabel);
          const statusChanged = previousStatus !== newStatus;
          const trimmedAction = (actionNote || '').trim();

          const timelineTitle = statusChanged
            ? `${teamLabel} updated status to ${newStatus}`
            : `${teamLabel} added a case update`;

          const newTimelineEntry = {
            id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: now,
            actorTeam: teamLabel,
            actorName: (ownerName || '').trim() || teamLabel,
            title: timelineTitle,
            note: trimmedAction || `Task status set to ${newStatus}.`,
            confidentialDetail:
              isSensitive && (confidentialNote || '').trim()
                ? confidentialNote.trim()
                : undefined,
            status: newStatus,
            isSensitiveCounselling: isSensitive,
          };

          const updatedAudit =
            isSensitive && (confidentialNote || '').trim()
              ? [
                  ...(c.sensitiveAuditLog || []),
                  {
                    id: `aud-${Date.now()}`,
                    timestamp: now,
                    actorTeam: teamLabel,
                    actorName: (ownerName || '').trim() || teamLabel,
                    action: 'Updated confidential notes',
                  },
                ]
              : c.sensitiveAuditLog || [];

          return {
            ...c,
            tasks: updatedTasks,
            overallStatus: newOverall,
            updatedAt: now,
            resolvedAt: newOverall === 'Resolved' ? now : null,
            estimatedResolutionText: computeEstimatedResolution(
              c.categories,
              c.priority || c.urgency,
              updatedTasks
            ),
            sensitiveAuditLog: updatedAudit,
            timeline: [...c.timeline, newTimelineEntry],
          };
        })
      );

      if (updatedStudentId) {
        const cleanNote = (actionNote || '').trim();
        const notifMsg = cleanNote
          ? `${caseId} (${teamLabel}): ${newStatus} — ${cleanNote}`
          : `${caseId}: ${teamLabel} updated status to ${newStatus}.`;

        pushNotification({
          audience: 'student',
          studentId: updatedStudentId,
          caseId,
          message: notifMsg,
        });
      }

      addToast(
        `${caseId} — ${teamLabel} marked as ${newStatus}.`,
        newStatus === 'Resolved' ? 'success' : 'info',
        'Case Updated'
      );
    },
    [addToast, pushNotification]
  );

  // Record access to sensitive clinical notes (#8 Privacy-Aware Information Sharing)
  const logSensitiveAccess = useCallback(({ caseId, actorTeam, actorName }) => {
    if (!isConfidentialTeam(actorTeam)) return;
    const now = new Date().toISOString();
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const existing = c.sensitiveAuditLog || [];
        const recentSame = existing[existing.length - 1];
        if (
          recentSame &&
          recentSame.actorTeam === actorTeam &&
          recentSame.action === 'Accessed confidential clinical notes' &&
          Date.now() - new Date(recentSame.timestamp).getTime() < 30000
        ) {
          return c;
        }
        return {
          ...c,
          sensitiveAuditLog: [
            ...existing,
            {
              id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: now,
              actorTeam,
              actorName: actorName || actorTeam,
              action: 'Accessed confidential clinical notes',
            },
          ],
        };
      })
    );
  }, []);

  // 5. Warm Referral Workflow: Step A - Initiate Referral
  const initiateReferral = useCallback(
    ({ caseId, toTeam, reason, actorRole, actorName }) => {
      const meta = CATEGORIES.find((c) => c.team === toTeam || c.id === toTeam);
      if (!meta) return;

      const now = new Date().toISOString();
      let targetStudentId = null;
      let created = false;

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const alreadyAssigned = c.tasks.some((t) => t.team === meta.team);
          const alreadyPending = (c.referrals || []).some(
            (r) => r.toTeam === meta.team && r.status === 'Pending'
          );
          if (alreadyAssigned || alreadyPending) return c;

          targetStudentId = c.studentId;
          created = true;

          const newReferral = {
            id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            fromTeam: actorRole,
            fromStaff: actorName || actorRole,
            toTeam: meta.team,
            reason:
              (reason || '').trim() ||
              `Warm referral from ${actorRole} under existing Case ${caseId}.`,
            status: 'Pending',
            createdAt: now,
            decisionReason: '',
            decidedAt: null,
          };

          const timelineEntry = {
            id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: now,
            actorTeam: actorRole,
            actorName: actorName || actorRole,
            title: `Warm referral initiated to ${meta.team}`,
            note: newReferral.reason,
            status: c.overallStatus,
            isSensitiveCounselling: false,
          };

          return {
            ...c,
            updatedAt: now,
            referrals: [...(c.referrals || []), newReferral],
            timeline: [...c.timeline, timelineEntry],
          };
        })
      );

      if (created) {
        pushNotification({
          audience: 'staff',
          targetTeam: meta.team,
          caseId,
          message: `Incoming warm referral on ${caseId} from ${actorRole}. Please Accept or Decline.`,
        });
        if (targetStudentId) {
          pushNotification({
            audience: 'student',
            studentId: targetStudentId,
            caseId,
            message: `${caseId}: ${actorRole} referred your case to ${meta.team} (pending acceptance).`,
          });
        }
        addToast(`Warm referral sent to ${meta.team} on ${caseId}.`, 'info', 'Referral Sent');
      }
    },
    [addToast, pushNotification]
  );

  // 5. Warm Referral Workflow: Step B - Accept or Reject with Reason
  const respondToReferral = useCallback(
    ({ caseId, referralId, decision, decisionReason, actorRole, actorName }) => {
      const now = new Date().toISOString();
      let targetStudentId = null;
      let referringTeam = null;
      let receivingTeam = actorRole;

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const targetRef = (c.referrals || []).find((r) => r.id === referralId);
          if (!targetRef || targetRef.status !== 'Pending') return c;

          targetStudentId = c.studentId;
          referringTeam = targetRef.fromTeam;
          receivingTeam = targetRef.toTeam;

          const updatedReferrals = c.referrals.map((r) =>
            r.id === referralId
              ? {
                  ...r,
                  status: decision,
                  decisionReason: (decisionReason || '').trim(),
                  decidedAt: now,
                }
              : r
          );

          let updatedTasks = c.tasks;
          let updatedCategories = c.categories;
          const deptMeta = CATEGORIES.find((cat) => cat.team === receivingTeam);
          let actorDisplayName = actorName || deptMeta?.defaultOwner || receivingTeam;
          let timelineTitle = `${receivingTeam} declined referral`;
          let timelineNote =
            (decisionReason || '').trim() ||
            `Referral declined by ${receivingTeam}.`;

          if (decision === 'Accepted') {
            const assignment = autoAssignEmployee(receivingTeam, prev);
            actorDisplayName = actorName || assignment.owner;
            const slaHours = deptMeta ? deptMeta.estimatedHours : 48;
            const newTask = {
              id: `${caseId}-task-${Date.now()}`,
              category: deptMeta?.id || receivingTeam,
              team: receivingTeam,
              owner: assignment.owner,
              ownerRole: assignment.ownerRole,
              status: 'Assigned',
              estimatedHours: slaHours,
              firstResponseHours: null,
              slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString(),
              escalated: false,
              lastUpdate: `Accepted warm referral from ${referringTeam}; auto-assigned to ${assignment.owner} (${assignment.ownerRole}).`,
              confidentialNotes: deptMeta?.isConfidential
                ? `Accepted warm referral from ${referringTeam}.`
                : undefined,
              updatedAt: now,
            };

            if (!updatedTasks.some((t) => t.team === receivingTeam)) {
              updatedTasks = [...updatedTasks, newTask];
            }
            if (!updatedCategories.includes(receivingTeam)) {
              updatedCategories = [...updatedCategories, receivingTeam];
            }
            timelineTitle = `${receivingTeam} accepted referral`;
            timelineNote =
              (decisionReason || '').trim() ||
              `Joined ${caseId} and auto-assigned to ${assignment.owner} (${assignment.ownerRole}) — no repeat story required.`;
          }

          const newOverall = computeOverallStatus(updatedTasks);

          return {
            ...c,
            categories: updatedCategories,
            tasks: updatedTasks,
            referrals: updatedReferrals,
            consentMap: decision === 'Accepted'
              ? { ...(c.consentMap || {}), [receivingTeam]: 'summary' }
              : c.consentMap,
            overallStatus: newOverall,
            resolvedAt: newOverall === 'Resolved' ? c.resolvedAt : null,
            updatedAt: now,
            estimatedResolutionText: computeEstimatedResolution(
              updatedCategories,
              c.priority || c.urgency,
              updatedTasks
            ),
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: receivingTeam,
                actorName: actorDisplayName,
                title: timelineTitle,
                note: timelineNote,
                status: decision === 'Accepted' ? 'Assigned' : c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      if (referringTeam) {
        pushNotification({
          audience: 'staff',
          targetTeam: referringTeam,
          caseId,
          message: `${receivingTeam} ${decision.toLowerCase()} your referral on ${caseId}.`,
        });
      }
      if (targetStudentId) {
        pushNotification({
          audience: 'student',
          studentId: targetStudentId,
          caseId,
          message:
            decision === 'Accepted'
              ? `${caseId}: ${receivingTeam} accepted your warm referral and joined your case.`
              : `${caseId}: Referral update from ${receivingTeam} (${decision}).`,
        });
      }

      addToast(
        `${receivingTeam} ${decision.toLowerCase()} referral on ${caseId}.`,
        decision === 'Accepted' ? 'success' : 'info',
        `Referral ${decision}`
      );
    },
    [addToast, pushNotification]
  );

  // 4. Shared Collaboration Workspace: Internal Messages & Mentions
  const addCollaborationMessage = useCallback(
    ({ caseId, text, mentions = [], authorTeam, authorName }) => {
      const clean = (text || '').trim();
      if (!clean) return;
      const now = new Date().toISOString();

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const msg = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            timestamp: now,
            authorTeam,
            authorName: authorName || authorTeam,
            mentions,
            text: clean,
          };
          return {
            ...c,
            updatedAt: now,
            collaborationMessages: [...(c.collaborationMessages || []), msg],
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: authorTeam,
                actorName: authorName || authorTeam,
                title:
                  mentions.length > 0
                    ? `Internal collaboration note mentioning ${mentions.join(', ')}`
                    : 'Internal collaboration note added',
                note: clean,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      mentions.forEach((team) => {
        pushNotification({
          audience: 'staff',
          targetTeam: team,
          caseId,
          message: `${authorTeam} mentioned @${team} on ${caseId}: "${clean.slice(0, 60)}"`,
        });
      });

      addToast(`Message posted to ${caseId} workspace.`, 'info', 'Team Note Posted');
    },
    [addToast, pushNotification]
  );

  // 4. Shared Action Items
  const addSharedActionItem = useCallback(
    ({ caseId, title, assignedTeam, createdBy }) => {
      const clean = (title || '').trim();
      if (!clean) return;
      const now = new Date().toISOString();

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const item = {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: clean,
            assignedTeam,
            completed: false,
            createdBy: createdBy || assignedTeam,
          };
          return {
            ...c,
            updatedAt: now,
            sharedActionItems: [...(c.sharedActionItems || []), item],
          };
        })
      );

      pushNotification({
        audience: 'staff',
        targetTeam: assignedTeam,
        caseId,
        message: `New shared action item on ${caseId} for ${assignedTeam}: "${clean}"`,
      });
      addToast(`Shared action item added for ${assignedTeam}.`, 'success', 'Action Item');
    },
    [addToast, pushNotification]
  );

  const toggleSharedActionItem = useCallback(({ caseId, itemId, actorRole }) => {
    const now = new Date().toISOString();
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        let toggledTitle = '';
        let nowDone = false;
        const updated = (c.sharedActionItems || []).map((item) => {
          if (item.id !== itemId) return item;
          toggledTitle = item.title;
          nowDone = !item.completed;
          return { ...item, completed: nowDone };
        });
        return {
          ...c,
          updatedAt: now,
          sharedActionItems: updated,
          timeline: toggledTitle
            ? [
                ...c.timeline,
                {
                  id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  timestamp: now,
                  actorTeam: actorRole,
                  actorName: actorRole,
                  title: nowDone ? 'Shared action item completed' : 'Shared action item reopened',
                  note: toggledTitle,
                  status: c.overallStatus,
                  isSensitiveCounselling: false,
                },
              ]
            : c.timeline,
        };
      })
    );
  }, []);

  // 7. Next Expected Update
  const updateNextExpectedUpdate = useCallback(
    ({ caseId, expectedBy, department, note, isDelayed, actorRole }) => {
      const now = new Date().toISOString();
      let targetStudentId = null;

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          targetStudentId = c.studentId;
          return {
            ...c,
            updatedAt: now,
            nextExpectedUpdate: {
              expectedBy,
              department,
              note: (note || '').trim() || `Update expected from ${department}.`,
              isDelayed: Boolean(isDelayed),
            },
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorRole,
                title: isDelayed
                  ? `Next update delayed — rescheduled to ${expectedBy}`
                  : `Next expected update set for ${expectedBy}`,
                note: `${department}: ${(note || '').trim() || 'Scheduled update.'}`,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      if (targetStudentId) {
        pushNotification({
          audience: 'student',
          studentId: targetStudentId,
          caseId,
          message: isDelayed
            ? `${caseId}: Update from ${department} is delayed; new expected date is ${expectedBy}.`
            : `${caseId}: Next update from ${department} expected by ${expectedBy}.`,
        });
      }
      addToast(`Next expected update saved for ${caseId}.`, 'info', 'Schedule Updated');
    },
    [addToast, pushNotification]
  );

  // 12. Case Escalation
  const escalateTask = useCallback(
    ({ caseId, taskId, reason, actorRole }) => {
      const now = new Date().toISOString();
      let taskTeam = '';
      let taskOwner = '';
      let coordTeam = '';
      let coordName = '';

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          coordTeam = c.coordinatorTeam || '';
          coordName = c.coordinator || '';

          const updatedTasks = c.tasks.map((t) => {
            if (t.id !== taskId) return t;
            taskTeam = t.team;
            taskOwner = t.owner;
            return {
              ...t,
              escalated: true,
              escalationReason:
                (reason || '').trim() ||
                `SLA response exceeded — escalated by ${actorRole}.`,
              updatedAt: now,
            };
          });

          return {
            ...c,
            updatedAt: now,
            tasks: updatedTasks,
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorRole,
                title: `Escalated ${taskTeam} task to Coordinator & Admin`,
                note:
                  (reason || '').trim() ||
                  `Task owned by ${taskOwner} escalated due to delay.`,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      if (taskTeam) {
        pushNotification({
          audience: 'staff',
          targetTeam: taskTeam,
          caseId,
          message: `ESCALATION on ${caseId}: ${taskOwner} (${taskTeam}) task flagged overdue.`,
        });
      }
      if (coordTeam && coordTeam !== taskTeam) {
        pushNotification({
          audience: 'staff',
          targetTeam: coordTeam,
          caseId,
          message: `Coordinator Alert (${coordName}): ${taskTeam} task escalated on ${caseId}.`,
        });
      }
      pushNotification({
        audience: 'admin',
        caseId,
        message: `Escalation raised on ${caseId} for ${taskTeam}.`,
      });
      addToast(`${caseId} (${taskTeam}) escalated to Coordinator & Admin.`, 'error', 'Case Escalated');
    },
    [addToast, pushNotification]
  );

  // 15. Follow-up Management
  const scheduleFollowUp = useCallback(
    ({ caseId, scheduledDate, assignedTeam, note, actorRole }) => {
      const now = new Date().toISOString();
      let targetStudentId = null;

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          targetStudentId = c.studentId;
          const fu = {
            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            scheduledDate,
            assignedTeam,
            note: (note || '').trim() || 'Scheduled post-support follow-up check-in.',
            status: 'Scheduled',
            outcome: '',
            createdBy: actorRole,
          };
          return {
            ...c,
            updatedAt: now,
            followUps: [...(c.followUps || []), fu],
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorRole,
                title: `Follow-up scheduled with ${assignedTeam} (${scheduledDate})`,
                note: fu.note,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      pushNotification({
        audience: 'staff',
        targetTeam: assignedTeam,
        caseId,
        message: `Follow-up scheduled for ${scheduledDate} on ${caseId}.`,
      });
      if (targetStudentId) {
        pushNotification({
          audience: 'student',
          studentId: targetStudentId,
          caseId,
          message: `${caseId}: Follow-up check-in scheduled with ${assignedTeam} on ${scheduledDate}.`,
        });
      }
      addToast(`Follow-up scheduled for ${scheduledDate}.`, 'success', 'Follow-Up Set');
    },
    [addToast, pushNotification]
  );

  const completeFollowUp = useCallback(
    ({ caseId, followUpId, outcome, actorRole }) => {
      const now = new Date().toISOString();
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          let summary = '';
          const updated = (c.followUps || []).map((f) => {
            if (f.id !== followUpId) return f;
            summary = `${f.assignedTeam} (${f.scheduledDate})`;
            return {
              ...f,
              status: 'Completed',
              outcome: (outcome || '').trim() || 'Student confirmed ongoing stability.',
            };
          });
          return {
            ...c,
            updatedAt: now,
            followUps: updated,
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorRole,
                title: `Follow-up completed — ${summary}`,
                note: (outcome || '').trim() || 'Follow-up completed.',
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );
      addToast('Follow-up outcome recorded.', 'success', 'Follow-Up Completed');
    },
    [addToast]
  );

  const reopenCaseForAssistance = useCallback(
    ({ caseId, reason, actorRole, actorName }) => {
      const now = new Date().toISOString();
      let coordTeam = '';

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          coordTeam = c.coordinatorTeam || c.tasks[0]?.team;
          const updatedTasks = c.tasks.map((t, idx) =>
            idx === 0 ? { ...t, status: 'In Progress', updatedAt: now } : t
          );
          return {
            ...c,
            overallStatus: 'In Progress',
            resolvedAt: null,
            updatedAt: now,
            tasks: updatedTasks,
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: actorName || actorRole,
                title: 'Case reopened for further assistance',
                note:
                  (reason || '').trim() ||
                  'Further support requested following resolution.',
                status: 'In Progress',
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      if (coordTeam) {
        pushNotification({
          audience: 'staff',
          targetTeam: coordTeam,
          caseId,
          message: `${caseId} reopened for further assistance: "${(reason || 'Follow-up requested').slice(0, 60)}"`,
        });
      }
      addToast(`${caseId} reopened for continued support.`, 'info', 'Case Reopened');
    },
    [addToast, pushNotification]
  );

  // 11. Student Feedback System
  const submitStudentFeedback = useCallback(
    ({ caseId, rating, addressed, comment }) => {
      const now = new Date().toISOString();
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          return {
            ...c,
            updatedAt: now,
            feedback: {
              rating,
              addressed,
              comment: (comment || '').trim(),
              submittedAt: now,
            },
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: 'Student',
                actorName: c.studentName,
                title: `Student submitted feedback (${rating}/5)`,
                note: `Concern addressed: ${addressed}${
                  comment ? ` — "${comment.trim()}"` : ''
                }`,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );
      addToast('Thank you! Your feedback has been recorded.', 'success', 'Feedback Saved');
    },
    [addToast]
  );

  const markNotificationsRead = useCallback((roleOrUserId, roleType = 'student') => {
    setNotifications((prev) =>
      prev.map((n) => {
        if (roleType === 'student' && n.audience === 'student' && n.studentId === roleOrUserId) {
          return { ...n, read: true };
        }
        if (roleType === 'coordinator' && n.audience === 'staff') {
          return { ...n, read: true };
        }
        if (roleType === 'staff' && n.audience === 'staff' && n.targetTeam === roleOrUserId) {
          return { ...n, read: true };
        }
        if (roleType === 'admin' && n.audience === 'admin') {
          return { ...n, read: true };
        }
        return n;
      })
    );
  }, []);

  // "While You Wait": 1-click Peer Mentor Bridge Connection (Innovation #1)
  const connectPeerMentorNow = useCallback(
    ({ caseId }) => {
      const now = new Date().toISOString();
      const teamName = 'Peer Mentorship & Wellbeing';
      const meta = CATEGORIES.find((c) => c.team === teamName);
      let connected = false;
      let assignedMentor = meta?.defaultOwner || 'Noah Alvarez';

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          if (c.tasks.some((t) => t.team === teamName)) return c;
          connected = true;
          const assignment = autoAssignEmployee(teamName, prev);
          assignedMentor = assignment.owner;
          const slaHours = meta?.estimatedHours || 16;

          const peerTask = {
            id: `${caseId}-peer-${Date.now()}`,
            category: teamName,
            team: teamName,
            owner: assignment.owner,
            ownerRole: assignment.ownerRole,
            status: 'Assigned',
            estimatedHours: slaHours,
            firstResponseHours: null,
            slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString(),
            escalated: false,
            lastUpdate: `While-you-wait peer bridge activated — ${assignment.owner} will reach out within 16 hours.`,
            updatedAt: now,
          };

          const updatedTasks = [...c.tasks, peerTask];
          const updatedCategories = c.categories.includes(teamName)
            ? c.categories
            : [...c.categories, teamName];

          return {
            ...c,
            categories: updatedCategories,
            tasks: updatedTasks,
            consentMap: { ...(c.consentMap || {}), [teamName]: 'summary' },
            overallStatus: computeOverallStatus(updatedTasks),
            updatedAt: now,
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: 'Student',
                actorName: c.studentName,
                title: 'Requested while-you-wait Peer Mentor check-in',
                note: `Connected ${assignedMentor} (${teamName}) for an interim check-in while specialist tasks proceed.`,
                status: 'Assigned',
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );

      if (connected) {
        pushNotification({
          audience: 'staff',
          targetTeam: teamName,
          caseId,
          message: `While-You-Wait Peer Bridge requested on ${caseId} (${assignedMentor}).`,
        });
        addToast(
          `${assignedMentor} (${teamName}) connected for an interim check-in.`,
          'success',
          'Peer Mentor Connected'
        );
      }
    },
    [addToast, pushNotification]
  );

  // Student Consent Panel (Innovation #3)
  const updateStudentConsent = useCallback(
    ({ caseId, team, level }) => {
      const now = new Date().toISOString();
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          return {
            ...c,
            updatedAt: now,
            consentMap: { ...(c.consentMap || {}), [team]: level },
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: 'Student',
                actorName: c.studentName,
                title: `Updated visibility consent for ${team}`,
                note: `Student set ${team} story visibility to "${
                  level === 'full' ? 'Full Story' : 'Summary Only'
                }".`,
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );
      addToast(
        `${team} visibility set to ${level === 'full' ? 'Full Story' : 'Summary Only'}.`,
        'info',
        'Consent Updated'
      );
    },
    [addToast]
  );

  // Human-Confirmed AI Case Handoff Summary (Innovation #2)
  const saveAiSummary = useCallback(
    ({ caseId, summaryText, actorRole, confirmedBy }) => {
      const clean = (summaryText || '').trim();
      if (!clean) return;
      const now = new Date().toISOString();
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          return {
            ...c,
            updatedAt: now,
            aiSummary: {
              text: clean,
              confirmed: true,
              confirmedBy: confirmedBy || actorRole,
              confirmedAt: now,
            },
            timeline: [
              ...c.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: now,
                actorTeam: actorRole,
                actorName: confirmedBy || actorRole,
                title: 'Confirmed AI handoff summary',
                note: 'Staff reviewed and confirmed shared cross-department handoff summary.',
                status: c.overallStatus,
                isSensitiveCounselling: false,
              },
            ],
          };
        })
      );
      addToast(`AI handoff summary confirmed for ${caseId}.`, 'success', 'Summary Saved');
    },
    [addToast]
  );

  // Dismiss Smart Referral Suggestion (Innovation #5)
  const dismissSmartSuggestion = useCallback(({ caseId, team }) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const existing = c.dismissedSuggestions || [];
        if (existing.includes(team)) return c;
        return { ...c, dismissedSuggestions: [...existing, team] };
      })
    );
  }, []);

  // Guided end-to-end local process demo.
  const startProcessDemo = useCallback(() => {
    try { localStorage.removeItem('uniconnect_draft_STU-2026-104'); } catch { /* ignore */ }
    setCases(INITIAL_CASES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCurrentUser({
      id: 'STU-2026-104',
      name: 'Maya Lin',
      program: 'B.Sc. Computer Science',
    });
    setActiveRole('Student');
    setProcessDemoActive(true);
    setProcessDemoStage(1);
    setProcessDemoCaseId(null);
    addToast('Guided process demo reset as Maya Lin.', 'info', 'Demo Ready');
  }, [addToast]);

  const stopProcessDemo = useCallback(() => {
    setProcessDemoActive(false);
    setProcessDemoStage(1);
    setProcessDemoCaseId(null);
    setActiveRole('Student');
  }, []);

  const resetDemoData = useCallback(() => {
    setCases(INITIAL_CASES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCurrentUser(null);
    setActiveRole('Student');
    setProcessDemoActive(false);
    setProcessDemoStage(1);
    setProcessDemoCaseId(null);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.setItem(STORAGE_KEYS.CASES, JSON.stringify(INITIAL_CASES));
    localStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(INITIAL_NOTIFICATIONS)
    );
    addToast('Demo data restored to initial state.', 'info', 'Reset Complete');
  }, [addToast]);

  const studentCases = useMemo(
    () => (currentUser ? cases.filter((c) => c.studentId === currentUser.id) : []),
    [cases, currentUser]
  );

  const studentNotifications = useMemo(
    () =>
      currentUser
        ? notifications.filter(
            (n) => n.audience === 'student' && n.studentId === currentUser.id
          )
        : [],
    [notifications, currentUser]
  );

  const activeNotifications = useMemo(() => {
    if (activeRole === 'Student') return studentNotifications;
    if (activeRole === 'Admin') {
      return notifications.filter((n) => n.audience === 'admin');
    }
    if (activeRole === COORDINATOR_ROLE) {
      return notifications.filter((n) => n.audience === 'staff');
    }
    return notifications.filter(
      (n) => n.audience === 'staff' && n.targetTeam === activeRole
    );
  }, [activeRole, notifications, studentNotifications]);

  const value = {
    currentUser,
    activeRole,
    cases,
    studentCases,
    notifications,
    studentNotifications,
    activeNotifications,
    toasts,
    processDemoActive,
    processDemoStage,
    setProcessDemoStage,
    processDemoCaseId,
    setProcessDemoCaseId,
    startProcessDemo,
    stopProcessDemo,
    signInStudent,
    signOut,
    switchRole,
    submitConcern,
    updateCasePriority,
    updateDepartmentTask,
    logSensitiveAccess,
    connectPeerMentorNow,
    updateStudentConsent,
    saveAiSummary,
    dismissSmartSuggestion,
    initiateReferral,
    respondToReferral,
    addCollaborationMessage,
    addSharedActionItem,
    toggleSharedActionItem,
    updateNextExpectedUpdate,
    escalateTask,
    scheduleFollowUp,
    completeFollowUp,
    reopenCaseForAssistance,
    submitStudentFeedback,
    markNotificationsRead,
    dismissToast,
    addToast,
    resetDemoData,
  };

  return (
    <UniConnectContext.Provider value={value}>
      {children}
    </UniConnectContext.Provider>
  );
}

export function useUniConnect() {
  const ctx = useContext(UniConnectContext);
  if (!ctx) {
    throw new Error('useUniConnect must be used inside UniConnectProvider');
  }
  return ctx;
}
