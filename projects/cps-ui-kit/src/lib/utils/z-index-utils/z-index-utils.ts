import { ZIndexUtils } from '../../primeng-temp/utils/public_api';

/**
 * Stacking layer a z-index belongs to.
 *
 * Elements registered under the same layer stack incrementally; registering
 * under a different layer starts a new band above the previous one. These are
 * the layers cps-ui-kit's own overlays use.
 */
export type CpsZIndexLayer = 'modal' | 'overlay' | 'tooltip';

/**
 * Registers an element in the shared z-index registry and writes the resulting
 * value to its inline style.
 *
 * Before registering an already registered element again, call clearCpsZIndex
 * on it; otherwise its previous registry entry remains after dismissal.
 *
 * cps-ui-kit's own registry-backed overlays - dialogs, notifications, drawers
 * and menus - register here. The public cpsTooltip directive does not
 * register its popup; it only reads the registry, and its stylesheet fixes
 * its z-index at 2000, so it does not stack through these helpers. An application that renders an overlay of its
 * own (a third-party offcanvas, a custom panel) should register it through
 * these helpers rather than keep a second registry, otherwise the two cannot
 * stack against each other and a later overlay can end up underneath an
 * earlier one.
 *
 * @param layer stacking layer to register under
 * @param element element whose inline z-index is set; ignored when nullish
 * @param baseZIndex z-index the layer starts from
 */
export const setCpsZIndex = (
  layer: CpsZIndexLayer,
  element: HTMLElement | null | undefined,
  baseZIndex: number
): void => ZIndexUtils.set(layer, element, baseZIndex);

/**
 * Reads an element's current inline z-index.
 *
 * @returns the parsed z-index, or 0 when the element is nullish or unset
 */
export const getCpsZIndex = (element: HTMLElement | null | undefined): number =>
  ZIndexUtils.get(element);

/**
 * Removes an element from the shared registry and clears its inline z-index.
 *
 * Call this when the overlay is dismissed, so the layer below becomes the
 * topmost one again.
 */
export const clearCpsZIndex = (element: HTMLElement | null | undefined): void =>
  ZIndexUtils.clear(element);

/**
 * Returns the highest z-index currently registered, or 0 when nothing is.
 *
 * Useful for deciding whether an overlay is the topmost layer - for example to
 * let only the topmost one react to Escape.
 */
export const getCurrentCpsZIndex = (): number => ZIndexUtils.getCurrent();
