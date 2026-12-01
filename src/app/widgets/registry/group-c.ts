import { WidgetDef } from '../widget.model';
import { C2RiskRemovedResidualComponent } from '../../dashboard-2/widgets/c/risk-removed-residual.component';

/** Group C: see registry/index.ts for which families belong here. */
export const GROUP_C: WidgetDef[] = [
  // Risk Removed vs Residual (old design selected → its D2 version, which keeps the old layout)
  {
    id: 'cyq-riskrvr-1-rvr', code: 'CyQ-RiskRvR-1-RvR', name: 'Risk removed vs residual risk', family: 'Risk Removed vs Residual',
    summary: 'Share of controls with risk removed, partly mitigated or unmitigated', icon: 'shield',
    size: { w: 8, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2RiskRemovedResidualComponent, inputs: { part: 'rvr' }, source: 'old',
  },
  {
    id: 'cyq-riskrvr-2-er', code: 'CyQ-RiskRvR-2-ER', name: 'Effort required', family: 'Risk Removed vs Residual',
    summary: 'Man-days to close partial and unmitigated controls, by risk band', icon: 'bolt',
    size: { w: 8, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2RiskRemovedResidualComponent, inputs: { part: 'effort' }, source: 'old',
  },
];
