import { test, expect, type Page, type Locator } from '@playwright/test';

function drawer(page: Page): Locator {
  return page.getByTestId('cps-drawer');
}

function trigger(page: Page, name: string): Locator {
  return page.getByRole('button', { name, exact: true });
}

async function openAndSettle(page: Page, name: string): Promise<void> {
  await trigger(page, name).click();
  await expect(drawer(page)).toBeVisible();
  // initial focus lands asynchronously, and the slide-in animation must finish
  await expect(drawer(page).locator(':focus')).toHaveCount(1);
  await expect
    .poll(async () => {
      const box = (await drawer(page).boundingBox())!;
      return Math.round(box.x + box.width);
    })
    .toBe(page.viewportSize()!.width);
}

test.describe('cps-drawer', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/drawer');
  });

  test.describe('Real open, focus management, close and focus restoration', () => {
    test('opening the drawer moves real focus inside it, and closing it restores focus to the trigger', async ({
      page
    }) => {
      const openTrigger = trigger(page, 'Open drawer');
      await openTrigger.focus();
      await page.keyboard.press('Enter');

      await expect(drawer(page)).toBeVisible();
      const closeBtn = page
        .getByTestId('cps-drawer-close-btn')
        .locator('button');
      await expect(closeBtn).toBeFocused();

      await closeBtn.click();

      await expect(drawer(page)).toBeHidden();
      await expect(openTrigger).toBeFocused();
    });

    test('a footer button closes the drawer', async ({ page }) => {
      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toBeVisible();

      await drawer(page).getByRole('button', { name: 'Save' }).click();

      await expect(drawer(page)).toBeHidden();
    });
  });

  test.describe('Real Escape key', () => {
    test('pressing Escape closes the drawer', async ({ page }) => {
      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(drawer(page)).toBeHidden();
    });

    test('pressing Escape does not close a drawer with closeOnEscape disabled', async ({
      page
    }) => {
      await trigger(page, 'Open persistent drawer').click();
      await expect(drawer(page)).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(drawer(page)).toBeVisible();
    });
  });

  test.describe('Real mask click', () => {
    test('clicking the mask outside the drawer closes a modal drawer', async ({
      page
    }) => {
      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toBeVisible();

      await page
        .getByTestId('cps-drawer-mask')
        .click({ position: { x: 5, y: 5 } });

      await expect(drawer(page)).toBeHidden();
    });

    test('clicking the mask does not close a drawer that is not dismissible', async ({
      page
    }) => {
      await trigger(page, 'Open persistent drawer').click();
      await expect(drawer(page)).toBeVisible();

      await page
        .getByTestId('cps-drawer-mask')
        .click({ position: { x: 5, y: 5 } });

      await expect(drawer(page)).toBeVisible();
    });

    test('a persistent drawer has no close button and closes from its footer', async ({
      page
    }) => {
      await trigger(page, 'Open persistent drawer').click();
      await expect(drawer(page)).toBeVisible();
      await expect(page.getByTestId('cps-drawer-close-btn')).toHaveCount(0);

      await drawer(page).getByRole('button', { name: 'Done' }).click();

      await expect(drawer(page)).toBeHidden();
    });
  });

  test.describe('Real non-modal drawer does not block the page behind it', () => {
    test('the mask lets pointer events through and the page stays scrollable', async ({
      page
    }) => {
      await trigger(page, 'Open non-modal drawer').click();
      await expect(drawer(page)).toBeVisible();

      await expect(page.getByTestId('cps-drawer-mask')).toHaveCSS(
        'pointer-events',
        'none'
      );
      await expect(page.locator('body')).not.toHaveClass(
        /cps-drawer-scroll-locked/
      );

      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toHaveCount(2);
    });
  });

  test.describe('Real focus trap in a modal drawer', () => {
    // Not driven by native Tab order: WebKit on macOS skips buttons when tabbing.
    test('Shift+Tab from the first element wraps to the last, and Tab wraps back', async ({
      page
    }) => {
      await openAndSettle(page, 'Open drawer');
      const closeBtn = page
        .getByTestId('cps-drawer-close-btn')
        .locator('button');
      const lastBtn = drawer(page).getByRole('button').last();
      await expect(closeBtn).toBeFocused();

      await page.keyboard.press('Shift+Tab');
      await expect(lastBtn).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(closeBtn).toBeFocused();
    });

    test('body scrolling is locked while a modal drawer is open and released on close', async ({
      page
    }) => {
      await trigger(page, 'Open drawer').click();
      await expect(page.locator('body')).toHaveClass(
        /cps-drawer-scroll-locked/
      );

      await page.keyboard.press('Escape');

      await expect(page.locator('body')).not.toHaveClass(
        /cps-drawer-scroll-locked/
      );
    });
  });

  test.describe('Real layering', () => {
    test('a modal drawer is stacked above the page shell on a narrow viewport', async ({
      page
    }) => {
      await page.setViewportSize({ width: 600, height: 800 });
      await page.goto('/drawer');
      await openAndSettle(page, 'Open drawer');
      const box = (await drawer(page).boundingBox())!;
      const points = [
        [box.x + 20, 20],
        [box.x + 20, 80],
        [box.x + box.width / 2, 300]
      ];
      for (const [x, y] of points) {
        const insideDrawer = await page.evaluate(
          ([px, py]) =>
            !!document
              .elementFromPoint(px, py)
              ?.closest('[data-testid="cps-drawer"]'),
          [x, y]
        );
        expect(insideDrawer, `point ${x},${y}`).toBe(true);
      }
    });
  });

  test.describe('Real positions', () => {
    test('left, top and bottom drawers are docked to their edge', async ({
      page
    }) => {
      const viewport = page.viewportSize()!;

      await trigger(page, 'Left').click();
      let box = (await drawer(page).boundingBox())!;
      expect(box.x).toBeLessThan(1);
      expect(Math.round(box.height)).toBe(viewport.height);
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toBeHidden();

      await trigger(page, 'Top').click();
      box = (await drawer(page).boundingBox())!;
      expect(box.y).toBeLessThan(1);
      expect(Math.round(box.width)).toBe(viewport.width);
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toBeHidden();

      await trigger(page, 'Bottom').click();
      await expect
        .poll(async () => {
          const b = (await drawer(page).boundingBox())!;
          return Math.round(b.y + b.height);
        })
        .toBe(viewport.height);
    });

    test('the default drawer is docked to the right edge', async ({ page }) => {
      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toBeVisible();
      await expect
        .poll(async () => {
          const box = (await drawer(page).boundingBox())!;
          return Math.round(box.x + box.width);
        })
        .toBe(page.viewportSize()!.width);
    });
  });

  test.describe('Real resizing', () => {
    test('the keyboard resizes a right drawer with arrow keys and Home/End', async ({
      page
    }) => {
      await openAndSettle(page, 'Open resizable drawer');
      const handle = page.getByTestId('cps-drawer-resize-handle');
      await expect(handle).toBeVisible();
      await handle.focus();

      const initial = (await drawer(page).boundingBox())!.width;

      await page.keyboard.press('ArrowLeft');
      await expect
        .poll(async () => (await drawer(page).boundingBox())!.width)
        .toBeGreaterThan(initial + 10);

      await page.keyboard.press('Home');
      await expect
        .poll(async () => (await drawer(page).boundingBox())!.width)
        .toBeLessThan(initial - 10);

      await page.keyboard.press('End');
      await expect
        .poll(async () => (await drawer(page).boundingBox())!.width)
        .toBeGreaterThan(initial + 10);
    });

    test('dragging the handle with the mouse resizes the drawer', async ({
      page
    }) => {
      await openAndSettle(page, 'Open resizable drawer');
      const handle = page.getByTestId('cps-drawer-resize-handle');
      await expect(handle).toBeVisible();

      const initial = (await drawer(page).boundingBox())!.width;
      const handleBox = (await handle.boundingBox())!;
      const startX = handleBox.x + handleBox.width / 2;
      const startY = handleBox.y + handleBox.height / 2;

      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX - 80, startY, { steps: 5 });
      await page.mouse.up();

      await expect
        .poll(async () => (await drawer(page).boundingBox())!.width)
        .toBeGreaterThan(initial + 40);
    });

    test('the resize handle runs along the full edge facing the page', async ({
      page
    }) => {
      await openAndSettle(page, 'Open resizable drawer');
      const d = (await drawer(page).boundingBox())!;
      const h = (await page
        .getByTestId('cps-drawer-resize-handle')
        .boundingBox())!;

      expect(Math.abs(h.x - d.x)).toBeLessThan(2);
      expect(Math.abs(h.height - d.height)).toBeLessThan(2);
      expect(h.width).toBeLessThan(16);
    });

    test('a non-resizable drawer renders no resize handle', async ({
      page
    }) => {
      await trigger(page, 'Open drawer').click();
      await expect(drawer(page)).toBeVisible();
      await expect(page.getByTestId('cps-drawer-resize-handle')).toHaveCount(0);
    });
  });
});
