import { Type } from '@angular/core';

/**
 * Dashboard 3 = curated client widgets, visual-first (skill: cyq-visual-craft).
 * Same data and logic as the client widgets (see Dashboard 2 ports for faithful logic);
 * new presentation: visuals lead, text captions, computed insights, animated icons.
 */
export interface Dash3Widget {
  id: string;
  order: number;          // position in the bento grid
  title: string;
  subtitle: string;
  icon: string;
  lens: string;
  cols: 4 | 5 | 6 | 7 | 8 | 12; // desktop span of 12
  rows?: 1 | 2;           // desktop row span (pairs a tall widget with two stacked shorter ones)
  component: Type<unknown>;
  inputs?: Record<string, unknown>;
}
