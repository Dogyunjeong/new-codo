import { toLowerForSearch } from '../../shared/text.mjs';
import { describeSeedPhotoFile } from '../photos/seedPhotoFiles.mjs';
import { toSeedId } from '../seedIds.mjs';

export const getAvatarUrl = (person) =>
  describeSeedPhotoFile(toSeedId(person.key), 'avatar').downloadUrl;

export const buildUser = (person, dates) => {
  const createdAt = dates.daysBeforeNow(person.joinedDaysAgo);
  return {
    path: `users/${toSeedId(person.key)}`,
    data: {
      id: toSeedId(person.key),
      username: person.username,
      isUsernameChosen: true,
      displayName: person.displayName,
      displayNameLower: toLowerForSearch(person.displayName),
      bio: person.bio,
      avatarUrl: getAvatarUrl(person),
      interests: person.interests,
      isPrivate: false,
      createdAt,
      updatedAt: createdAt,
    },
  };
};

export const buildUsername = (person, dates) => ({
  path: `usernames/${person.username}`,
  data: {
    userId: toSeedId(person.key),
    createdAt: dates.daysBeforeNow(person.joinedDaysAgo),
  },
});

export const buildAccount = (person, dates) => ({
  path: `users/${toSeedId(person.key)}/private/account`,
  data: { email: person.email, updatedAt: dates.daysBeforeNow(person.joinedDaysAgo) },
});
