import { getEquationModel } from "../../domain/constants/equationModelCatalog";
import type { EquationId } from "../../domain/entities/EquationDefinition";
import type { SimulationParameter } from "../../domain/entities/SimulationParameter";
import type { SpringMassState } from "../../domain/entities/SpringMassState";
import type { SystemOrientation } from "../../domain/entities/SystemOrientation";

/** Builds simulation state from parameters and the selected physical model. */
export function buildSpringMassState(parameters: SimulationParameter[], orientation: SystemOrientation, equationId: EquationId): SpringMassState {
  const values = Object.fromEntries(parameters.map((parameter) => [parameter.id, parameter.value]));
  const model = getEquationModel(equationId, orientation);
  return { ...values, ...model, orientation } as unknown as SpringMassState;
}

