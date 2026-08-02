import {
  ANGULAR_FREQUENCY_DIVISOR,
  CIRCULAR_AREA_DIVISOR,
  EFFECTIVE_SPRING_MASS_DIVISOR,
  GIGAPASCALS_TO_PASCALS,
  HELICAL_STIFFNESS_DIVISOR,
  INACTIVE_END_COIL_COUNT,
  MILLIMETERS_PER_METER,
} from "../constants/springConstants";
import { GRAVITY_M_PER_S2 } from "../constants/simulationConstants";
import type { SpringMechanics } from "../entities/SpringMechanics";
import type { SpringMassState } from "../entities/SpringMassState";
import type { ISpringMechanicsService } from "./ISpringMechanicsService";

export class HelicalSpringMechanicsService implements ISpringMechanicsService {
  /** Derives stiffness, distributed mass, and vibration properties. */
  public calculate(state: SpringMassState): SpringMechanics {
    const geometry = this.getGeometry(state);
    const shearModulusPa = this.getShearModulus(state);
    const derivedStiffnessNPerM = shearModulusPa * geometry.wireDiameterM ** 4
      / (HELICAL_STIFFNESS_DIVISOR * geometry.meanDiameterM ** 3 * state.activeCoilCount);
    const stiffnessNPerM = state.isStiffnessDerived ? derivedStiffnessNPerM : state.stiffnessNPerM;
    return this.createResult(state, geometry, shearModulusPa, stiffnessNPerM);
  }

  private getGeometry(state: SpringMassState) {
    return {
      wireDiameterM: state.wireDiameterMm / MILLIMETERS_PER_METER,
      meanDiameterM: state.meanCoilDiameterMm / MILLIMETERS_PER_METER,
      freeLengthM: state.freeLengthMm / MILLIMETERS_PER_METER,
    };
  }

  private getShearModulus(state: SpringMassState): number {
    const youngModulusPa = state.youngModulusGPa * GIGAPASCALS_TO_PASCALS;
    return youngModulusPa / (2 * (1 + state.poissonRatio));
  }

  private createResult(state: SpringMassState, geometry: ReturnType<HelicalSpringMechanicsService["getGeometry"]>, shearModulusPa: number, stiffnessNPerM: number): SpringMechanics {
    const springMassKg = this.getSpringMass(state, geometry);
    const movingSpringMassKg = state.isSpringMassIncluded ? springMassKg / EFFECTIVE_SPRING_MASS_DIVISOR : 0;
    const effectiveMassKg = state.massKg + movingSpringMassKg;
    const naturalFrequencyHz = Math.sqrt(stiffnessNPerM / effectiveMassKg) / ANGULAR_FREQUENCY_DIVISOR;
    const dampingRatio = state.dampingNsPerM / (2 * Math.sqrt(stiffnessNPerM * effectiveMassKg));
    const solidLengthM = (state.activeCoilCount + INACTIVE_END_COIL_COUNT) * geometry.wireDiameterM;
    const staticExtensionM = state.massKg * GRAVITY_M_PER_S2 / stiffnessNPerM;
    return { shearModulusPa, stiffnessNPerM, springMassKg, effectiveMassKg, naturalFrequencyHz, dampingRatio, springIndex: geometry.meanDiameterM / geometry.wireDiameterM, maximumCompressionM: geometry.freeLengthM - solidLengthM, staticExtensionM };
  }

  private getSpringMass(state: SpringMassState, geometry: ReturnType<HelicalSpringMechanicsService["getGeometry"]>): number {
    const totalCoils = state.activeCoilCount + INACTIVE_END_COIL_COUNT;
    const wireLengthM = Math.PI * geometry.meanDiameterM * totalCoils;
    const wireAreaM2 = Math.PI * geometry.wireDiameterM ** 2 / CIRCULAR_AREA_DIVISOR;
    return wireLengthM * wireAreaM2 * state.materialDensityKgPerM3;
  }
}
