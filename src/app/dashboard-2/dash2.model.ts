import { Type } from '@angular/core';
import { MOCK_EXECUTIVE_DATA } from '../../services/mock-data';

/**
 * Dashboard 2 = the client's original widgets, same data & logic, modern skin (DESIGN.md).
 * Each group file registers its widgets here; the page wraps each one in <cq-w2-frame>.
 */
export type Dash2Section = 'posture' | 'threats' | 'planning' | 'gaps' | 'breakdowns' | 'frameworks';
export type Dash2Size = 'sm' | 'md' | 'lg' | 'xl' | 'full'; // 3 / 4 / 6 / 8 / 12 of 12 columns on desktop

export interface Dash2Widget {
  id: string;
  /** Title exactly as the client knows it (legacy picker name, cleaned up). */
  title: string;
  /** One-line plain-English description shown under the title. */
  subtitle: string;
  /** Icon name from cq-icon (DESIGN.md §7). */
  icon: string;
  /** Lens/source chip, e.g. "Executive v60". */
  lens: string;
  section: Dash2Section;
  size: Dash2Size;
  component: Type<unknown>;
  /** Optional inputs passed to the component. */
  inputs?: Record<string, unknown>;
}

export const DASH2_SECTIONS: Array<{ key: Dash2Section; title: string; hint: string }> = [
  { key: 'posture', title: 'Executive posture', hint: 'Where we stand overall' },
  { key: 'threats', title: 'Threats & priorities', hint: 'What is coming at us and what to do first' },
  { key: 'planning', title: 'Planning, cost & resourcing', hint: 'What it takes to close the gaps' },
  { key: 'gaps', title: 'Gap analysis & remediation', hint: 'The work itself' },
  { key: 'breakdowns', title: 'Posture breakdowns', hint: 'Coverage sliced by tag' },
  { key: 'frameworks', title: 'Frameworks', hint: 'MITRE ATT&CK, D3FEND and Unified Kill Chain' },
];

/** Read a legacy endpoint payload unchanged, e.g. endpoint('control-type-mix'). */
export function endpoint<T = any>(name: string): T {
  return (MOCK_EXECUTIVE_DATA as Record<string, any>)[`/executive-dashboard/${name}`] as T;
}
