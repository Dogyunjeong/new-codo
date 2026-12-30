import { journeys } from './data/journeys.mjs';
import { people } from './data/people.mjs';
import { comments, follows, savedSteps } from './data/social.mjs';
import { steps } from './data/steps.mjs';
import { buildFollow } from './documents/followDocuments.mjs';
import { buildJourney } from './documents/journeyDocuments.mjs';
import { buildPost } from './documents/postDocuments.mjs';
import { buildComment, buildLikes, buildSavedStep } from './documents/reactionDocuments.mjs';
import { buildAccount, buildUser, buildUsername } from './documents/userDocuments.mjs';
import { createDateReader } from './seedDates.mjs';

/**
 * Turns the seed data into Firestore documents, each { path, data }. Counts are
 * left out here: writeSeedDocuments.mjs counts the documents that really exist.
 */
export const buildSeedDocuments = (now) => {
  const dates = createDateReader(now);

  return {
    users: people.map((person) => buildUser(person, dates)),
    usernames: people.map((person) => buildUsername(person, dates)),
    accounts: people.map((person) => buildAccount(person, dates)),
    journeys: journeys.map((journey) => buildJourney(journey, dates)),
    posts: steps.map((step) => buildPost(step, dates)),
    likes: steps.flatMap((step) => buildLikes(step, dates)),
    comments: comments.map((comment) => buildComment(comment, dates)),
    follows: follows.map((follow) => buildFollow(follow, dates)),
    savedSteps: savedSteps.map((savedStep) => buildSavedStep(savedStep, dates)),
  };
};
