# Third-party notice: PrimeNG

The code in this directory (`projects/cps-ui-kit/src/lib/primeng-temp/`) is vendored
from [PrimeNG](https://github.com/primefaces/primeng), the last MIT-licensed release
of that project.

- **Source repository**: https://github.com/primefaces/primeng
- **Tag**: `21.1.9`
- **Commit**: `c493b1c6d9f7cdffbe1c4dc195493dd73d733593`
- **Fetched**: 2026-07-13
- **Vendored from**: `packages/primeng/src/<module>/` in the upstream repository

PrimeNG dropped MIT licensing starting with major version 22 (see
https://primeui.dev/nextchapter). Version 21.1.9 is the final MIT release, and remains
MIT "forever" per PrimeTek's own announcement — this vendored copy is legitimately
licensed. This directory exists so `cps-ui-kit` no longer depends on the `primeng` npm
package at all, avoiding any future dependency on PrimeNG's post-v21 commercial/community
license terms.

This directory contains the 360 files of the 37 PrimeNG modules that `cps-ui-kit`'s
components transitively depend on. It excludes files that are never actually referenced:
whole `types/<component>/` directories for components that aren't vendored (`chart`,
`contextmenu`, `dataview`, `multiselect`, `password`, `picklist`, `textarea`), a few
orphaned `index.ts` stubs shadowed by the `public_api.ts` that every real consumer
resolves through instead, 27 icon components never rendered by any exposed feature,
one vestigial icon import (`FilterSlashIcon`) never actually rendered despite being
imported, and `ContextMenuService` (for wiring a `<p-contextMenu>` overlay that isn't
used anywhere).

This code in turn depends on `@primeuix/utils`, `@primeuix/styled`, and
`@primeuix/motion` (design-token/styling and motion helpers from the same PrimeTek
organization) — those are also vendored locally rather than kept as npm dependencies;
see `../primeuix-temp/NOTICE.md`.

## License

The code in this directory is licensed under the MIT License, reproduced below verbatim
from upstream's `LICENSE.md` (scoped to the "PRIMENG COMMUNITY VERSIONS LICENSE" section
only — upstream's `LICENSE.md` also bundles a separate commercial "PRIMENG LTS VERSIONS
LICENSE" for `-lts`-suffixed packages, which does not apply here; nothing in this
directory was sourced from an `-lts` package).

```
The MIT License (MIT)

Copyright (c) 2016-2026 PrimeTek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Modifications

Per the MIT license's own terms and Apache-2.0 §4(b) of this repository's own license
(this repository is Apache-2.0 licensed; see the root [LICENSE](../../../../../LICENSE)),
every file in this directory carries a header comment identifying its original upstream
path and noting it was modified. Modifications 1–7 below don't change runtime behavior —
they are type-checking or module-resolution adjustments needed to compile unmodified
upstream logic under this repository's stricter tooling. Modifications 8 and 9 are the
runtime changes: an accessibility fix and a form-registration fix:

1. **Import paths rewritten.** Every `primeng/<module>` import specifier is a relative
   path pointing at the corresponding vendored file (there is no `primeng` npm package
   installed in this repository).
2. **`// @ts-nocheck` on every file.** This repository's `tsconfig.json` is considerably
   stricter than PrimeNG's own (`strict`, `noImplicitOverride`, `noUnusedLocals`/
   `noUnusedParameters`, etc.), which PrimeNG's own code wasn't written against.
3. **A small number of shared-helper types widened** (never narrowed) to match how
   they're actually used at runtime, where a single root-cause type was responsible for
   many downstream Angular template type errors:
   - `BaseComponent.cx()` (`basecomponent/basecomponent.ts`) always returns `string`
     instead of `string | undefined`.
   - A few `@Input()`/`input()` types in `autofocus.ts`, `togglebutton.ts`, and
     `badge.ts` widened to include `| undefined`.
   - `button.ts`: `Button.buttonProps` and `ButtonDirective.buttonProps` widened to
     `ButtonProps | undefined` — neither `<p-button>` nor `pButton` is ever bound with
     `[buttonProps]` anywhere in this codebase, so the property is genuinely `undefined`
     unless a future consumer sets it explicitly.
