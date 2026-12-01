export interface WidgetDefinition {
  id: string;
  name: string;
  displayName?: string;
  lens: string;
  summary: string;
  type: string;
  sourceFile?: string;
  selectors?: string[];
  forceVisibleSelectors?: string[];
  component?: unknown;
  inputs?: Record<string, unknown>;
}
