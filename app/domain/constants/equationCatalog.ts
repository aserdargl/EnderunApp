import type { EquationDefinition, EquationId, EquationLine } from "../entities/EquationDefinition";
import { EQUATION_IDS, EQUATION_NOTATION_IDS } from "../entities/EquationDefinition";
import { SYSTEM_ORIENTATIONS, type SystemOrientation } from "../entities/SystemOrientation";
import { UI_COPY } from "./uiCopy";

export const DEFAULT_EQUATION_ID = EQUATION_IDS.basic;

/** Returns every selectable equation from the simplest to the complete model. */
export function getEquationCatalog(orientation: SystemOrientation): readonly EquationDefinition[] {
  return [createBasicEquation(), createDampedEquation(), createHelicalEquation(), createCompleteEquation(orientation)];
}

/** Resolves the selected equation from the single equation catalog. */
export function getEquationDefinition(id: EquationId, orientation: SystemOrientation): EquationDefinition {
  return getEquationCatalog(orientation).find((equation) => equation.id === id) ?? createBasicEquation();
}

function createBasicEquation(): EquationDefinition {
  return {
    id: EQUATION_IDS.basic, title: UI_COPY.simpleSpringMassModel, description: UI_COPY.simpleSpringMassDescription,
    preview: "m q̈ + kq = 0", previewNotationId: EQUATION_NOTATION_IDS.basicMotion,
    lines: [
      createLine(UI_COPY.newtonsSecondLaw, "ΣF = mq̈", EQUATION_NOTATION_IDS.newtonLaw),
      createLine(UI_COPY.hookesLaw, "Fₛ = −kq", EQUATION_NOTATION_IDS.hookeLaw),
      createLine(UI_COPY.equationOfMotion, "mq̈ + kq = 0", EQUATION_NOTATION_IDS.basicMotion),
    ],
  };
}

function createDampedEquation(): EquationDefinition {
  return {
    id: EQUATION_IDS.damped, title: UI_COPY.dampedSpringMassModel, description: UI_COPY.dampedSpringMassDescription,
    preview: "m q̈ + cq̇ + kq = 0", previewNotationId: EQUATION_NOTATION_IDS.dampedMotion,
    lines: [
      createLine(UI_COPY.viscousDampingForce, "Fᶜ = −cq̇", EQUATION_NOTATION_IDS.dampingForce),
      createLine(UI_COPY.equationOfMotion, "m q̈ + cq̇ + kq = 0", EQUATION_NOTATION_IDS.dampedMotion),
    ],
  };
}

function createHelicalEquation(): EquationDefinition {
  return {
    id: EQUATION_IDS.helical, title: UI_COPY.helicalSpringProperties, description: UI_COPY.helicalSpringDescription,
    preview: "k = Gd⁴/(8D³Nₐ)", previewNotationId: EQUATION_NOTATION_IDS.springStiffness,
    lines: [
      createLine(UI_COPY.shearModulus, "G = E/[2(1 + ν)]", EQUATION_NOTATION_IDS.shearModulus),
      createLine(UI_COPY.springStiffness, "k = Gd⁴/(8D³Nₐ)", EQUATION_NOTATION_IDS.springStiffness),
      createLine(UI_COPY.wireLength, "Lw = πD(Nₐ + 2)", EQUATION_NOTATION_IDS.wireLength),
      createLine(UI_COPY.springMass, "mₛ = ρLw(πd²/4)", EQUATION_NOTATION_IDS.springMass),
      createLine(UI_COPY.effectiveMass, "mₑff = m + mₛ/3", EQUATION_NOTATION_IDS.effectiveMass),
      createLine(UI_COPY.equationOfMotion, "mₑff q̈ + kq = 0", EQUATION_NOTATION_IDS.helicalMotion),
    ],
  };
}

function createCompleteEquation(orientation: SystemOrientation): EquationDefinition {
  return orientation === SYSTEM_ORIENTATIONS.vertical ? createVerticalSystemEquation() : createHorizontalSystemEquation();
}

function createHorizontalSystemEquation(): EquationDefinition {
  const equation = "mₑff ẍ + cẋ + kx + μmg sgn(ẋ) = 0";
  return {
    id: EQUATION_IDS.complete, title: UI_COPY.completeHorizontalSystem, description: UI_COPY.completeHorizontalDescription,
    preview: equation, previewNotationId: EQUATION_NOTATION_IDS.horizontalSystem,
    lines: [
      ...createSystemLines(EQUATION_NOTATION_IDS.stateX, EQUATION_NOTATION_IDS.horizontalSystem, "x", equation),
      createLine(UI_COPY.stickingCondition, "ẋ = ẍ = 0 when |kx| ≤ μmg", EQUATION_NOTATION_IDS.stickingCondition),
    ],
  };
}

function createVerticalSystemEquation(): EquationDefinition {
  const equation = "mₑff ÿ + cẏ + ky = 0";
  return {
    id: EQUATION_IDS.complete, title: UI_COPY.completeVerticalSystem, description: UI_COPY.completeVerticalDescription,
    preview: equation, previewNotationId: EQUATION_NOTATION_IDS.verticalSystem,
    lines: [
      createLine(UI_COPY.staticExtensionEquation, "δₑq = mg/k", EQUATION_NOTATION_IDS.staticExtension),
      ...createSystemLines(EQUATION_NOTATION_IDS.stateY, EQUATION_NOTATION_IDS.verticalSystem, "y", equation),
    ],
  };
}

function createSystemLines(stateId: EquationLine["notationId"], systemId: EquationLine["notationId"], coordinate: string, equation: string): EquationLine[] {
  return [
    createLine(UI_COPY.constitutiveRelation, "G = E/[2(1 + ν)]", EQUATION_NOTATION_IDS.shearModulus),
    createLine(UI_COPY.springStiffness, "k = Gd⁴/(8D³Nₐ)", EQUATION_NOTATION_IDS.springStiffness),
    createLine(UI_COPY.effectiveMass, "mₑff = m + mₛ/3", EQUATION_NOTATION_IDS.effectiveMass),
    createLine(UI_COPY.stateDefinition, `q = ${coordinate}`, stateId),
    createLine(UI_COPY.completeSystemEquation, equation, systemId),
  ];
}

function createLine(label: string, expression: string, notationId: EquationLine["notationId"]): EquationLine {
  return { label, expression, notationId };
}
