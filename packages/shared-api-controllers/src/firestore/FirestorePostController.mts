import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit as fsLimit,
  runTransaction,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import type { ProgressPost, Comment, Like, CreateCommentRequest } from './types.mts';
import { MutationResult, PostType, FileTypes } from './types.mts';

const RECENT_LIMIT = 50;

interface MediaUploadInput {
  uri: string;
  type?: FileTypes.MediaType;
  fileName?: string;
  contentType?: string;
}

/**
 * Firestore-backed post/interaction/media controller.
 * Mirrors the HTTP `PostController` method surface, typed with shared-types.
 *
 * Layout:
 *  - posts/{postId}
 *  - posts/{postId}/comments/{commentId}
 *  - posts/{postId}/likes/{uid}
 */
export class FirestorePostController extends FirestoreBaseController {
  // ----- Posts -----
  public getRecentPosts = async (): Promise<ProgressPost[]> => {
    const q = query(
      collection(this.ctx.db, 'posts'),
      orderBy('createdAt', 'desc'),
      fsLimit(RECENT_LIMIT),
    );
    return this.runPostQuery(q);
  };

  public getUserPosts = async (userId: string): Promise<ProgressPost[]> => {
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );
    return this.runPostQuery(q);
  };

  public getJourneyPosts = async (journeyId: string): Promise<ProgressPost[]> => {
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('journeyId', '==', journeyId),
      orderBy('createdAt', 'desc'),
    );
    return this.runPostQuery(q);
  };

  public getPost = async (postId: string): Promise<{ post: ProgressPost | null }> => {
    const snap = await getDoc(doc(this.ctx.db, 'posts', postId));
    return { post: snapshotToEntity<ProgressPost>(snap) };
  };

  public searchPostsByHashtag = async (hashtag: string): Promise<ProgressPost[]> => {
    const tag = hashtag.startsWith('#') ? hashtag : `#${hashtag}`;
    const q = query(
      collection(this.ctx.db, 'posts'),
      where('hashtags', 'array-contains', tag),
      orderBy('createdAt', 'desc'),
    );
    return this.runPostQuery(q);
  };

  public createPost = async (
    postData: Partial<ProgressPost> & { userId?: string },
  ): Promise<{ post: ProgressPost }> => {
    const uid = postData.userId || requireUid(this.ctx);
    const ref = doc(collection(this.ctx.db, 'posts'));
    const now = new Date();

    const post: ProgressPost = {
      id: ref.id,
      userId: uid,
      journeyId: postData.journeyId ?? '',
      content: postData.content ?? '',
      mediaFiles: postData.mediaFiles ?? [],
      hashtags: postData.hashtags ?? [],
      isMilestone: postData.isMilestone ?? false,
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(this.ctx.db, async (tx) => {
      tx.set(ref, { ...post, likesCount: 0, commentsCount: 0 });
      tx.update(doc(this.ctx.db, 'users', uid), { stepsCount: increment(1) });
    });

    return { post };
  };

  public updatePost = async (
    postId: string,
    postData: Partial<ProgressPost>,
  ): Promise<{ post: ProgressPost | null }> => {
    await updateDoc(doc(this.ctx.db, 'posts', postId), { ...postData, updatedAt: new Date() });
    return this.getPost(postId);
  };

  public deletePost = async (postId: string): Promise<MutationResult> => {
    const ref = doc(this.ctx.db, 'posts', postId);

    await runTransaction(this.ctx.db, async (tx) => {
      const snap = await tx.get(ref);

      if (!snap.exists()) {
        return;
      }

      const ownerId = snap.data().userId as string;
      tx.delete(ref);
      tx.update(doc(this.ctx.db, 'users', ownerId), { stepsCount: increment(-1) });
    });

    return { success: true };
  };

  // ----- Media (Firebase Storage) -----
  public uploadMedia = async (mediaData: MediaUploadInput): Promise<FileTypes.UploadedMediaFile> => {
    const uid = requireUid(this.ctx);
    const key = `media/${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}-${mediaData.fileName ?? 'file'}`;
    const objectRef = storageRef(this.ctx.storage, key);

    const response = await fetch(mediaData.uri);
    const blob = await response.blob();
    await uploadBytes(objectRef, blob, { contentType: mediaData.contentType });
    const downloadUrl = await getDownloadURL(objectRef);

    return {
      type: mediaData.type ?? FileTypes.MediaType.IMAGE,
      originalUrl: downloadUrl,
      gcsUrl: downloadUrl,
      uploadedGCSKey: key,
    };
  };

  public getMedia = async (_mediaId: string): Promise<null> => null;

  public deleteMedia = async (mediaKey: string): Promise<MutationResult> => {
    await deleteObject(storageRef(this.ctx.storage, mediaKey));
    return { success: true };
  };

  // ----- Comments -----
  public getPostComments = async (
    postId: string,
  ): Promise<{ items: Comment[]; comments: Comment[] }> => {
    const q = query(
      collection(this.ctx.db, 'posts', postId, 'comments'),
      orderBy('createdAt', 'asc'),
    );
    const snap = await getDocs(q);
    const items = snapshotsToEntities<Comment>(snap);
    return { items, comments: items };
  };

  public addComment = async (
    postId: string,
    commentData: CreateCommentRequest,
  ): Promise<{ comment: Comment }> => {
    const uid = requireUid(this.ctx);
    const ref = doc(collection(this.ctx.db, 'posts', postId, 'comments'));
    const now = new Date();

    const comment: Comment = {
      id: ref.id,
      userId: uid,
      postId,
      postType: commentData.postType ?? PostType.PROGRESS_POST,
      content: commentData.content,
      mediaFiles: commentData.mediaFiles ?? [],
      hashtags: commentData.hashtags ?? [],
      parentCommentId: commentData.parentCommentId,
      createdAt: now,
      updatedAt: now,
    };

    const batch = writeBatch(this.ctx.db);
    batch.set(ref, comment);
    batch.update(doc(this.ctx.db, 'posts', postId), { commentsCount: increment(1) });
    await batch.commit();

    return { comment };
  };

  public deleteComment = async (postId: string, commentId: string): Promise<MutationResult> => {
    // Delete only the caller's own comment and decrement by 1. Replies authored
    // by other users cannot be deleted by this user (security rules forbid it),
    // so we intentionally do NOT cascade — that would reject the whole batch.
    // Any replies remain in place and stay counted.
    const batch = writeBatch(this.ctx.db);
    batch.delete(doc(this.ctx.db, 'posts', postId, 'comments', commentId));
    batch.update(doc(this.ctx.db, 'posts', postId), { commentsCount: increment(-1) });
    await batch.commit();

    return { success: true };
  };

  // ----- Likes -----
  public getPostLikes = async (postId: string): Promise<{ items: Like[]; likes: Like[] }> => {
    const snap = await getDocs(collection(this.ctx.db, 'posts', postId, 'likes'));
    const items = snapshotsToEntities<Like>(snap);
    return { items, likes: items };
  };

  public getUserLikes = async (userId: string): Promise<Like[]> => {
    // Likes live in the `posts/{postId}/likes` subcollection — query across all of them.
    const q = query(collectionGroup(this.ctx.db, 'likes'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snapshotsToEntities<Like>(snap);
  };

  public likePost = async (postId: string, userId: string): Promise<{ post: ProgressPost | null }> => {
    const likeRef = doc(this.ctx.db, 'posts', postId, 'likes', userId);

    await runTransaction(this.ctx.db, async (tx) => {
      const existing = await tx.get(likeRef);

      if (existing.exists()) {
        return;
      }

      tx.set(likeRef, {
        userId,
        postId,
        postType: PostType.PROGRESS_POST,
        createdAt: new Date(),
      });
      tx.update(doc(this.ctx.db, 'posts', postId), { likesCount: increment(1) });
    });

    return this.getPost(postId);
  };

  public unlikePost = async (
    postId: string,
    userId: string,
  ): Promise<{ post: ProgressPost | null }> => {
    const likeRef = doc(this.ctx.db, 'posts', postId, 'likes', userId);

    await runTransaction(this.ctx.db, async (tx) => {
      const existing = await tx.get(likeRef);

      if (!existing.exists()) {
        return;
      }

      tx.delete(likeRef);
      tx.update(doc(this.ctx.db, 'posts', postId), { likesCount: increment(-1) });
    });

    return this.getPost(postId);
  };

  private runPostQuery = async (q: ReturnType<typeof query>): Promise<ProgressPost[]> => {
    const snap = await getDocs(q);
    return snapshotsToEntities<ProgressPost>(snap);
  };
}

export default FirestorePostController;
