import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { DomHandler } from '../../primeng-temp/dom/public_api';
import { PrimeNG } from '../../primeng-temp/config/public_api';
import { ZIndexUtils } from '../../primeng-temp/utils/public_api';
import { CPS_FOCUS_SERVICE } from '../../services/cps-focus/cps-focus.service';
import { CPS_ROOT_FONT_SIZE_SERVICE } from '../../services/cps-root-font-size/cps-root-font-size.service';
import { generateUniqueId } from '../../utils/internal/accessibility-utils/accessibility-utils';
import {
  convertSize,
  parseSize
} from '../../utils/internal/size-utils/size-utils';
import { CpsButtonComponent } from '../cps-button/cps-button.component';

/**
 * CpsDrawerPosition is used to define the edge of the screen the drawer is attached to.
 * @group Types
 */
export type CpsDrawerPosition = 'left' | 'right' | 'top' | 'bottom';

/**
 * CpsDrawerHeadingLevel is used to define the heading level of the drawer title.
 * @group Types
 */
export type CpsDrawerHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * CpsDrawerAppendTo is used to define where the drawer is attached in the DOM.
 * @group Types
 */
export type CpsDrawerAppendTo = 'self' | 'body' | HTMLElement;

/**
 * Marks an ng-template as the drawer body. Unlike projected content, the template is only
 * instantiated while the drawer is open and is destroyed when it closes.
 */
@Directive({ selector: 'ng-template[cpsDrawerContent]' })
export class CpsDrawerContentDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

const RESIZE_STEP_REM = 1;

// Left mouse button, touch or pen contact
const PRIMARY_BUTTON = 0;

let scrollLockCount = 0;

/**
 * CpsDrawerComponent is a panel that slides in from an edge of the screen and overlays the page.
 * Content projected into the component is placed in the drawer body. Elements marked with the
 * `cpsDrawerHeader` attribute are placed in the header next to the title and elements marked
 * with the `cpsDrawerFooter` attribute are placed in the footer. To create the body only while
 * the drawer is open, wrap it in `<ng-template cpsDrawerContent>`.
 * @group Components
 */
@Component({
  selector: 'cps-drawer',
  imports: [CpsButtonComponent, NgTemplateOutlet],
  templateUrl: './cps-drawer.component.html',
  styleUrl: './cps-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None
})
export class CpsDrawerComponent {
  /**
   * Determines whether the drawer is visible. Supports two-way binding.
   * @group Props
   * @default false
   */
  visible = model(false);

  /**
   * Edge of the screen the drawer is attached to.
   * @group Props
   * @default right
   */
  position = input<CpsDrawerPosition>('right');

  /**
   * Title displayed in the header of the drawer.
   * @group Props
   * @default ''
   */
  headerTitle = input('');

  /**
   * Heading level of the title, exposed to assistive technologies.
   * @group Props
   * @default 2
   */
  headingLevel = input<CpsDrawerHeadingLevel>(2);

  /**
   * Accessible name of the drawer, used when there is no headerTitle.
   * @group Props
   * @default ''
   */
  ariaLabel = input('');

  /**
   * Determines whether the close button is shown in the header.
   * @group Props
   * @default true
   */
  showCloseBtn = input(true);

  /**
   * Determines whether a mask is displayed behind the drawer. A modal drawer blocks interaction
   * with the page, traps keyboard focus and prevents the page from scrolling. Regardless of this
   * setting, focus moves into the drawer when it opens and returns to the previously focused
   * element when it closes.
   * @group Props
   * @default true
   */
  modal = input(true);

  /**
   * Determines whether clicking the mask closes a modal drawer.
   * @group Props
   * @default true
   */
  dismissible = input(true);

  /**
   * Value added to the default modal z-index to stack the drawer above other layers.
   * @group Props
   * @default 0
   */
  baseZIndex = input(0);

  /**
   * Element the drawer is attached to while open. Use 'body' when an ancestor has a transform,
   * filter or z-index that would otherwise clip or cover the drawer.
   * @group Props
   * @default self
   */
  appendTo = input<CpsDrawerAppendTo>('self');

  /**
   * Class added to the drawer panel.
   * @group Props
   * @default ''
   */
  drawerClass = input('');

  /**
   * Inline style of the drawer panel. Size is controlled by the size inputs.
   * @group Props
   * @default null
   */
  drawerStyle = input<Record<string, string | number> | null>(null);

  /**
   * Inline style of the mask.
   * @group Props
   * @default null
   */
  maskStyle = input<Record<string, string | number> | null>(null);

  /**
   * Determines whether pressing the Escape key closes the drawer.
   * @group Props
   * @default true
   */
  closeOnEscape = input(true);

  /**
   * Determines whether the drawer can be resized by the user. The resize handle is placed on the
   * edge of the drawer that faces the page.
   * @group Props
   * @default false
   */
  resizable = input(false);

  /**
   * Width of the drawer when attached to the left or right edge, height of the drawer when
   * attached to the top or bottom edge. A number denotes pixels. Supports two-way binding, the
   * value is updated in rem after the drawer has been resized.
   * @group Props
   * @default 25rem
   */
  size = model<number | string>('25rem');

