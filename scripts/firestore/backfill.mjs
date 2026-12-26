// Brings old Firestore documents to the current data contract. Emulators only.
//
//   node scripts/firestore/backfill.mjs           says what would change
//   node scripts/firestore/backfill.mjs --apply   writes the changes
//
// Add --id-prefix=<text> to look only at documents whose id starts with <text>.
import { parseArgs } from 'node:util';
import { describeResults } from './backfill/describeResults.mjs';
import { runBackfill } from './backfill/runBackfill.mjs';
import { connectToEmulators } from './shared/emulatorConnection.mjs';

// Any other option is refused by parseArgs.
const readOptions = () => {
  const { values } = parseArgs({
    options: { apply: { type: 'boolean', default: false }, 'id-prefix': { type: 'string' } },
  });
  return { shouldApply: values.apply, idPrefix: values['id-prefix'] };
};

const describeOutcome = (shouldApply) => {
  if (shouldApply) {
    return 'The changes above were written to the emulator.';
  }

  return 'Dry run: nothing was written. Run again with --apply to write the changes.';
};

const main = async () => {
  const { shouldApply, idPrefix } = readOptions();
  const { firestore, disconnect } = await connectToEmulators();

  try {
    const results = await runBackfill({ firestore, shouldApply, idPrefix });
    console.log(describeResults(results));
    console.log(`\n${describeOutcome(shouldApply)}`);
  } finally {
    await disconnect();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
