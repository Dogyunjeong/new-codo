import type { Page } from '@playwright/test';

interface AppearanceRecord {
  hasAppeared: () => Promise<boolean>;
}

/** Notices an element that shows only for a moment, which a later check would miss. */
export const recordAppearance = async (page: Page, testId: string): Promise<AppearanceRecord> => {
  const record = await page.evaluateHandle((watchedTestId) => {
    const appearance = { hasAppeared: false };
    const lookForElement = () => {
      if (document.querySelector(`[data-testid="${watchedTestId}"]`)) {
        appearance.hasAppeared = true;
      }
    };

    new MutationObserver(lookForElement).observe(document.body, { childList: true, subtree: true });
    lookForElement();

    return appearance;
  }, testId);

  return { hasAppeared: () => record.evaluate(({ hasAppeared }) => hasAppeared) };
};
