import { findDocumentsOfUser } from '../../support/storedDocuments';

interface StoredStep {
  id: string;
  journeyId: string;
  content: string;
  hashtags: string[];
  moment: 'up' | 'down' | null;
  isMilestone: boolean;
  linkUrl?: string;
  inspiredFromPostId?: string;
  inspiredBy?: { stepId: string; authorUsername: string; excerpt: string };
  mediaFiles: { originalUrl: string; uploadedGCSKey: string }[];
}

export const readStepsOfUser = async (userId: string): Promise<StoredStep[]> => {
  const documents = await findDocumentsOfUser('posts', userId);
  return documents.map(({ data }) => data as unknown as StoredStep);
};
