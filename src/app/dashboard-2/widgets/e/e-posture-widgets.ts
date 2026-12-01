import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EPostureListComponent } from './e-posture-list.component';

/* Thin wrappers: one per legacy "pass rate by tag" widget, all sharing EPostureListComponent. */

const STYLES = [':host { display: block; min-width: 0; height: 100%; }'];

/** Legacy: cyq-config-category-posture (endpoint config-category-posture). */
@Component({
  selector: 'e-config-category-posture', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EPostureListComponent], styles: STYLES,
  template: `<e-posture-list source="config-category-posture" noun="categories" emptyText="No config category tags recorded for this domain." />`,
})
export class EConfigCategoryPostureComponent {}

/** Legacy: cyq-feature-posture (endpoint feature-posture). */
@Component({
  selector: 'e-feature-posture', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EPostureListComponent], styles: STYLES,
  template: `<e-posture-list source="feature-posture" noun="features" [hideEmptyDrawer]="true" emptyText="No feature data available for the selected scope." />`,
})
export class EFeaturePostureComponent {}

/** Legacy: cyq-threat-category-coverage (endpoint threat-category-coverage). */
@Component({
  selector: 'e-threat-category-coverage', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EPostureListComponent], styles: STYLES,
  template: `<e-posture-list source="threat-category-coverage" noun="threat categories" emptyText="No threat coverage tags recorded for this selection." />`,
})
export class EThreatCategoryCoverageComponent {}

/** Legacy: cyq-exposure-surface (endpoint exposure-surface). */
@Component({
  selector: 'e-exposure-surface', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EPostureListComponent], styles: STYLES,
  template: `<e-posture-list source="exposure-surface" noun="surfaces" emptyText="No exposure surface tags recorded for this selection." />`,
})
export class EExposureSurfaceComponent {}

/** Legacy: cyq-enforce-policy-tag-coverage (endpoint enforce-policy-coverage). */
@Component({
  selector: 'e-enforce-policy-coverage', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EPostureListComponent], styles: STYLES,
  template: `<e-posture-list source="enforce-policy-coverage" noun="policy rules" emptyText="No enforce policy tags recorded for this selection." />`,
})
export class EEnforcePolicyCoverageComponent {}
