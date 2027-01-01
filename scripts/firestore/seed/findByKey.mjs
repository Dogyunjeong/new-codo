export const findByKey = (items, key) => {
  const item = items.find((candidate) => candidate.key === key);

  if (!item) {
    throw new Error(`The seed data points at "${key}", which does not exist.`);
  }

  return item;
};
