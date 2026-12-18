import {
  clearCpsZIndex,
  getCpsZIndex,
  getCurrentCpsZIndex,
  setCpsZIndex
} from './z-index-utils';

describe('z-index-utils', () => {
  let elements: HTMLElement[];

  const makeElement = (): HTMLElement => {
    const element = document.createElement('div');
    elements.push(element);
    return element;
  };

  beforeEach(() => {
    elements = [];
  });

  afterEach(() => {
    // The registry is a module-level singleton, so every registration has to be
    // released or it leaks into the next test.
    elements.forEach((element) => clearCpsZIndex(element));
  });

  describe('getCpsZIndex', () => {
    it('should return 0 for a nullish element', () => {
      expect(getCpsZIndex(null)).toBe(0);
      expect(getCpsZIndex(undefined)).toBe(0);
    });

    it('should return 0 for an element with no z-index set', () => {
      expect(getCpsZIndex(makeElement())).toBe(0);
    });
  });

  describe('setCpsZIndex', () => {
    it('should write an inline z-index above the given base', () => {
      const element = makeElement();
      setCpsZIndex('modal', element, 1100);

      expect(getCpsZIndex(element)).toBeGreaterThan(1100);
    });

    it('should not throw for a nullish element', () => {
      expect(() => setCpsZIndex('modal', null, 1100)).not.toThrow();
      expect(() => setCpsZIndex('modal', undefined, 1100)).not.toThrow();
    });

    it('should stack a later element above an earlier one in the same layer', () => {
      const below = makeElement();
      const above = makeElement();
      setCpsZIndex('modal', below, 1100);
      setCpsZIndex('modal', above, 1100);

      expect(getCpsZIndex(above)).toBeGreaterThan(getCpsZIndex(below));
    });

    it('should stack a different layer above an already registered one', () => {
      const modal = makeElement();
      const overlay = makeElement();
      setCpsZIndex('modal', modal, 1100);
      setCpsZIndex('overlay', overlay, 1000);

      expect(getCpsZIndex(overlay)).toBeGreaterThan(getCpsZIndex(modal));
    });
  });

  describe('getCurrentCpsZIndex', () => {
    it('should report the topmost registered z-index', () => {
      const element = makeElement();
      setCpsZIndex('modal', element, 1100);

      expect(getCurrentCpsZIndex()).toBe(getCpsZIndex(element));
    });

    it('should fall back to the layer below once the topmost one is cleared', () => {
      const below = makeElement();
      const above = makeElement();
      setCpsZIndex('modal', below, 1100);
      const belowZIndex = getCpsZIndex(below);
      setCpsZIndex('modal', above, 1100);

      clearCpsZIndex(above);

      expect(getCurrentCpsZIndex()).toBe(belowZIndex);
    });
  });

  describe('clearCpsZIndex', () => {
    it('should remove the inline z-index', () => {
      const element = makeElement();
      setCpsZIndex('modal', element, 1100);

      clearCpsZIndex(element);

      expect(element.style.zIndex).toBe('');
      expect(getCpsZIndex(element)).toBe(0);
    });

    it('should not throw for a nullish element', () => {
      expect(() => clearCpsZIndex(null)).not.toThrow();
      expect(() => clearCpsZIndex(undefined)).not.toThrow();
    });
  });
});
