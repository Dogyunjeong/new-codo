import { REPORT_REASONS, type ReportReason } from '@base/shared-types';
import { isPossibleDocumentId } from './partnerContext.mts';
import { readFields, readOneOf, refuse } from './requestFields.mts';

// The short ones. The others are in shareRequest.mts and listRequest.mts.

export const readReportReason = (body: unknown): ReportReason => {
  const { reason } = readFields(body, 'The body', ['reason']);

  return readOneOf(reason, 'reason', REPORT_REASONS);
};

/** An id from the address. */
export const readId = (params: unknown, name: 'postId' | 'userId'): string => {
  const id = (params as Record<string, unknown>)[name];

  return isPossibleDocumentId(id) ? id : refuse(`${name} is not a valid id`);
};
