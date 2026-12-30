/** Rejects when `work` takes longer than `timeoutMs`. The work itself goes on. */
export const failWhenTooSlow = <Result>(
  work: Promise<Result>,
  timeoutMs: number
): Promise<Result> => {
  let timer: ReturnType<typeof setTimeout>
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`Not finished after ${timeoutMs} ms`)), timeoutMs)
  })

  return Promise.race([work, timeout]).finally(() => clearTimeout(timer))
}
