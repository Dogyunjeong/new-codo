import { describe, expect, it } from 'vitest'
import { getFirstName, getPersonName } from './personNames'

const emma = { displayName: ' Emma  Chen ', username: 'emmachen' }
const nameless = { displayName: ' ', username: 'brave_comet' }

describe('getPersonName', () => {
  it('leaves out the spaces around the name', () => {
    expect(getPersonName(emma)).toBe('Emma  Chen')
  })

  it('is the username for someone without a name', () => {
    expect(getPersonName(nameless)).toBe('brave_comet')
  })
})

describe('getFirstName', () => {
  it('is the first word of the name', () => {
    expect(getFirstName(emma)).toBe('Emma')
  })

  it('is the username for someone without a name', () => {
    expect(getFirstName(nameless)).toBe('brave_comet')
  })
})
