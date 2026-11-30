export const drawerExamples: Record<string, { html: string; ts?: string }> = {
  rightDrawer: {
    html: `
<cps-button label="Open drawer" (clicked)="visible = true"></cps-button>
<cps-drawer [(visible)]="visible" headerTitle="Drawer title" size="25rem">
  <!-- Created on open, destroyed on close, so the form resets each time -->
  <ng-template cpsDrawerContent>
    <div style="display: flex; flex-direction: column; gap: 1.25rem;">
      <cps-input label="Full name" placeholder="Jane Doe"></cps-input>
      <cps-input label="Email" placeholder="jane@example.com"></cps-input>
      <cps-select label="Role" [options]="roles" placeholder="Select a role"></cps-select>
      <cps-textarea label="Notes" placeholder="Anything else we should know?" [rows]="4"></cps-textarea>
    </div>
  </ng-template>
  <div cpsDrawerFooter style="display: flex; justify-content: flex-end; gap: 0.5rem;">
    <cps-button label="Cancel" type="borderless" (clicked)="visible = false"></cps-button>
    <cps-button label="Save" (clicked)="visible = false"></cps-button>
  </div>
</cps-drawer>`,
    ts: `
import {
  CpsButtonComponent,
  CpsDrawerComponent,
  CpsDrawerContentDirective,
  CpsInputComponent,
  CpsSelectComponent,
  CpsTextareaComponent
} from 'cps-ui-kit';

@Component({
  imports: [
    CpsButtonComponent,
    CpsDrawerComponent,
    CpsDrawerContentDirective,
    CpsInputComponent,
    CpsSelectComponent,
    CpsTextareaComponent
  ]
})
export class RightDrawerExampleComponent {
  visible = false;

  roles = [
    { label: 'Administrator', value: 'admin' },
    { label: 'Editor', value: 'editor' },
    { label: 'Viewer', value: 'viewer' }
  ];
}`
  },

  positions: {
    html: `
<cps-button label="Left" (clicked)="leftVisible = true"></cps-button>
<cps-button label="Top" (clicked)="topVisible = true"></cps-button>
<cps-button label="Bottom" (clicked)="bottomVisible = true"></cps-button>

<cps-drawer [(visible)]="leftVisible" position="left" headerTitle="Left drawer">
  <div style="display: flex; flex-direction: column; gap: 1.25rem;">
    <cps-switch label="Show archived items"></cps-switch>
    <cps-switch label="Only my items"></cps-switch>
    <cps-switch label="Include drafts"></cps-switch>
  </div>
</cps-drawer>
<cps-drawer [(visible)]="topVisible" position="top" size="15rem" headerTitle="Top drawer">
  <p>Top drawer content.</p>
</cps-drawer>
<cps-drawer [(visible)]="bottomVisible" position="bottom" size="15rem" headerTitle="Bottom drawer">
  <p>Bottom drawer content.</p>
</cps-drawer>`,
    ts: `
import { CpsButtonComponent, CpsDrawerComponent } from 'cps-ui-kit';

@Component({
  imports: [CpsButtonComponent, CpsDrawerComponent]
})
export class PositionsExampleComponent {
  leftVisible = false;
  topVisible = false;
  bottomVisible = false;
}`
  },

  resizable: {
    html: `
<cps-button label="Open resizable drawer" (clicked)="visible = true"></cps-button>
<cps-drawer
  [(visible)]="visible"
  [resizable]="true"
  minSize="15rem"
  maxSize="60%"
  headerTitle="Resizable drawer">
  <p>Drag the edge or focus it and use the arrow keys, Home and End.</p>
</cps-drawer>`
  },

  nonModal: {
    html: `
<cps-button label="Open non-modal drawer" (clicked)="visible = true"></cps-button>
<cps-drawer [(visible)]="visible" [modal]="false" headerTitle="Non-modal drawer">
  <p>The page behind stays interactive while you write.</p>
  <cps-textarea label="Quick note" placeholder="Write a note" [rows]="6"></cps-textarea>
</cps-drawer>`
  },

  persistent: {
    html: `
<cps-button label="Open persistent drawer" (clicked)="visible = true"></cps-button>
<cps-drawer
  [(visible)]="visible"
  [dismissible]="false"
  [closeOnEscape]="false"
  [showCloseBtn]="false"
  headerTitle="Persistent drawer">
  <p>This drawer can only be closed from within.</p>
  <div cpsDrawerFooter style="display: flex; justify-content: flex-end;">
    <cps-button label="Done" (clicked)="visible = false"></cps-button>
  </div>
</cps-drawer>`
  }
};
