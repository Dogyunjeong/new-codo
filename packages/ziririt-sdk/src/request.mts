import { PARTNER_API_PREFIX, PARTNER_ERROR_CODES } from '@base/shared-types';
import type { PartnerErrorBody } from '@base/shared-types';
import { ZiriritError } from './ZiriritError.mts';

/** The part of `fetch` that the SDK uses. React Native's, Expo's and the web's all fit. */
export type ZiriritFetch = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
) => Promise<{ status: number; text(): Promise<string> }>;

export interface RequestSettings {
  baseUrl: string;
  getToken: (forceRefresh: boolean) => Promise<string | null>;
  fetch?: ZiriritFetch;
  timeoutMs: number;
}

export interface PartnerCall<T> {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: object;
  /** Recognizes the contract's answer. Leave it out for a call that answers 204. */
  isAnswer?: (answer: Record<string, unknown>) => boolean;
  /** Only ties T to the call. */
  readonly answer?: T;
}

/** One call with its token and, when the token was refused, a second try with a new one. */
export const sendRequest = async <T,>(
  settings: RequestSettings,
  call: PartnerCall<T>,
): Promise<T> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  // Raced, not only aborted: getToken cannot be aborted and a fetch may ignore the signal.
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new ZiriritError('timeout', `Ziririt did not answer in ${settings.timeoutMs} ms`));
      controller.abort();
    }, settings.timeoutMs);
  });

  const attempt = async (): Promise<T> => {
    try {
      return await sendOnce(settings, call, false, controller.signal);
    } catch (error) {
      if (
        !(error instanceof ZiriritError && error.status === 401 && error.code === 'not-signed-in')
      ) {
        throw error;
      }
      return sendOnce(settings, call, true, controller.signal);
    }
  };

  try {
    return await Promise.race([attempt(), timeout]);
  } finally {
    clearTimeout(timer);
  }
};

const sendOnce = async <T,>(
  settings: RequestSettings,
  call: PartnerCall<T>,
  forceRefresh: boolean,
  signal: AbortSignal,
): Promise<T> => {
  const token = await readToken(settings, forceRefresh);
  // The caller was already told about the timeout, so nothing may be sent after it.
  if (signal.aborted) throw new ZiriritError('timeout', 'Ziririt was not asked in time');

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (call.body) headers['Content-Type'] = 'application/json';

  let status: number;
  let text: string;
  try {
    const send: ZiriritFetch = settings.fetch ?? fetch;
    const response = await send(`${settings.baseUrl}${PARTNER_API_PREFIX}${call.path}`, {
      method: call.method,
      headers,
      ...(call.body ? { body: JSON.stringify(call.body) } : {}),
      signal,
    });
    status = response.status;
    text = await response.text();
  } catch {
    // The reason is left out: some versions of fetch quote the headers in it.
    throw new ZiriritError('network', 'Ziririt could not be reached');
  }

  return readAnswer(call, status, text, token);
};

const readToken = async (settings: RequestSettings, forceRefresh: boolean): Promise<string> => {
  let token: string | null;
  try {
    token = await settings.getToken(forceRefresh);
  } catch (error) {
    // Firebase's getIdToken fails with 'auth/network-request-failed' when offline.
    const code = (error as { code?: unknown } | null | undefined)?.code;
    throw typeof code === 'string' && code.includes('network')
      ? new ZiriritError('network', 'getToken could not reach the login service')
      : new ZiriritError('not-signed-in', 'getToken failed');
  }

  if (!token) throw new ZiriritError('not-signed-in', 'Nobody is signed in');
  // A space or line break would make fetch fail as if the network were down.
  if (!/^[\x21-\x7e]+$/.test(token)) {
    throw new ZiriritError('not-signed-in', 'getToken did not return a valid token');
  }
  return token;
};

const readAnswer = <T,>(call: PartnerCall<T>, status: number, text: string, token: string): T => {
  const { isAnswer } = call;

  // The exact status, because the login page of a public Wi-Fi also answers with 200.
  if (!isAnswer && status === 204) return undefined as T;

  const answer = parseObject(text);
  if (isAnswer && status === 200 && answer && isAnswer(answer)) return answer as T;

  const error = status >= 400 ? (answer as Partial<PartnerErrorBody> | null)?.error : undefined;
  if (error && PARTNER_ERROR_CODES.includes(error.code)) {
    throw new ZiriritError(error.code, String(error.message).split(token).join('[token]'), status);
  }
  throw new ZiriritError('server-error', `Ziririt gave an unexpected answer (${status})`, status);
};

const parseObject = (text: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};