4. **`$any(...)` casts at template expressions and `@HostListener` argument strings**
   (across `table.ts`, `treetable.ts`, `tree.ts`, `datepicker.ts`, `overlay.ts`,
   `select.ts`, `scroller.ts`, `paginator.ts`, `inputnumber.ts`) where Angular's
   `strictTemplates` (enabled here, not upstream) flags a type mismatch that
   `@ts-nocheck` can't suppress (Angular's template type-checker runs a separate
   synthetic check that ignores the source file's `@ts-nocheck` pragma). `$any()` is
   Angular's own documented escape hatch for this — type-checking only, zero runtime
   effect. A couple of these reproduce pre-existing upstream quirks verbatim rather than
   "fixing" them — e.g. `treetable.ts`'s non-virtual-scroll branch references a
   `serializedValue` property that doesn't exist on that component either here or
   upstream; both resolve it to `undefined` at runtime the same way.
5. **One dead template binding removed**, in `table.ts`'s `ColumnFilterFormElement`:
   `[showButtons]="showButtons"` was bound to a property that only exists as a
   read-only getter (not an `@Input()`) on that component in both upstream and here, so
   it was already an inert no-op — the getter still independently derives its value via
   DI from `colFilter`.
6. **One structural template rewrite**, in `tree.ts`'s empty-state block: upstream's
   `*ngIf="cond; else emptyFilter"` paired with a separately-referenced
   `<ng-template #emptyFilter>` doesn't resolve correctly in this compiler
   configuration. Rewritten using equivalent `@if (cond) { … } @else { … }` block
   syntax with the same two branches and condition — behaviorally identical.
7. **A few genuinely-unnecessary `?.` operators removed**, where the operand is
   provably always defined at runtime: `table.ts`'s `filterButtonProps?.` (5 sites —
   `filterButtonProps` has a full default object value so is never `undefined`; the
   deeper `popover?.x` chains were kept, since `popover`'s own type legitimately allows
   `undefined`), and `tree.ts`'s `$event.target?.value` (a native DOM event bound
   directly on a static element guarantees a non-null `target`).

8. **`aria-disabled` on disabled date picker cells**, in `datepicker/datepicker.ts`. Upstream
   greys out days, months and years that can't be picked (the `p-disabled` class) without
   telling assistive technology, so screen readers announce them as available and axe
   reports their grey text as a contrast failure (disabled controls are exempt from WCAG
   1.4.3, but only if they are marked as disabled). Each day, month and year cell now gets
   `aria-disabled="true"` under exactly the condition that sets its `p-disabled` class:
   `$disabled() || !date.selectable` for days, `isMonthDisabled(i)` for months and
   `isYearDisabled(y)` for years. `aria-disabled` isn't supported on elements without a
   role, so the day, month and year `<span>`s get `role="button"` — they are already
   focusable and select on click, Enter and Space. The day's `<td>` (a `gridcell` inside
   the `role="grid"` table) is marked too, unless it is an empty other-month cell
   (`showOtherMonths` off). Month and year cells also get an `aria-label` with their
   visible text, because the selected one contains a hidden live region repeating it,
   which would otherwise double its accessible name ("Mar Mar"). Selection and keyboard
   logic are unchanged.

9. **`ngModelOptions` marking internal `ngModel` bindings standalone**, in
   `table/table.ts` (8 sites), `paginator/paginator.ts` (3), `treetable/treetable.ts` (2),
   `tree/tree.ts` (1) and `selectbutton/selectbutton.ts` (1). Each of these drives a
   control that belongs to the component itself — a table's row and header selection
   checkboxes and radio button, its filter operator, match-mode and value inputs, the
   paginator's jump-to-page and rows-per-page controls, a tree node's checkbox, and a
   select button's toggle. None of them is part of the consumer's form, but `NgModel`
   registers with whatever `ControlContainer` it can reach, so rendering any of these
   components inside a `[formGroup]` made them try to join that form. Angular 22 reports
   that as NG01354 ("ngModel on a form control inside a child component cannot register
   with the FormGroupDirective"). Marking these internal controls standalone explicitly
   opts them out of consumer form registration. Three of the sites do bind `[name]`,
   which `NgModel` reads as the name to register under — that binding is still forwarded
   to the component's own `name` input, and from there to the native input, so DOM-level radio
   grouping and accessible naming are unchanged. `cps-ui-kit`'s own templates already
   mark every one of their `ngModel` bindings standalone; this brings the vendored
   components in line with them.

No other changes were made. Component logic, styles, and public APIs are otherwise
unmodified from PrimeNG 21.1.9.
