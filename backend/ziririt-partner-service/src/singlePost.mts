import type { PartnerPost } from '@base/shared-types';
import { getBlockRefs } from './blocks.mts';
import {
  assertVisiblePost,
  createNoPostError,
  getPostRef,
  type PartnerContext,
} from './partnerContext.mts';
import { toPartnerPosts } from './partnerPosts.mts';

/** Throws 'not-found' for every post that the list leaves out, also because of a block. */
export const getPost = async (ctx: PartnerContext, postId: string): Promise<PartnerPost> => {
  const post = await getPostRef(ctx, postId).get();
  assertVisiblePost(ctx.learner, post);
  const blocks = await ctx.db.getAll(...getBlockRefs(ctx, post.get('userId')));

  if (blocks.some((block) => block.exists)) {
    throw createNoPostError();
  }

  const [partnerPost] = await toPartnerPosts(ctx, [post.data()!]);
  return partnerPost;
};
