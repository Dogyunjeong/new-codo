import { createServer } from 'node:http';
import type { ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface ReceivedRequest {
  method: string;
  url: string;
  authorization: string | undefined;
  contentType: string | undefined;
  body: unknown;
}

type Answer = (response: ServerResponse) => void;

/** A real HTTP server that plays back answers in order and keeps what it was asked. */
export const startStandInServer = async () => {
  const requests: ReceivedRequest[] = [];
  const answers: Answer[] = [];

  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const text = Buffer.concat(chunks).toString('utf8');

    requests.push({
      method: request.method ?? '',
      url: request.url ?? '',
      authorization: request.headers.authorization,
      contentType: request.headers['content-type'],
      body: text ? JSON.parse(text) : undefined,
    });

    const answer = answers.shift();
    if (answer) answer(response);
    else response.writeHead(599).end('The test planned no answer for this request');
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    answerWith: (answer: Answer) => answers.push(answer),
    answer: (status: number, body?: unknown) =>
      answers.push((response) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(body === undefined ? undefined : JSON.stringify(body));
      }),
    answerHtml: (status: number) =>
      answers.push((response) => {
        response.writeHead(status, { 'Content-Type': 'text/html' });
        response.end('<html><body>Hello</body></html>');
      }),
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
};

export type StandInServer = Awaited<ReturnType<typeof startStandInServer>>;