  /**
   * Minimum size of the resizable drawer, accepts px, rem and % values or a number denoting pixels.
   * @group Props
   * @default 12rem
   */
  minSize = input<number | string>('12rem');

  /**
   * Maximum size of the resizable drawer, accepts px, rem and % values or a number denoting pixels.
   * @group Props
   * @default 100%
   */
  maxSize = input<number | string>('100%');

  /**
   * Callback to invoke after the drawer has been shown.
   * @param {void}
   * @group Emits
   */
  shown = output<void>();

  /**
   * Callback to invoke after the drawer has been hidden.
   * @param {void}
   * @group Emits
   */
  hidden = output<void>();

  /**
   * Callback to invoke after the user has resized the drawer.
   * @param {string} size - New size of the drawer in rem.
   * @group Emits
   */
  resized = output<string>();

  protected readonly container =
    viewChild<ElementRef<HTMLElement>>('container');

  protected readonly contentTemplate = contentChild(CpsDrawerContentDirective);

  protected readonly titleId = generateUniqueId('cps-drawer-title');

  protected readonly isHorizontal = computed(
    () => this.position() === 'left' || this.position() === 'right'
  );

  protected readonly maskClass = computed(
    () => `cps-drawer-mask cps-drawer-${this.position()}`
  );

  protected readonly enterClass = computed(
    () => `cps-drawer-enter-${this.position()}`
  );

  protected readonly leaveClass = computed(
    () => `cps-drawer-leave-${this.position()}`
  );

  protected readonly resizing = signal(false);

  protected readonly currentPx = signal(0);

  protected readonly minPx = signal(0);

  protected readonly maxPx = signal(0);

  private readonly _liveSize = signal<string | null>(null);

  protected readonly cvtSize = computed(
    () => this._liveSize() ?? convertSize(this.size())
  );

  protected readonly cvtMinSize = computed(() => convertSize(this.minSize()));

  protected readonly cvtMaxSize = computed(() => convertSize(this.maxSize()));

  protected readonly accessibleName = computed(() =>
    this.headerTitle() ? null : this.ariaLabel() || null
  );

  private readonly _document = inject(DOCUMENT);
  private readonly _primeNG = inject(PrimeNG);
  private readonly _cpsFocusService = inject(CPS_FOCUS_SERVICE);
  private readonly _cpsRootFontSizeService = inject(CPS_ROOT_FONT_SIZE_SERVICE);

  private _resizeStartPointer = 0;
  private _resizeStartPx = 0;
  private _wasVisible = false;
  private _movedMask: HTMLElement | null = null;

  constructor() {
    // Angular only removes the host on destroy, so a mask moved elsewhere must be removed by hand
    inject(DestroyRef).onDestroy(() => this._movedMask?.remove());

    // Declared before the open effect so the trap is released before focus is restored
    effect((onCleanup) => {
      const containerEl = this.container()?.nativeElement;
      if (!containerEl || !this.modal()) return;

      onCleanup(untracked(() => this._lockModal(containerEl)));
    });

    effect((onCleanup) => {
      const containerEl = this.container()?.nativeElement;
      if (!containerEl) return;

      const cleanup = untracked(() => this._onOpen(containerEl));
      onCleanup(cleanup);
    });

    effect(() => {
      const visible = this.visible();
      if (this._wasVisible && !visible) {
        untracked(() => this.hidden.emit());
      }
      this._wasVisible = visible;
    });
  }

  /**
   * Closes the drawer.
   * @group Method
   */
  close(): void {
    this.visible.set(false);
  }

  protected onMaskMouseDown(event: MouseEvent): void {
    if (
      this.modal() &&
      this.dismissible() &&
      event.target === event.currentTarget
    ) {
      this.close();
    }
  }

  protected onResizeStart(event: PointerEvent): void {
    const containerEl = this.container()?.nativeElement;
    if (!containerEl || event.button !== PRIMARY_BUTTON) return;

    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);

