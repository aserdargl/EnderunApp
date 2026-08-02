import { DURATION_SECONDS } from "../domain/constants/simulationConstants";
import { MAXIMUM_ISOTROPIC_POISSON_RATIO, MINIMUM_ISOTROPIC_POISSON_RATIO } from "../domain/constants/springConstants";
import type { SimulationSample } from "../domain/entities/SimulationSample";
import type { SpringMassState } from "../domain/entities/SpringMassState";
import type { ISpringMassSolver } from "../domain/services/ISpringMassSolver";
import { failure, success, type Result } from "../shared/Result";

const INVALID_MASS_ERROR = "Mass must be greater than zero.";
const INVALID_GEOMETRY_ERROR = "Spring geometry and material values must be greater than zero.";
const INVALID_FRICTION_ERROR = "Friction coefficient must be non-negative.";
const INVALID_DAMPING_ERROR = "Damping coefficient must be non-negative.";

export class SimulateSpringMassUseCase {
  public constructor(private readonly solver: ISpringMassSolver) {}

  /** Runs a validated spring-mass-damper simulation. */
  public execute(state: SpringMassState): Result<SimulationSample[]> {
    const validation = this.validate(state);
    if (!validation.isSuccess) {
      return validation;
    }
    return success(this.solver.solve(state, DURATION_SECONDS));
  }

  private validate(state: SpringMassState): Result<SpringMassState> {
    if (state.massKg <= 0) {
      return failure(INVALID_MASS_ERROR);
    }
    if (!this.hasValidSpring(state)) {
      return failure(INVALID_GEOMETRY_ERROR);
    }
    if (state.isDampingIncluded && state.dampingNsPerM < 0) return failure(INVALID_DAMPING_ERROR);
    if (state.isFrictionIncluded && state.frictionCoefficient < 0) return failure(INVALID_FRICTION_ERROR);
    return success(state);
  }

  private hasValidSpring(state: SpringMassState): boolean {
    if (!state.isStiffnessDerived) return state.stiffnessNPerM > 0;
    return this.hasValidDerivedSpring(state);
  }

  private hasValidDerivedSpring(state: SpringMassState): boolean {
    const hasValidPoissonRatio = state.poissonRatio > MINIMUM_ISOTROPIC_POISSON_RATIO
      && state.poissonRatio < MAXIMUM_ISOTROPIC_POISSON_RATIO;
    return state.youngModulusGPa > 0 && hasValidPoissonRatio && state.materialDensityKgPerM3 > 0
      && state.wireDiameterMm > 0 && state.meanCoilDiameterMm > state.wireDiameterMm
      && state.activeCoilCount > 0 && state.freeLengthMm > 0;
  }
}
