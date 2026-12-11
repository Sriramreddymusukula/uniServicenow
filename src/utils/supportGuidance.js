import { STUDENT_CATEGORY_COPY, getStudentNeedLabel } from './studentSupportCopy';

/**
 * Offers deterministic, optional campus support based on the student's own
 * selections and wording. These are suggestions only, not an assessment.
 */
export function getSupportGuidance(selectedCategories = [], description = '') {
  const selected = new Set(selectedCategories);
  const text = description.toLowerCase();
  const recommendations = [];
  const add = (team, reason) => {
    if (selected.has(team) || recommendations.some((item) => item.team === team)) return;
    recommendations.push({
      team,
      label: getStudentNeedLabel(team),
      option: STUDENT_CATEGORY_COPY[team]?.description || 'A campus support team can talk through available options.',
      reason,
      sensitive: team === 'Mental Health & Counselling' || team === 'Campus Health Clinic' || team === 'Safeguarding & Crisis',
    });
  };

  const feeConcern =
    selected.has('Tuition & Billing') ||
    selected.has('Financial Aid & Bursaries') ||
    /fee|tuition|bill|payment|bursary|rent|money|afford|financial/.test(text);
  const academicConcern =
    selected.has('Academic Advising') ||
    selected.has('Exams & Deferrals') ||
    /exam|marks|grade|assignment|deadline|midterm|coursework|falling behind/.test(text);
  const stressConcern =
    /stress|sleep|insomnia|anxiety|burnout|overwhelm|tired|worried|panic/.test(text);

  if (feeConcern) {
    add('Tuition & Billing', 'A billing conversation may help clarify payment-plan or fee-hold options.');
    add('Financial Aid & Bursaries', 'Financial Aid can explain whether a bursary, grant, or scholarship may fit.');
  }
  if (academicConcern) {
    add('Academic Advising', 'An advisor can talk through a study plan, course load, or extension options.');
    if (/exam|test|midterm|final/.test(text)) {
      add('Exams & Deferrals', 'The exams team can explain whether a schedule change or consideration process is available.');
    }
  }
  if (stressConcern) {
    add('Mental Health & Counselling', 'If you want, a confidential conversation about stress or sleep may be available.');
    add('Peer Mentorship & Wellbeing', 'A peer check-in is another optional way to talk with someone.');
  }

  return recommendations;
}
