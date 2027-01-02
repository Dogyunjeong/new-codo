import { journeys } from '../data/journeys.mjs';
import { findByKey } from '../findByKey.mjs';
import { describeSeedPhotoFile } from '../photos/seedPhotoFiles.mjs';
import { toSeedId } from '../seedIds.mjs';
import { buildInspiration } from './inspirationFields.mjs';

const toMediaFile = (userId, photoKey) => {
  const { storagePath, downloadUrl } = describeSeedPhotoFile(userId, photoKey);
  return {
    type: 'image',
    originalUrl: downloadUrl,
    gcsUrl: downloadUrl,
    uploadedGCSKey: storagePath,
  };
};

export const buildPost = (step, dates) => {
  const journey = findByKey(journeys, step.journey);
  const userId = toSeedId(journey.owner);
  const createdAt = dates.stepDate(step);
  const isStepPrivate = step.isPrivate ?? false;

  return {
    path: `posts/${toSeedId(step.key)}`,
    data: {
      id: toSeedId(step.key),
      userId,
      journeyId: toSeedId(journey.key),
      journeyTitle: journey.title,
      journeyCategory: journey.category,
      journeyCommunity: journey.community ?? null,
      isPrivate: isStepPrivate || (journey.isPrivate ?? false),
      isStepPrivate,
      content: step.content,
      mediaFiles: (step.photos ?? []).map((photoKey) => toMediaFile(userId, photoKey)),
      hashtags: step.hashtags,
      isMilestone: step.isMilestone ?? false,
      moment: step.moment ?? null,
      linkUrl: step.linkUrl,
      ...buildInspiration(step),
      happenedAt: dates.stepHappenedDate(step),
      createdAt,
      updatedAt: createdAt,
    },
  };
};
