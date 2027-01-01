import { GrpcStatus } from 'firebase-admin/firestore';

const MAX_ATTEMPTS_PER_DOCUMENT = 5;

// The answers Firestore gives when a document changed or went away after it was read.
const CONFLICT_CODES = [
  GrpcStatus.ABORTED,
  GrpcStatus.ALREADY_EXISTS,
  GrpcStatus.FAILED_PRECONDITION,
  GrpcStatus.NOT_FOUND,
];

const isConflict = (error) => CONFLICT_CODES.includes(error.code);

export const hasChanges = ({ changes, newDocuments }) =>
  Object.keys(changes).length > 0 || newDocuments.length > 0;

/** An update needs a field, so a plan with only new documents writes one back as it was. */
const getFieldsToWrite = ({ snapshot, changes }) => {
  if (Object.keys(changes).length > 0) {
    return changes;
  }

  return { id: snapshot.get('id') ?? snapshot.id };
};

const commitPlans = (firestore, plans) => {
  const batch = firestore.batch();

  plans.forEach((plan) => {
    const { snapshot, newDocuments } = plan;
    // Refused if somebody else changed the document since it was read, so a new
    // like or step is never overwritten with an older count.
    batch.update(snapshot.ref, getFieldsToWrite(plan), { lastUpdateTime: snapshot.updateTime });
    // Refused if the document exists by now, such as a username somebody just took.
    newDocuments.forEach(({ reference, data }) => batch.create(reference, data));
  });

  return batch.commit();
};

const planAgainAndCommit = async (firestore, planDocuments, reference, attempt = 1) => {
  const snapshot = await reference.get();

  if (!snapshot.exists) {
    return;
  }

  const [plan] = await planDocuments(firestore, [snapshot]);

  if (!hasChanges(plan)) {
    return;
  }

  try {
    await commitPlans(firestore, [plan]);
  } catch (error) {
    if (!isConflict(error) || attempt === MAX_ATTEMPTS_PER_DOCUMENT) {
      throw error;
    }

    await planAgainAndCommit(firestore, planDocuments, reference, attempt + 1);
  }
};

/**
 * Writes one page of plans in a single batch. If any document changed in the
 * meantime the whole batch is refused, and each document is planned again alone.
 */
export const applyPlans = async (firestore, planDocuments, plans) => {
  if (plans.length === 0) {
    return;
  }

  try {
    await commitPlans(firestore, plans);
  } catch (error) {
    if (!isConflict(error)) {
      throw error;
    }

    await Promise.all(
      plans.map(({ snapshot }) => planAgainAndCommit(firestore, planDocuments, snapshot.ref)),
    );
  }
};
