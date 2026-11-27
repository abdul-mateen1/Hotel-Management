// Called by the ChartCrosshair carrier as the chart reads or registers it (core/carriers/roles.ts `CARRIER_ENABLE`): using one is what
// bundles the crosshair view (crosshair.ts).
import { ChartCrosshairView } from "./crosshair";
import { registerCrosshair } from "./features";

export const enableCrosshair = () => {
  registerCrosshair({ create: () => new ChartCrosshairView() });
};
