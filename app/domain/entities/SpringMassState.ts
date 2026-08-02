import type { SystemOrientation } from "./SystemOrientation";
import type { SpringMassModel } from "./SpringMassModel";

export interface SpringMassState extends SpringMassModel {
  readonly orientation: SystemOrientation;
  readonly massKg: number;
  readonly stiffnessNPerM: number;
  readonly dampingNsPerM: number;
  readonly frictionCoefficient: number;
  readonly youngModulusGPa: number;
  readonly poissonRatio: number;
  readonly materialDensityKgPerM3: number;
  readonly wireDiameterMm: number;
  readonly meanCoilDiameterMm: number;
  readonly activeCoilCount: number;
  readonly freeLengthMm: number;
  readonly initialPositionM: number;
  readonly initialVelocityMPerS: number;
}
