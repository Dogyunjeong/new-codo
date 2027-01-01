import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * An error without its message: that can hold what a person wrote or who they are, and an
 * error about a token even carries the contents of the token.
 */
const toLoggedError = ({ name, code, stack = '' }: Error & { code?: unknown }) => ({
  type: name,
  code,
  message: '(left out)',
  stack: stack
    .split('\n')
    .filter((line) => line.startsWith('    at '))
    .join('\n'),
});

export const loggerOptions = {
  level: 'info',
  serializers: { err: toLoggedError },
};

/** One line for each request. Names the route and not the address, which holds ids. */
export const logAnswer = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
  request.log.info(
    {
      method: request.method,
      route: request.routeOptions.url,
      status: reply.statusCode,
      milliseconds: Math.round(reply.elapsedTime),
    },
    'Request answered',
  );
};
