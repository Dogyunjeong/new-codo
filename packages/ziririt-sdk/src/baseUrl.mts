import { ZiriritError } from './ZiriritError.mts';

/**
 * Checks the address and takes the slashes off its end. Done by hand, because `URL` is
 * not complete in React Native.
 */
export const parseBaseUrl = (baseUrl: string): string => {
  // Scheme, host, port and path. Anything else, such as a user name before an '@', a
  // query or a backslash, could make the real host another one than it looks like.
  const match = /^(https?):\/\/([a-z0-9.-]+|\[::1\])(?::\d{1,5})?(?:\/[\w.~/-]*)?$/i.exec(baseUrl);

  if (!match) {
    throw new ZiriritError('invalid-request', 'baseUrl is not a valid http(s) address');
  }

  const [, scheme = '', host = ''] = match;
  if (scheme.toLowerCase() !== 'https' && !isLocalHost(host.toLowerCase())) {
    throw new ZiriritError(
      'invalid-request',
      'baseUrl must start with https://, except for localhost and private network addresses',
    );
  }

  return baseUrl.replace(/\/+$/, '');
};

/** This computer or one on the same private network. 10.0.2.2 is the Android emulator's host. */
const isLocalHost = (host: string): boolean => {
  if (host === 'localhost' || host === '[::1]') return true;

  // No leading zeros: some systems read 010.0.0.1 as the public address 8.0.0.1.
  const octet = '(0|[1-9]\\d{0,2})';
  const match = new RegExp(`^${octet}\\.${octet}\\.${octet}\\.${octet}$`).exec(host);
  if (!match) return false;

  const [a = 0, b = 0, c = 0, d = 0] = match.slice(1).map(Number);
  if ([a, b, c, d].some((part) => part > 255)) return false;

  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
};
