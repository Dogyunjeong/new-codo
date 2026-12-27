// Fills the local Firebase emulators with people, journeys and steps to look at.
// Safe to run again: it restores its own documents and leaves all others alone.
//
//   node scripts/firestore/seed.mjs
import { assertSeedUsernamesAreFree } from './seed/assertSeedUsernamesAreFree.mjs';
import { buildSeedDocuments } from './seed/buildSeedDocuments.mjs';
import { people, SEED_PASSWORD } from './seed/data/people.mjs';
import { deleteStaleSeedDocuments } from './seed/deleteStaleSeedDocuments.mjs';
import { uploadSeedPhotos } from './seed/photos/uploadSeedPhotos.mjs';
import { saveSeedSignIns } from './seed/saveSeedSignIns.mjs';
import { writeSeedDocuments } from './seed/writeSeedDocuments.mjs';
import { connectToEmulators } from './shared/emulatorConnection.mjs';

const describeSeed = (documents) => {
  const totals = Object.entries(documents)
    .map(([name, { length }]) => `${name} ${length}`)
    .join(', ');
  const accounts = people.map(({ email, displayName }) => `  ${email}  ${displayName}`).join('\n');
  return `Seeded: ${totals}\nSign in with password "${SEED_PASSWORD}":\n${accounts}`;
};

const main = async () => {
  const { auth, bucket, firestore, disconnect } = await connectToEmulators();

  try {
    const documents = buildSeedDocuments(new Date());
    const currentPaths = new Set(
      Object.values(documents)
        .flat()
        .map(({ path }) => path),
    );

    await assertSeedUsernamesAreFree(firestore, documents.usernames);
    await saveSeedSignIns(auth);
    await uploadSeedPhotos(bucket);
    await deleteStaleSeedDocuments(firestore, currentPaths);
    await writeSeedDocuments(firestore, documents);
    console.log(describeSeed(documents));
  } finally {
    await disconnect();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
