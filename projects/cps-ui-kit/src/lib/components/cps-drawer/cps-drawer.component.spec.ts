import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick
} from '@angular/core/testing';
import { DomHandler } from '../../primeng-temp/dom/public_api';
import { ZIndexUtils } from '../../primeng-temp/utils/public_api';
import { CPS_FOCUS_SERVICE } from '../../services/cps-focus/cps-focus.service';
import { CPS_ROOT_FONT_SIZE_SERVICE } from '../../services/cps-root-font-size/cps-root-font-size.service';
import {
  CpsDrawerComponent,
  CpsDrawerContentDirective,
  CpsDrawerHeadingLevel,
  CpsDrawerAppendTo,
  CpsDrawerPosition
} from './cps-drawer.component';

let lazyProbeInstances = 0;

@Component({
  selector: 'cps-lazy-probe',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<p data-testid="lazy-body">Lazy</p>`
})
class LazyProbeComponent {
  constructor() {
    lazyProbeInstances++;
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CpsDrawerComponent, CpsDrawerContentDirective, LazyProbeComponent],
  template: `
    <cps-drawer [(visible)]="visible" headerTitle="Lazy drawer">
      <ng-template cpsDrawerContent>
        <cps-lazy-probe />
      </ng-template>
    </cps-drawer>
  `
})
class LazyHostComponent {
  visible = false;
}

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CpsDrawerComponent],
  template: `
    <button data-testid="trigger">Open</button>
    <cps-drawer
      [(visible)]="visible"
      [(size)]="size"
      [position]="position"
      [headerTitle]="headerTitle"
      [headingLevel]="headingLevel"
      [ariaLabel]="ariaLabel"
      [showCloseBtn]="showCloseBtn"
      [modal]="modal"
      [dismissible]="dismissible"
      [closeOnEscape]="closeOnEscape"
      [baseZIndex]="baseZIndex"
      [appendTo]="appendTo"
      [drawerClass]="drawerClass"
      [drawerStyle]="drawerStyle"
      [maskStyle]="maskStyle"
      [resizable]="resizable"
      [minSize]="minSize"
      [maxSize]="maxSize"
      (shown)="shownCount = shownCount + 1"
      (hidden)="hiddenCount = hiddenCount + 1"
      (resized)="resizedValues.push($event)">
      <span cpsDrawerHeader data-testid="projected-header">Extra</span>
      <p data-testid="projected-body">Body</p>
      <button cpsDrawerFooter data-testid="projected-footer">Save</button>
    </cps-drawer>
  `
})
class TestHostComponent {
  visible = false;
  size: number | string = '25rem';
  position: CpsDrawerPosition = 'right';
  headerTitle = 'Drawer title';
  headingLevel: CpsDrawerHeadingLevel = 2;
  ariaLabel = '';
  showCloseBtn = true;
  modal = true;
  dismissible = true;
  closeOnEscape = true;
  baseZIndex = 0;
  appendTo: CpsDrawerAppendTo = 'self';
  drawerClass = '';
  drawerStyle: Record<string, string> | null = null;
  maskStyle: Record<string, string> | null = null;
  resizable = false;
  minSize: number | string = '12rem';
  maxSize: number | string = '100%';
  shownCount = 0;
  hiddenCount = 0;
  resizedValues: string[] = [];
}

const mockFocusService = {
  isKeyboard: jest.fn(),
  focusElement: jest.fn(),
  trapFocus: jest.fn()
};
const mockFontSizeService = { fontSize: () => 16 };
const trapTeardown = jest.fn();

describe('CpsDrawerComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let rootEl: HTMLElement;

  const query = <T extends HTMLElement = HTMLElement>(testId: string) =>
    rootEl.querySelector<T>(`[data-testid="${testId}"]`);

  const flush = () => {
    fixture.detectChanges();
    fixture.detectChanges();
    tick(10);
  };

  const open = () => {
    host.visible = true;
    flush();
  };

  const pressEscape = (cancelable = true) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable
    });
    document.dispatchEvent(event);
    return event;
  };

  const pointer = (type: string, clientX: number, clientY = 0, button = 0) =>
    new MouseEvent(type, {
      clientX,
      clientY,
      button,
      bubbles: true,
      cancelable: true
    });

  beforeEach(async () => {
    mockFocusService.isKeyboard.mockReset().mockReturnValue(false);
    mockFocusService.focusElement.mockReset();
    trapTeardown.mockReset();
    mockFocusService.trapFocus.mockReset().mockReturnValue(trapTeardown);

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: CPS_FOCUS_SERVICE, useValue: mockFocusService },
        { provide: CPS_ROOT_FONT_SIZE_SERVICE, useValue: mockFontSizeService }
      ]
    }).compileComponents();

    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 400, height: 300 } as DOMRect);

    // jsdom has no layout, so offsetParent-based visibility checks always fail
    jest.spyOn(DomHandler, 'isVisible').mockReturnValue(true);

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    rootEl = fixture.nativeElement;
  });

  afterEach(() => {
    host.visible = false;
    fixture.destroy();
    jest.restoreAllMocks();
  });

  describe('visibility', () => {
    it('renders nothing while not visible', fakeAsync(() => {
      flush();
      expect(query('cps-drawer-mask')).toBeNull();
      expect(query('cps-drawer')).toBeNull();
    }));

    it('renders the drawer inside a mask when visible', fakeAsync(() => {
      open();
      expect(query('cps-drawer-mask')).not.toBeNull();
      expect(query('cps-drawer')).not.toBeNull();
    }));

    it('removes the drawer when visible becomes false', fakeAsync(() => {
      open();
      host.visible = false;
      flush();
      expect(query('cps-drawer')).toBeNull();
    }));

    it('emits shown once after opening', fakeAsync(() => {
      open();
      expect(host.shownCount).toBe(1);
    }));

    it('emits hidden after closing but not on initial render', fakeAsync(() => {
      flush();
      expect(host.hiddenCount).toBe(0);
      open();
      expect(host.hiddenCount).toBe(0);
      host.visible = false;
      flush();
      expect(host.hiddenCount).toBe(1);
    }));
  });

  describe('position', () => {
    it.each<CpsDrawerPosition>(['left', 'right', 'top', 'bottom'])(
      'adds the %s position class to the mask',
      fakeAsync((position: CpsDrawerPosition) => {
        host.position = position;
        open();
        expect(query('cps-drawer-mask')?.classList).toContain(
          `cps-drawer-${position}`
        );
      })
    );

    it('uses the right position by default in the component', fakeAsync(() => {
      const standalone = TestBed.createComponent(CpsDrawerComponent);
      expect(standalone.componentInstance.position()).toBe('right');
    }));

    it('sets the size as width for left and right drawers', fakeAsync(() => {
      host.position = 'left';
      host.size = '30rem';
      open();
      const drawer = query('cps-drawer') as HTMLElement;
      expect(drawer.style.width).toBe('30rem');
      expect(drawer.style.height).toBe('');
    }));

    it('sets the size as height for top and bottom drawers', fakeAsync(() => {
      host.position = 'top';
      host.size = 320;
      open();
      const drawer = query('cps-drawer') as HTMLElement;
      expect(drawer.style.height).toBe('320px');
      expect(drawer.style.width).toBe('');
    }));
  });

  describe('accessibility', () => {
    it('exposes a dialog role and aria-modal for a modal drawer', fakeAsync(() => {
      open();
      const drawer = query('cps-drawer') as HTMLElement;
      expect(drawer.getAttribute('role')).toBe('dialog');
      expect(drawer.getAttribute('aria-modal')).toBe('true');
    }));

    it('omits aria-modal for a non-modal drawer', fakeAsync(() => {
      host.modal = false;
      open();
      expect(query('cps-drawer')?.hasAttribute('aria-modal')).toBe(false);
    }));

    it('labels the drawer by its title', fakeAsync(() => {
      open();
      const drawer = query('cps-drawer') as HTMLElement;
      const title = query('cps-drawer-header-title') as HTMLElement;
      expect(title.textContent).toContain('Drawer title');
      expect(drawer.getAttribute('aria-labelledby')).toBe(title.id);
      expect(drawer.hasAttribute('aria-label')).toBe(false);
    }));

    it('uses ariaLabel when there is no title', fakeAsync(() => {
      host.headerTitle = '';
      host.ariaLabel = 'Details';
      open();
      const drawer = query('cps-drawer') as HTMLElement;
      expect(drawer.getAttribute('aria-label')).toBe('Details');
      expect(drawer.hasAttribute('aria-labelledby')).toBe(false);
    }));

    it('warns when the drawer has no accessible name', fakeAsync(() => {
      const warn = jest.spyOn(console, 'warn').mockImplementation();
      host.headerTitle = '';
      open();
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('no accessible name')
      );
    }));

    it('does not warn when a title is provided', fakeAsync(() => {
      const warn = jest.spyOn(console, 'warn').mockImplementation();
      open();
      expect(warn).not.toHaveBeenCalled();
    }));

    it('exposes the title as a level 2 heading by default', fakeAsync(() => {
      open();
      const title = query('cps-drawer-header-title') as HTMLElement;
      expect(title.getAttribute('role')).toBe('heading');
      expect(title.getAttribute('aria-level')).toBe('2');
    }));

    it('applies a custom heading level', fakeAsync(() => {
      host.headingLevel = 3;
      open();
      expect(query('cps-drawer-header-title')?.getAttribute('aria-level')).toBe(
        '3'
      );
    }));
  });

  describe('content projection', () => {
    it('projects header, body and footer content into their slots', fakeAsync(() => {
      open();
      expect(
        query('cps-drawer-header')?.contains(query('projected-header'))
      ).toBe(true);
      expect(
        query('cps-drawer-content')?.contains(query('projected-body'))
      ).toBe(true);
      expect(
        query('cps-drawer-footer')?.contains(query('projected-footer'))
      ).toBe(true);
    }));
  });

  describe('lazy content template', () => {
    let lazyFixture: ComponentFixture<LazyHostComponent>;

    const setVisible = (visible: boolean) => {
      lazyFixture.componentInstance.visible = visible;
      lazyFixture.detectChanges();
      lazyFixture.detectChanges();
      tick(10);
    };

    beforeEach(() => {
      lazyProbeInstances = 0;
      lazyFixture = TestBed.createComponent(LazyHostComponent);
      lazyFixture.detectChanges();
    });

    afterEach(() => lazyFixture.destroy());

    it('does not create the template content while closed', () => {
      expect(lazyProbeInstances).toBe(0);
    });

    it('renders the template content in the body when opened', fakeAsync(() => {
      setVisible(true);
      const body = lazyFixture.nativeElement.querySelector(
        '[data-testid="cps-drawer-content"]'
      );
      expect(body.querySelector('[data-testid="lazy-body"]')).not.toBeNull();
      expect(lazyProbeInstances).toBe(1);
      setVisible(false);
    }));

    it('creates fresh content each time the drawer reopens', fakeAsync(() => {
      setVisible(true);
      setVisible(false);
      setVisible(true);
      expect(lazyProbeInstances).toBe(2);
      setVisible(false);
    }));
  });

  describe('close button', () => {
    it('is shown by default and closes the drawer', fakeAsync(() => {
      open();
      const button = query('cps-drawer-close-btn')?.querySelector('button');
      expect(button).toBeTruthy();
      button?.click();
      flush();
      expect(host.visible).toBe(false);
      expect(query('cps-drawer')).toBeNull();
    }));

    it('is hidden when showCloseBtn is false', fakeAsync(() => {
      host.showCloseBtn = false;
      open();
      expect(query('cps-drawer-close-btn')).toBeNull();
    }));
  });

  describe('mask', () => {
    it('closes a modal dismissible drawer on mask mousedown', fakeAsync(() => {
      open();
      query('cps-drawer-mask')?.dispatchEvent(pointer('mousedown', 0));
      flush();
      expect(host.visible).toBe(false);
    }));

    it('stays open when mousedown happens inside the drawer', fakeAsync(() => {
      open();
      query('cps-drawer')?.dispatchEvent(pointer('mousedown', 0));
      flush();
      expect(host.visible).toBe(true);
    }));

    it('stays open on mask mousedown when dismissible is false', fakeAsync(() => {
      host.dismissible = false;
      open();
      query('cps-drawer-mask')?.dispatchEvent(pointer('mousedown', 0));
      flush();
      expect(host.visible).toBe(true);
    }));

    it('stays open on mask mousedown when the drawer is not modal', fakeAsync(() => {
      host.modal = false;
      open();
      query('cps-drawer-mask')?.dispatchEvent(pointer('mousedown', 0));
      flush();
      expect(host.visible).toBe(true);
    }));

    it('marks only a modal mask as blocking', fakeAsync(() => {
      open();
      expect(query('cps-drawer-mask')?.classList).toContain(
        'cps-drawer-mask-modal'
      );
      host.modal = false;
      flush();
      expect(query('cps-drawer-mask')?.classList).not.toContain(
        'cps-drawer-mask-modal'
      );
    }));
  });

  describe('baseZIndex', () => {
    it('adds baseZIndex to the modal z-index', fakeAsync(() => {
      host.baseZIndex = 1000;
      open();
      expect(
        parseInt((query('cps-drawer-mask') as HTMLElement).style.zIndex, 10)
      ).toBeGreaterThanOrEqual(2100);
    }));
  });

  describe('custom styling', () => {
    it('adds drawerClass next to the built-in classes', fakeAsync(() => {
      host.drawerClass = 'wide-drawer';
      open();
      const classes = query('cps-drawer')?.classList;
      expect(classes).toContain('wide-drawer');
      expect(classes).toContain('cps-drawer');
    }));

    it('applies drawerStyle to the panel', fakeAsync(() => {
      host.drawerStyle = { background: 'red' };
      open();
      expect(query('cps-drawer')?.style.background).toBe('red');
    }));

    it('keeps the size when drawerStyle sets a width', fakeAsync(() => {
      host.drawerStyle = { width: '10px' };
      open();
      expect(query('cps-drawer')?.style.width).toBe('25rem');
    }));

    it('applies maskStyle and keeps the managed z-index', fakeAsync(() => {
      host.maskStyle = { background: 'blue' };
      open();
      const mask = query('cps-drawer-mask') as HTMLElement;
      expect(mask.style.background).toBe('blue');
      expect(mask.style.zIndex).not.toBe('');
    }));
  });

  describe('appendTo', () => {
    const bodyMask = () =>
      document.body.querySelector(':scope > [data-testid="cps-drawer-mask"]');

    it('renders in place by default', fakeAsync(() => {
      open();
      expect(query('cps-drawer-mask')).not.toBeNull();
      expect(bodyMask()).toBeNull();
    }));

    it('moves the mask to the body', fakeAsync(() => {
      host.appendTo = 'body';
      open();
      expect(query('cps-drawer-mask')).toBeNull();
      expect(bodyMask()).not.toBeNull();
    }));

    it('moves the mask to a given element', fakeAsync(() => {
      const target = document.createElement('div');
      document.body.appendChild(target);
      host.appendTo = target;
      open();
      expect(
        target.querySelector('[data-testid="cps-drawer-mask"]')
      ).not.toBeNull();
      target.remove();
    }));

    it('removes the moved mask on close', fakeAsync(() => {
      host.appendTo = 'body';
      open();
      host.visible = false;
      flush();
      tick(1000);
      expect(bodyMask()).toBeNull();
    }));

    it('removes the moved mask when destroyed while open', fakeAsync(() => {
      host.appendTo = 'body';
      open();
      fixture.destroy();
      expect(bodyMask()).toBeNull();
    }));
  });

  describe('Escape key', () => {
    it('closes the drawer and prevents the default action', fakeAsync(() => {
      open();
      const event = pressEscape();
      flush();
      expect(event.defaultPrevented).toBe(true);
      expect(host.visible).toBe(false);
    }));

    it('does nothing when closeOnEscape is false', fakeAsync(() => {
      host.closeOnEscape = false;
      open();
      pressEscape();
      flush();
      expect(host.visible).toBe(true);
    }));

    it('ignores an Escape that was already handled by another component', fakeAsync(() => {
      open();
      const handled = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true
      });
      handled.preventDefault();
      document.dispatchEvent(handled);
      flush();
      expect(host.visible).toBe(true);
    }));

    it('ignores Escape when another overlay is stacked above the drawer', fakeAsync(() => {
      open();
      const overlay = document.createElement('div');
      ZIndexUtils.set('modal', overlay, 1100);
      pressEscape();
      flush();
      expect(host.visible).toBe(true);
      ZIndexUtils.clear(overlay);
    }));

    it('ignores other keys', fakeAsync(() => {
      open();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      flush();
      expect(host.visible).toBe(true);
    }));

    it('stops listening after the drawer is closed', fakeAsync(() => {
      open();
      host.visible = false;
      flush();
      const event = pressEscape();
      expect(event.defaultPrevented).toBe(false);
    }));
  });

  describe('modal behaviour', () => {
    it('locks body scrolling and traps focus while a modal drawer is open', fakeAsync(() => {
      open();
      expect(document.body.classList).toContain('cps-drawer-scroll-locked');
      expect(mockFocusService.trapFocus).toHaveBeenCalledTimes(1);
      expect(mockFocusService.trapFocus.mock.calls[0][0]).toBe(
        query('cps-drawer')
      );
    }));

    it('releases the scroll lock and focus trap on close', fakeAsync(() => {
      open();
      host.visible = false;
      flush();
      expect(document.body.classList).not.toContain('cps-drawer-scroll-locked');
      expect(trapTeardown).toHaveBeenCalledTimes(1);
    }));

    it('neither locks scrolling nor traps focus for a non-modal drawer', fakeAsync(() => {
      host.modal = false;
      open();
      expect(document.body.classList).not.toContain('cps-drawer-scroll-locked');
      expect(mockFocusService.trapFocus).not.toHaveBeenCalled();
    }));

    it('releases the scroll lock and focus trap when modal turns off while open', fakeAsync(() => {
      open();
      host.modal = false;
      flush();
      expect(document.body.classList).not.toContain('cps-drawer-scroll-locked');
      expect(trapTeardown).toHaveBeenCalledTimes(1);
      expect(query('cps-drawer')).not.toBeNull();
    }));

    it('locks scrolling and traps focus when modal turns on while open', fakeAsync(() => {
      host.modal = false;
      open();
      host.modal = true;
      flush();
      expect(document.body.classList).toContain('cps-drawer-scroll-locked');
      expect(mockFocusService.trapFocus).toHaveBeenCalledTimes(1);
    }));

    it('does not restore focus when modal toggles while open', fakeAsync(() => {
      open();
      host.modal = false;
      flush();
      expect(mockFocusService.focusElement).not.toHaveBeenCalled();
    }));
  });

  describe('focus management', () => {
    // the focus timer is scheduled by an effect outside the fakeAsync zone
    const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

    it('moves focus to the first focusable element when opened', async () => {
      host.visible = true;
      fixture.detectChanges();
      fixture.detectChanges();
      await settle();
      const closeBtn = query('cps-drawer-close-btn')?.querySelector('button');
      expect(document.activeElement).toBe(closeBtn);
    });

    it('skips the close button when it is hidden and focuses the next focusable element', async () => {
      host.showCloseBtn = false;
      host.visible = true;
      fixture.detectChanges();
      fixture.detectChanges();
      await settle();
      expect(document.activeElement).toBe(query('projected-footer'));
    });

    it('focuses the drawer itself when it has no focusable element', async () => {
      host.showCloseBtn = false;
      jest.spyOn(DomHandler, 'getFocusableElements').mockReturnValue([]);
      host.visible = true;
      fixture.detectChanges();
      fixture.detectChanges();
      await settle();
      expect(document.activeElement).toBe(query('cps-drawer'));
    });

    it('restores focus to the previously focused element on close', fakeAsync(() => {
      document.body.appendChild(rootEl);
      const trigger = query('trigger') as HTMLElement;
      trigger.focus();
      mockFocusService.isKeyboard.mockReturnValue(true);
      open();
      host.visible = false;
      flush();
      expect(mockFocusService.focusElement).toHaveBeenCalledWith(trigger, true);
      document.body.removeChild(rootEl);
    }));
  });

  describe('two-way binding', () => {
    it('keeps the host property in sync when the drawer closes itself', fakeAsync(() => {
      open();
      expect(host.visible).toBe(true);
      query('cps-drawer-close-btn')?.querySelector('button')?.click();
      flush();
      expect(host.visible).toBe(false);
    }));
  });

  describe('resizing', () => {
    const handle = () => query('cps-drawer-resize-handle') as HTMLElement;

    const key = (value: string) =>
      handle().dispatchEvent(
        new KeyboardEvent('keydown', {
          key: value,
          bubbles: true,
          cancelable: true
        })
      );

    beforeEach(() => {
      host.resizable = true;
    });

    it('renders no resize handle by default', fakeAsync(() => {
      host.resizable = false;
      open();
      expect(handle()).toBeNull();
    }));

    it('renders an accessible separator handle when resizable', fakeAsync(() => {
      open();
      expect(handle().getAttribute('role')).toBe('separator');
      expect(handle().getAttribute('tabindex')).toBe('0');
      expect(handle().getAttribute('aria-orientation')).toBe('vertical');
      expect(handle().getAttribute('aria-valuenow')).toBe('400');
      expect(handle().getAttribute('aria-valuemin')).toBe('192');
      expect(handle().getAttribute('aria-valuemax')).toBe('1024');
    }));

    it('uses a horizontal separator for top and bottom drawers', fakeAsync(() => {
      host.position = 'bottom';
      open();
      expect(handle().getAttribute('aria-orientation')).toBe('horizontal');
      expect(handle().getAttribute('aria-valuenow')).toBe('300');
      expect(handle().getAttribute('aria-valuemax')).toBe('768');
    }));

    it('grows a right drawer on ArrowLeft and shrinks it on ArrowRight', fakeAsync(() => {
      open();
      key('ArrowLeft');
      flush();
      expect(host.size).toBe('26rem');
      key('ArrowRight');
      key('ArrowRight');
      flush();
      expect(host.size).toBe('24rem');
    }));

    it('grows a left drawer on ArrowRight', fakeAsync(() => {
      host.position = 'left';
      open();
      key('ArrowRight');
      flush();
      expect(host.size).toBe('26rem');
    }));

    it('grows a bottom drawer on ArrowUp and a top drawer on ArrowDown', fakeAsync(() => {
      host.position = 'bottom';
      open();
      key('ArrowUp');
      flush();
      expect(host.size).toBe('19.75rem');

      host.position = 'top';
      flush();
      key('ArrowDown');
      flush();
      expect(host.size).toBe('20.75rem');
    }));

    it.each([
      ['left', 'ArrowLeft'],
      ['top', 'ArrowUp'],
      ['bottom', 'ArrowDown']
    ] as const)(
      'shrinks a %s drawer on %s',
      fakeAsync((position: CpsDrawerPosition, arrow: string) => {
        host.position = position;
        open();
        const before = parseFloat(handle().getAttribute('aria-valuenow')!);
        key(arrow);
        flush();
        expect(parseFloat(host.size as string) * 16).toBeLessThan(before);
      })
    );

    it('jumps to the minimum and maximum size on Home and End', fakeAsync(() => {
      open();
      key('Home');
      flush();
      expect(host.size).toBe('12rem');
      key('End');
      flush();
      expect(host.size).toBe('64rem');
    }));

    it('never goes below the minimum size', fakeAsync(() => {
      host.minSize = 390;
      open();
      key('ArrowRight');
      flush();
      expect(host.size).toBe('24.38rem');
    }));

    it('never exceeds the maximum size', fakeAsync(() => {
      host.maxSize = '25.5rem';
      open();
      key('ArrowLeft');
      key('ArrowLeft');
      flush();
      expect(host.size).toBe('25.5rem');
    }));

    it('ignores unrelated keys', fakeAsync(() => {
      open();
      key('a');
      key('ArrowUp');
      flush();
      expect(host.size).toBe('25rem');
      expect(host.resizedValues).toEqual([]);
    }));

    it('emits resized with the new size after a keyboard resize', fakeAsync(() => {
      open();
      key('ArrowLeft');
      flush();
      expect(host.resizedValues).toEqual(['26rem']);
    }));

    it('resizes a right drawer by dragging the handle to the left', fakeAsync(() => {
      open();
      handle().dispatchEvent(pointer('pointerdown', 500));
      handle().dispatchEvent(pointer('pointermove', 450));
      flush();
      expect((query('cps-drawer') as HTMLElement).style.width).toBe('450px');
      expect(query('cps-drawer')?.classList).toContain('cps-drawer-resizing');
      expect(host.size).toBe('25rem');

      handle().dispatchEvent(pointer('pointerup', 450));
      flush();
      expect(host.size).toBe('28.13rem');
      expect(host.resizedValues).toEqual(['28.13rem']);
      expect(query('cps-drawer')?.classList).not.toContain(
        'cps-drawer-resizing'
      );
    }));

    it('resizes a left drawer by dragging the handle to the right', fakeAsync(() => {
      host.position = 'left';
      open();
      handle().dispatchEvent(pointer('pointerdown', 400));
      handle().dispatchEvent(pointer('pointermove', 440));
      handle().dispatchEvent(pointer('pointerup', 440));
      flush();
      expect(host.size).toBe('27.5rem');
    }));

    it('resizes a bottom drawer by dragging the handle up', fakeAsync(() => {
      host.position = 'bottom';
      open();
      handle().dispatchEvent(pointer('pointerdown', 0, 500));
      handle().dispatchEvent(pointer('pointermove', 0, 450));
      handle().dispatchEvent(pointer('pointerup', 0, 450));
      flush();
      expect(host.size).toBe('21.88rem');
    }));

    it('clamps a drag to the minimum and maximum size', fakeAsync(() => {
      open();
      handle().dispatchEvent(pointer('pointerdown', 500));
      handle().dispatchEvent(pointer('pointermove', 5000));
      handle().dispatchEvent(pointer('pointerup', 5000));
      flush();
      expect(host.size).toBe('12rem');

      handle().dispatchEvent(pointer('pointerdown', 500));
      handle().dispatchEvent(pointer('pointermove', -5000));
      handle().dispatchEvent(pointer('pointerup', -5000));
      flush();
      expect(host.size).toBe('64rem');
    }));

    it('ignores pointer movement when no drag is in progress', fakeAsync(() => {
      open();
      handle().dispatchEvent(pointer('pointermove', 300));
      flush();
      expect(host.size).toBe('25rem');
    }));

    it('ignores non-primary pointer buttons', fakeAsync(() => {
      open();
      handle().dispatchEvent(pointer('pointerdown', 500, 0, 2));
      handle().dispatchEvent(pointer('pointermove', 450));
      flush();
      expect(query('cps-drawer')?.classList).not.toContain(
        'cps-drawer-resizing'
      );
    }));

    it('ends a drag when the pointer is cancelled', fakeAsync(() => {
      open();
      handle().dispatchEvent(pointer('pointerdown', 500));
      handle().dispatchEvent(pointer('pointermove', 450));
      handle().dispatchEvent(pointer('pointercancel', 450));
      flush();
      expect(host.size).toBe('28.13rem');
    }));
  });
});

describe('CpsDrawerComponent without optional services', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: CPS_FOCUS_SERVICE, useValue: null },
        { provide: CPS_ROOT_FONT_SIZE_SERVICE, useValue: null }
      ]
    }).compileComponents();

    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 400, height: 300 } as DOMRect);
    jest.spyOn(DomHandler, 'isVisible').mockReturnValue(true);

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
  });

  afterEach(() => {
    host.visible = false;
    fixture.destroy();
    jest.restoreAllMocks();
  });

  it('opens, then restores focus directly on close', fakeAsync(() => {
    document.body.appendChild(fixture.nativeElement);
    const trigger = fixture.nativeElement.querySelector(
      '[data-testid="trigger"]'
    ) as HTMLElement;
    trigger.focus();

    host.visible = true;
    fixture.detectChanges();
    fixture.detectChanges();
    tick(10);
    expect(host.shownCount).toBe(1);

    host.visible = false;
    fixture.detectChanges();
    fixture.detectChanges();
    tick(10);
    expect(document.activeElement).toBe(trigger);
    document.body.removeChild(fixture.nativeElement);
  }));

  it('falls back to a 16px root font size when resizing', fakeAsync(() => {
    host.resizable = true;
    host.visible = true;
    fixture.detectChanges();
    fixture.detectChanges();
    tick(10);

    fixture.nativeElement
      .querySelector('[data-testid="cps-drawer-resize-handle"]')
      .dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          bubbles: true,
          cancelable: true
        })
      );
    fixture.detectChanges();
    fixture.detectChanges();
    tick(10);
    expect(host.size).toBe('26rem');
  }));
});
