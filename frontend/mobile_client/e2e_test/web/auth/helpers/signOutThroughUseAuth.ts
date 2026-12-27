import type { Page } from '@playwright/test';

/**
 * Calls the signOut that `useAuth()` hands to every screen, by looking it up in
 * the running React tree. This stands in for a Log Out button until the settings
 * screen has one; then press that button instead and delete this file.
 */
export const signOutThroughUseAuth = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    interface ReactFiber {
      memoizedProps: { value?: { signOut?: unknown } } | null;
      child: ReactFiber | null;
      sibling: ReactFiber | null;
    }

    const findSignOut = (fiber: ReactFiber | null): (() => Promise<void>) | null => {
      if (!fiber) {
        return null;
      }

      const signOut = fiber.memoizedProps?.value?.signOut;

      if (typeof signOut === 'function') {
        return signOut as () => Promise<void>;
      }

      return findSignOut(fiber.child) ?? findSignOut(fiber.sibling);
    };

    const rootElement = document.getElementById('root') as unknown as Record<string, ReactFiber>;
    const containerKey = Object.keys(rootElement).find((key) => key.startsWith('__reactContainer$'));
    // React keeps two trees; only the one that the root points to is on screen.
    const currentRoot = containerKey
      ? (rootElement[containerKey] as unknown as { stateNode: { current: ReactFiber } }).stateNode
          .current
      : null;
    const signOut = findSignOut(currentRoot);

    if (!signOut) {
      throw new Error('AuthContext with its signOut was not found in the React tree.');
    }

    await signOut();
  });
