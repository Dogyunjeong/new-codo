/** Why someone reports a step. Also enforced in firestore.rules. */
export const REPORT_REASONS = [
  'spam',
  'bullying',
  'nudity',
  'violence',
  'selfHarm',
  'other',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/** A report of one step by one person, stored as reports/{reporterId}_{stepId}. */
export interface StepReport {
  id: string;
  reporterId: string;
  stepId: string;
  reportedUserId: string;
  reason: ReportReason;
  createdAt: Date;
}
