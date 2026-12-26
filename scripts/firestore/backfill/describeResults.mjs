import { FieldValue, Timestamp } from 'firebase-admin/firestore';

const SAMPLES_PER_COLLECTION = 3;

const describeValue = (value) => {
  if (value === undefined) {
    return '(missing)';
  }

  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }

  return JSON.stringify(value);
};

const describeFieldChange = (snapshot, field, newValue) => {
  // An email address does not belong in a terminal log.
  if (newValue instanceof FieldValue) {
    return `    ${field}: removed from the public document`;
  }

  return `    ${field}: ${describeValue(snapshot.get(field))} -> ${describeValue(newValue)}`;
};

const describePlan = ({ snapshot, changes, account }) => {
  const lines = Object.entries(changes).map(([field, newValue]) =>
    describeFieldChange(snapshot, field, newValue),
  );

  if (account) {
    return [`  ${snapshot.ref.path}`, ...lines, `    created: ${account.reference.path}`];
  }

  return [`  ${snapshot.ref.path}`, ...lines];
};

const countChangesByField = (changedPlans) =>
  changedPlans
    .flatMap(({ changes }) => Object.keys(changes))
    .reduce((counts, field) => ({ ...counts, [field]: (counts[field] ?? 0) + 1 }), {});

const describeCollection = ({ name, readCount, changedPlans }) => {
  const heading = `${name}: ${readCount} read, ${changedPlans.length} to change`;

  if (changedPlans.length === 0) {
    return [heading];
  }

  const fieldCounts = Object.entries(countChangesByField(changedPlans))
    .map(([field, count]) => `${field} ${count}`)
    .join(', ');

  return [
    heading,
    `  fields: ${fieldCounts}`,
    ...changedPlans.slice(0, SAMPLES_PER_COLLECTION).flatMap(describePlan),
  ];
};

export const describeResults = (results) => results.flatMap(describeCollection).join('\n');
