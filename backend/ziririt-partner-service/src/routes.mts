import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Firestore } from 'firebase-admin/firestore';
import { blockPerson, listBlocks, unblockPerson } from './blocks.mts';
import { deleteLearner, deletePost } from './deletion.mts';
import { readListRequest } from './listRequest.mts';
import { logAnswer } from './logging.mts';
import type { IdentifyLearner } from './login.mts';
import type { PartnerContext } from './partnerContext.mts';
import { listPosts } from './postList.mts';
import { addReaction, removeReaction } from './reactions.mts';
import { reportPost } from './reports.mts';
import { readId, readReportReason } from './requests.mts';
import { readShareRequest } from './shareRequest.mts';
import { sharePost } from './sharing.mts';
import { getPost } from './singlePost.mts';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set before any route of this file runs. */
    partner: PartnerContext;
  }
}

export interface PartnerRouteOptions {
  db: Firestore;
  identifyLearner: IdentifyLearner;
}

/** The SDK takes any other status than the one of the contract for an error. */
const sendNothing = (reply: FastifyReply): FastifyReply => reply.status(204).send();

/** The calls of packages/shared-types/src/partners/PartnerApi.type.mts. */
export const partnerRoutes = async (
  app: FastifyInstance,
  { db, identifyLearner }: PartnerRouteOptions,
): Promise<void> => {
  app.decorateRequest('partner');
  app.addHook('onRequest', async (request) => {
    request.partner = { db, learner: await identifyLearner(request.headers.authorization) };
  });
  app.addHook('onResponse', logAnswer);

  app.post('/posts', async ({ partner, body }) => sharePost(partner, readShareRequest(body)));

  app.get('/posts', async ({ partner, query }) =>
    listPosts(partner, readListRequest(query, partner.learner)),
  );

  app.get('/posts/:postId', async ({ partner, params }) =>
    getPost(partner, readId(params, 'postId')),
  );

  app.delete('/posts/:postId', async ({ partner, params }, reply) => {
    await deletePost(partner, readId(params, 'postId'));
    return sendNothing(reply);
  });

  app.put('/posts/:postId/reaction', async ({ partner, params }) =>
    addReaction(partner, readId(params, 'postId')),
  );

  app.delete('/posts/:postId/reaction', async ({ partner, params }) =>
    removeReaction(partner, readId(params, 'postId')),
  );

  app.put('/posts/:postId/report', async ({ partner, params, body }, reply) => {
    await reportPost(partner, readId(params, 'postId'), readReportReason(body));
    return sendNothing(reply);
  });

  app.get('/blocks', async ({ partner }) => listBlocks(partner));

  app.put('/blocks/:userId', async ({ partner, params }, reply) => {
    await blockPerson(partner, readId(params, 'userId'));
    return sendNothing(reply);
  });

  app.delete('/blocks/:userId', async ({ partner, params }, reply) => {
    await unblockPerson(partner, readId(params, 'userId'));
    return sendNothing(reply);
  });

  app.delete('/me', async ({ partner }, reply) => {
    await deleteLearner(partner);
    return sendNothing(reply);
  });
};