    this._measure(containerEl);
    this._resizeStartPointer = this.isHorizontal()
      ? event.clientX
      : event.clientY;
    this._resizeStartPx = this.currentPx();
    this.resizing.set(true);
  }

  protected onResizeMove(event: PointerEvent): void {
    if (!this.resizing()) return;

    const pointer = this.isHorizontal() ? event.clientX : event.clientY;
    const delta = (pointer - this._resizeStartPointer) * this._growDirection();
    const px = this._clamp(this._resizeStartPx + delta);
    this.currentPx.set(px);
    this._liveSize.set(`${px}px`);
  }

  protected onResizeEnd(): void {
    if (!this.resizing()) return;

    this.resizing.set(false);
    this._liveSize.set(null);
    if (this.currentPx() !== this._resizeStartPx) {
      this._commitSize(this.currentPx());
    }
  }

  protected onResizeKeydown(event: KeyboardEvent): void {
    let px: number;

    if (event.key === this._growKey()) {
      px = this.currentPx() + this._stepPx();
    } else if (event.key === this._shrinkKey()) {
      px = this.currentPx() - this._stepPx();
    } else if (event.key === 'Home') {
      px = this.minPx();
    } else if (event.key === 'End') {
      px = this.maxPx();
    } else {
      return;
    }

    event.preventDefault();
    this._commitSize(this._clamp(px));
  }

  private _lockModal(containerEl: HTMLElement): () => void {
    scrollLockCount++;
    this._document.body.classList.add('cps-drawer-scroll-locked');
    const teardownFocusTrap = this._cpsFocusService?.trapFocus(
      containerEl,
      (el) => DomHandler.getFocusableElements(el)
    );

    return () => {
      teardownFocusTrap?.();
      if (--scrollLockCount === 0) {
        this._document.body.classList.remove('cps-drawer-scroll-locked');
      }
    };
  }

  private _onOpen(containerEl: HTMLElement): () => void {
    const previouslyFocused = this._document.activeElement as HTMLElement;
    const openedByKeyboard = this._cpsFocusService?.isKeyboard() ?? false;

    // The fixed mask is its own stacking context, so it must carry the z-index
    const maskEl = containerEl.parentElement as HTMLElement;
    const appendTo = this.appendTo();
    if (appendTo !== 'self') {
      (appendTo === 'body' ? this._document.body : appendTo).appendChild(
        maskEl
      );
      this._movedMask = maskEl;
    }
    ZIndexUtils.set(
      'modal',
      maskEl,
      this.baseZIndex() + this._primeNG.zIndex.modal
    );
    this._measure(containerEl);

    if (!this.headerTitle() && !this.ariaLabel()) {
      console.warn(
        'CpsDrawerComponent: drawer has no accessible name. Provide headerTitle or ariaLabel.'
      );
    }

    const onKeydown = (event: KeyboardEvent) => {
      if (
        !this.closeOnEscape() ||
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        ZIndexUtils.get(maskEl) !== ZIndexUtils.getCurrent()
      )
        return;
      event.preventDefault();
      this.close();
    };
    this._document.addEventListener('keydown', onKeydown);

    const focusTimeout = setTimeout(() => this._focusInitial(containerEl));
    this.shown.emit();

    return () => {
      clearTimeout(focusTimeout);
      this._document.removeEventListener('keydown', onKeydown);
      // Keep the inline z-index: the mask stays in the DOM until animate.leave ends
      ZIndexUtils.revertZIndex(ZIndexUtils.get(maskEl));

      if (previouslyFocused?.isConnected) {
        if (this._cpsFocusService) {
          this._cpsFocusService.focusElement(
            previouslyFocused,
            openedByKeyboard
          );
        } else {
          previouslyFocused.focus();
        }
      }
    };
  }

  private _commitSize(px: number): void {
    this.currentPx.set(px);
    const rem = `${Math.round((px / this._rootFontSizePx) * 100) / 100}rem`;
    this.size.set(rem);
    this.resized.emit(rem);
  }

  private _measure(containerEl: HTMLElement): void {
    const rect = containerEl.getBoundingClientRect();
    this.currentPx.set(
      Math.round(this.isHorizontal() ? rect.width : rect.height)
    );

    const view = this._document.defaultView;
    const viewportPx = this.isHorizontal()
      ? view?.innerWidth || 0
      : view?.innerHeight || 0;
    this.minPx.set(this._toPx(this.minSize(), viewportPx, 0));
    this.maxPx.set(this._toPx(this.maxSize(), viewportPx, viewportPx));
  }

  private _clamp(px: number): number {
    return Math.round(Math.min(Math.max(px, this.minPx()), this.maxPx()));
  }

  private _toPx(
    size: number | string,
    viewportPx: number,
    fallback: number
  ): number {
    const parsed = parseSize(convertSize(size));
    if (!parsed) return fallback;
    switch (parsed.unit) {
      case 'px':
        return parsed.value;
      case '%':
        return (parsed.value / 100) * viewportPx;
      default:
        return parsed.value * this._rootFontSizePx;
    }
  }

  // Dragging the handle towards the page grows the drawer, away from the page shrinks it
  private _growDirection(): 1 | -1 {
    return this.position() === 'left' || this.position() === 'top' ? 1 : -1;
  }

  private _growKey(): string {
    switch (this.position()) {
      case 'left':
        return 'ArrowRight';
      case 'right':
        return 'ArrowLeft';
      case 'top':
        return 'ArrowDown';
      default:
        return 'ArrowUp';
    }
  }

  private _shrinkKey(): string {
    switch (this.position()) {
      case 'left':
        return 'ArrowLeft';
      case 'right':
        return 'ArrowRight';
      case 'top':
        return 'ArrowUp';
      default:
        return 'ArrowDown';
    }
  }

  private _stepPx(): number {
    return RESIZE_STEP_REM * this._rootFontSizePx;
  }

  private get _rootFontSizePx(): number {
    return this._cpsRootFontSizeService?.fontSize() || 16;
  }

  private _focusInitial(containerEl: HTMLElement): void {
    if (!containerEl.isConnected) return;
    const focusable: HTMLElement[] =
      DomHandler.getFocusableElements(containerEl);
    (focusable[0] ?? containerEl).focus();
  }
}
