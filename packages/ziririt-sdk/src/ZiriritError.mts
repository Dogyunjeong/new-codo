import type { PartnerErrorCode } from '@base/shared-types';

/** What Ziririt answered, or why there was no answer. */
export type ZiriritErrorCode = PartnerErrorCode | 'network' | 'timeout';

/** The only error the SDK throws. It never carries the login token. */
export class ZiriritError extends Error {
  readonly code: ZiriritErrorCode;
  /** The HTTP status, or null when Ziririt did not answer or was not asked. */
  readonly status: number | null;
  /** True when the same call can work later without anyone changing anything. */
  readonly isRetryable: boolean;

  constructor(code: ZiriritErrorCode, message: string, status: number | null = null) {
    super(message);
    this.name = 'ZiriritError';
    this.code = code;
    this.status = status;
    this.isRetryable = isRetryable(code, status);
  }
}

const isRetryable = (code: ZiriritErrorCode, status: number | null): boolean => {
  switch (code) {
    case 'network':
    case 'timeout':
    case 'deletion-in-progress':
      return true;
    case 'server-error':
      // Any answer that is not from the contract is a 'server-error' too. Of those, a
      // plain 4xx stays the same the next time; "too slow" and "too many" do not.
      return status === null || status < 400 || status >= 500 || status === 408 || status === 429;
    default:
      return false;
  }
};
