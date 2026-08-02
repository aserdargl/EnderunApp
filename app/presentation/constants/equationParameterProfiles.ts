import { EQUATION_IDS, type EquationId } from "../../domain/entities/EquationDefinition";
import { SIMULATION_PARAMETER_IDS as IDS, type SimulationParameterId } from "../../domain/constants/simulationParameterIds";
import { SYSTEM_ORIENTATIONS, type SystemOrientation } from "../../domain/entities/SystemOrientation";

export const DERIVED_PARAMETER_IDS = {
  shearModulus: "shear-modulus",
  stiffness: "stiffness",
  springMass: "spring-mass",
  effectiveMass: "effective-mass",
  staticExtension: "static-extension",
} as const;

export type DerivedParameterId = typeof DERIVED_PARAMETER_IDS[keyof typeof DERIVED_PARAMETER_IDS];

export interface EquationParameterProfile {
  readonly parameterIds: readonly SimulationParameterId[];
  readonly derivedParameterIds: readonly DerivedParameterId[];
}

const INITIAL_CONDITION_IDS = [IDS.initialPosition, IDS.initialVelocity] as const;
const SPRING_GEOMETRY_IDS = [IDS.youngModulus, IDS.poissonRatio, IDS.materialDensity, IDS.wireDiameter, IDS.meanCoilDiameter, IDS.activeCoilCount] as const;

const DERIVED = DERIVED_PARAMETER_IDS;
const PROFILES: Readonly<Partial<Record<EquationId, EquationParameterProfile>>> = {
  [EQUATION_IDS.basic]: createProfile([IDS.stiffness, IDS.mass, ...INITIAL_CONDITION_IDS], []),
  [EQUATION_IDS.damped]: createProfile([IDS.stiffness, IDS.mass, IDS.damping, ...INITIAL_CONDITION_IDS], []),
  [EQUATION_IDS.helical]: createProfile([IDS.mass, ...SPRING_GEOMETRY_IDS, ...INITIAL_CONDITION_IDS], [DERIVED.shearModulus, DERIVED.stiffness, DERIVED.springMass, DERIVED.effectiveMass]),
};

/** Returns the editable inputs and calculation mode for the selected equation. */
export function getEquationParameterProfile(id: EquationId, orientation: SystemOrientation): EquationParameterProfile {
  if (id === EQUATION_IDS.complete) return createCompleteProfile(orientation);
  return PROFILES[id] ?? PROFILES[EQUATION_IDS.basic]!;
}

function createCompleteProfile(orientation: SystemOrientation): EquationParameterProfile {
  const derivedIds: readonly DerivedParameterId[] = [DERIVED.shearModulus, DERIVED.stiffness, DERIVED.effectiveMass];
  const values = orientation === SYSTEM_ORIENTATIONS.vertical ? [...derivedIds, DERIVED.staticExtension] : derivedIds;
  return createProfile([IDS.mass, ...SPRING_GEOMETRY_IDS, IDS.damping, IDS.friction, ...INITIAL_CONDITION_IDS], values);
}

function createProfile(parameterIds: readonly SimulationParameterId[], derivedParameterIds: readonly DerivedParameterId[]): EquationParameterProfile {
  return { parameterIds, derivedParameterIds };
}
