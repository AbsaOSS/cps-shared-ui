import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import {
  CpsButtonComponent,
  CpsDrawerComponent,
  CpsDrawerContentDirective,
  CpsInputComponent,
  CpsSelectComponent,
  CpsSwitchComponent,
  CpsTextareaComponent
} from 'cps-ui-kit';
import { ComponentDocsViewerComponent } from '../../components/component-docs-viewer/component-docs-viewer.component';
import { CodeExampleComponent } from '../../components/code-example/code-example.component';
import ComponentData from '../../api-data/cps-drawer.json';
import { drawerExamples } from './drawer-page.examples';

@Component({
  selector: 'app-drawer-page',
  imports: [
    CpsDrawerComponent,
    CpsDrawerContentDirective,
    CpsButtonComponent,
    CpsInputComponent,
    CpsSelectComponent,
    CpsSwitchComponent,
    CpsTextareaComponent,
    ComponentDocsViewerComponent,
    CodeExampleComponent
  ],
  templateUrl: './drawer-page.component.html',
  styleUrl: './drawer-page.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'composition-page' }
})
export class DrawerPageComponent {
  componentData = ComponentData;
  readonly examples = drawerExamples;

  readonly roles = [
    { label: 'Administrator', value: 'admin' },
    { label: 'Editor', value: 'editor' },
    { label: 'Viewer', value: 'viewer' }
  ];

  rightVisible = signal(false);
  leftVisible = signal(false);
  topVisible = signal(false);
  bottomVisible = signal(false);
  resizableVisible = signal(false);
  nonModalVisible = signal(false);
  persistentVisible = signal(false);
}
