import type { PartnerErrorBody, PartnerErrorCode } from '@base/shared-types';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { LoginRefusedError } from './login.mts';
import { PartnerError } from './partnerContext.mts';

const STATUSES: Record<PartnerErrorCode, number> = {
  'invalid-request': 400,
  'not-signed-in': 401,
  'account-required': 403,
  blocked: 403,
  'not-found': 404,
  'deletion-in-progress': 409,
  'server-error': 500,
};

/** What Fastify refuses by itself, such as broken JSON or a body that is too long. */
const isRefusedByFastify = ({ code, statusCode = 500 }: FastifyError): boolean =>
  `${code}`.startsWith('FST_') && statusCode < 500;

const toPartnerError = (error: FastifyError | PartnerError): PartnerError => {
  if (error instanceof PartnerError) {
    return error;
  }

  if (isRefusedByFastify(error)) {
    return new PartnerError('invalid-request', 'The request cannot be read');
  }

  return new PartnerError('server-error', 'Something went wrong');
};

export const answerWithError = (
  error: FastifyError | PartnerError,
  request: FastifyRequest,
  reply: FastifyReply,
): void => {
  const { code, message } = toPartnerError(error);

  if (error instanceof LoginRefusedError) {
    request.log.info({ reason: error.reason }, 'Login refused');
  }

  if (code === 'server-error') {
    request.log.error({ err: error }, 'Request failed');
  }

  const body: PartnerErrorBody = { error: { code, message } };
  void reply.status(STATUSES[code]).send(body);
};
