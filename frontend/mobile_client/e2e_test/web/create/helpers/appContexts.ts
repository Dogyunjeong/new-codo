import type { Page } from '@playwright/test';
import type { AddStepModalParams } from '../../../../src/contexts/AddStepModalContext';

/**
 * Calls a function that one of the app's React contexts offers to its screens.
 * Only for what a tap can't do in a test: it looks into React's own tree.
 */
const callContextFunction = async (
  page: Page,
  functionName: string,
  argument?: unknown,
): Promise<void> => {
  await page.evaluate(
    async ([name, functionArgument]) => {
      type ContextFunction = (argument: unknown) => unknown;

      interface ReactFiber {
        child: ReactFiber | null;
        sibling: ReactFiber | null;
        memoizedProps: { value?: Record<string, ContextFunction> } | null;
      }

      const findContextFunction = (fiber: ReactFiber | null): ContextFunction | undefined => {
        if (!fiber) {
          return undefined;
        }

        return (
          fiber.memoizedProps?.value?.[name] ??
          findContextFunction(fiber.child) ??
          findContextFunction(fiber.sibling)
        );
      };

      const root = document.getElementById('root') as unknown as Record<string, ReactFiber>;
      const containerKey = Object.keys(root).find((key) => key.startsWith('__reactContainer$'));
      const contextFunction = findContextFunction(containerKey ? root[containerKey] : null);

      if (!contextFunction) {
        throw new Error(`${name} was not found in the React tree`);
      }

      await contextFunction(functionArgument);
    },
    [functionName, argument] as const,
  );
};

/** What Relate and Add a Step do, for any step and journey, also ones that no screen shows. */
export const showNewStepModal = (page: Page, params: AddStepModalParams): Promise<void> =>
  callContextFunction(page, 'showModal', params);

/** What Log Out in Settings does. The open modal covers that button. */
export const signOutOfApp = (page: Page): Promise<void> => callContextFunction(page, 'signOut');
