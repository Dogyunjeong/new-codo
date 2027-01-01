import { PARTNER_API_PREFIX } from '@base/shared-types';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { answerWithError } from './errorAnswers.mts';
import { PartnerError } from './partnerContext.mts';
import { partnerRoutes, type PartnerRouteOptions } from './routes.mts';

/** Room for the longest texts and data, also when every character is escaped. */
const MAX_BODY_BYTES = 20 * 1024;

/**
 * To send a request in, checked every half a minute. How long the answer takes does not count.
 * Node swaps it with its limit for the headers, also a minute, when it is the shorter one.
 */
const MAX_REQUEST_MILLISECONDS = 60_000;

interface AppOptions extends PartnerRouteOptions {
  logger?: FastifyServerOptions['logger'];
}

/** The server, not listening yet. */
export const buildApp = ({ logger = false, ...routeOptions }: AppOptions): FastifyInstance => {
  const app = Fastify({
    logger,
    // Its lines hold addresses of people and of what they look at. See logging.mts.
    disableRequestLogging: true,
    bodyLimit: MAX_BODY_BYTES,
    requestTimeout: MAX_REQUEST_MILLISECONDS,
    frameworkErrors: answerWithError,
  });

  app.setErrorHandler(answerWithError);
  app.setNotFoundHandler(async () => {
    throw new PartnerError('not-found', 'There is nothing at this address');
  });

  // Some phones send a zero byte where there is no body, and do not say what it is.
  app.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, _body, done) => done(null));

  app.get('/health', async () => ({ status: 'healthy' }));
  app.register(partnerRoutes, { ...routeOptions, prefix: PARTNER_API_PREFIX });

  return app;
};
