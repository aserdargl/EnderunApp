import { EQUATION_IDS, type EquationId } from "../entities/EquationDefinition";
import type { SpringMassModel } from "../entities/SpringMassModel";
import { SYSTEM_ORIENTATIONS, type SystemOrientation } from "../entities/SystemOrientation";

const BASIC_MODEL: SpringMassModel = createModel(false, false, false, false);
const DAMPED_MODEL: SpringMassModel = createModel(false, false, true, false);
const HELICAL_MODEL: SpringMassModel = createModel(true, true, false, false);

/** Returns the physical effects represented by the selected equation. */
export function getEquationModel(id: EquationId, orientation: SystemOrientation): SpringMassModel {
  if (id === EQUATION_IDS.damped) return DAMPED_MODEL;
  if (id === EQUATION_IDS.helical) return HELICAL_MODEL;
  if (id === EQUATION_IDS.complete) return createCompleteModel(orientation);
  return BASIC_MODEL;
}

function createCompleteModel(orientation: SystemOrientation): SpringMassModel {
  const hasFriction = orientation === SYSTEM_ORIENTATIONS.horizontal;
  return createModel(true, true, true, hasFriction);
}

function createModel(isStiffnessDerived: boolean, isSpringMassIncluded: boolean, isDampingIncluded: boolean, isFrictionIncluded: boolean): SpringMassModel {
  return { isStiffnessDerived, isSpringMassIncluded, isDampingIncluded, isFrictionIncluded };
}

