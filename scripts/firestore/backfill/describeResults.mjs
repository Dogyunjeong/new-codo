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
  // An email address or a photo of a private step does not belong in a terminal log.
  if (newValue instanceof FieldValue) {
    return `    ${field}: removed from the public document`;
  }

  return `    ${field}: ${describeValue(snapshot.get(field))} -> ${describeValue(newValue)}`;
};

const describePlan = ({ snapshot, changes, newDocuments }) => {
  const changedFields = Object.entries(changes).map(([field, newValue]) =>
    describeFieldChange(snapshot, field, newValue),
  );
  const createdPaths = newDocuments.map(({ reference }) => `    created: ${reference.path}`);

  return [`  ${snapshot.ref.path}`, ...changedFields, ...createdPaths];
};

const countChangesByField = (changedPlans) =>
  changedPlans
    .flatMap(({ changes }) => Object.keys(changes))
    .reduce((counts, field) => ({ ...counts, [field]: (counts[field] ?? 0) + 1 }), {});

const describeTotals = (changedPlans) => {
  const totals = Object.entries(countChangesByField(changedPlans)).map(
    ([field, count]) => `${field} ${count}`,
  );
  const newDocumentsCount = changedPlans.flatMap(({ newDocuments }) => newDocuments).length;

  if (newDocumentsCount === 0) {
    return `  fields: ${totals.join(', ')}`;
  }

  return `  fields: ${totals.join(', ') || 'none'}; new documents: ${newDocumentsCount}`;
};

const describeCollection = ({ name, readCount, changedPlans }) => {
  const heading = `${name}: ${readCount} read, ${changedPlans.length} to change`;

  if (changedPlans.length === 0) {
    return [heading];
  }

  return [
    heading,
    describeTotals(changedPlans),
    ...changedPlans.slice(0, SAMPLES_PER_COLLECTION).flatMap(describePlan),
  ];
};

export const describeResults = (results) => results.flatMap(describeCollection).join('\n');
