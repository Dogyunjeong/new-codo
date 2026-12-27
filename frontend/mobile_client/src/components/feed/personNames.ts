interface NamedPerson {
  displayName: string
  username: string
}

export const getPersonName = ({ displayName, username }: NamedPerson): string =>
  displayName.trim() || username

export const getFirstName = (person: NamedPerson): string => getPersonName(person).split(/\s+/)[0]
