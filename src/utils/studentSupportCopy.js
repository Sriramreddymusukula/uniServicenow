export const STUDENT_CATEGORY_COPY = {
  'Academic Advising': {
    label: 'I am falling behind in class',
    description: 'Study plans, course load, or help catching up.',
  },
  'Exams & Deferrals': {
    label: 'An exam or deadline feels difficult',
    description: 'Ask about exam changes or extra time during a difficult period.',
  },
  'Career & Placement': {
    label: 'Work or placement is adding pressure',
    description: 'Placement timing, internship concerns, or work-study support.',
  },
  'Financial Aid & Bursaries': {
    label: 'I need help with study or living costs',
    description: 'Ask about hardship grants, bursaries, or scholarships.',
  },
  'Tuition & Billing': {
    label: 'I am worried about paying my fees',
    description: 'Payment plans, fee holds, or billing questions.',
  },
  'Mental Health & Counselling': {
    label: 'Stress or anxiety is getting hard to manage',
    description: 'Confidential counselling support for stress, anxiety, or burnout.',
  },
  'Campus Health Clinic': {
    label: 'My health is affecting my studies',
    description: 'Health questions, sleep or fatigue concerns, and documentation.',
  },
  'Peer Mentorship & Wellbeing': {
    label: 'I would like someone to talk to',
    description: 'A peer check-in or connection with student wellbeing groups.',
  },
  'Disability & Accessibility': {
    label: 'I need changes to help me study',
    description: 'Accessibility support, learning adjustments, or exam arrangements.',
  },
  'Residence & Housing': {
    label: 'I am worried about where I am living',
    description: 'Housing questions, room changes, or urgent accommodation support.',
  },
  'International Student Office': {
    label: 'I need help with visa or travel concerns',
    description: 'Visa questions, payment delays, or study-load guidance.',
  },
  'Safeguarding & Crisis': {
    label: 'I do not feel safe or need urgent help',
    description: 'Urgent safety planning and immediate human support.',
  },
};

export const STUDENT_GROUP_COPY = {
  academic: {
    title: 'Study, exams, and future plans',
    subtitle: 'If classes, deadlines, or placements are becoming difficult.',
  },
  financial: {
    title: 'Fees and money worries',
    subtitle: 'If paying for study or everyday costs is weighing on you.',
  },
  wellbeing: {
    title: 'Stress, health, and wellbeing',
    subtitle: 'If you would like emotional, peer, or health support.',
  },
  campus: {
    title: 'Housing, access, and feeling safe',
    subtitle: 'If something outside class is making study harder.',
  },
};

export function getStudentNeedLabel(team) {
  return STUDENT_CATEGORY_COPY[team]?.label || team;
}

export function getStudentNeedDescription(team) {
  return STUDENT_CATEGORY_COPY[team]?.description || 'A campus support team can talk through available options.';
}
