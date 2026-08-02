import type { EquationDefinition, EquationNotationId } from "../entities/EquationDefinition";
import { EQUATION_NOTATION_IDS } from "../entities/EquationDefinition";
import { EQUATION_SYMBOL_IDS, type EquationSymbolDefinition, type EquationSymbolId } from "../entities/EquationSymbolDefinition";
import { UI_COPY } from "./uiCopy";

const IDS = EQUATION_SYMBOL_IDS;
const NOTATION_SYMBOLS: Record<EquationNotationId, readonly EquationSymbolId[]> = {
  [EQUATION_NOTATION_IDS.basicMotion]: [IDS.mass, IDS.coordinate, IDS.stiffness],
  [EQUATION_NOTATION_IDS.newtonLaw]: [IDS.force, IDS.mass, IDS.coordinate],
  [EQUATION_NOTATION_IDS.hookeLaw]: [IDS.force, IDS.stiffness, IDS.coordinate],
  [EQUATION_NOTATION_IDS.effectiveMass]: [IDS.effectiveMass, IDS.mass, IDS.springMass],
  [EQUATION_NOTATION_IDS.dampingForce]: [IDS.force, IDS.damping, IDS.coordinate],
  [EQUATION_NOTATION_IDS.dampedMotion]: [IDS.mass, IDS.coordinate, IDS.damping, IDS.stiffness],
  [EQUATION_NOTATION_IDS.shearModulus]: [IDS.shearModulus, IDS.youngModulus, IDS.poissonRatio],
  [EQUATION_NOTATION_IDS.springStiffness]: [IDS.stiffness, IDS.shearModulus, IDS.wireDiameter, IDS.coilDiameter, IDS.activeCoils],
  [EQUATION_NOTATION_IDS.wireLength]: [IDS.wireLength, IDS.coilDiameter, IDS.activeCoils],
  [EQUATION_NOTATION_IDS.springMass]: [IDS.springMass, IDS.density, IDS.wireLength, IDS.wireDiameter],
  [EQUATION_NOTATION_IDS.helicalMotion]: [IDS.effectiveMass, IDS.coordinate, IDS.stiffness],
  [EQUATION_NOTATION_IDS.horizontalSystem]: [IDS.effectiveMass, IDS.coordinate, IDS.damping, IDS.stiffness, IDS.friction, IDS.mass, IDS.gravity],
  [EQUATION_NOTATION_IDS.stickingCondition]: [IDS.coordinate, IDS.stiffness, IDS.friction, IDS.mass, IDS.gravity],
  [EQUATION_NOTATION_IDS.staticExtension]: [IDS.equilibriumExtension, IDS.mass, IDS.gravity, IDS.stiffness],
  [EQUATION_NOTATION_IDS.verticalSystem]: [IDS.effectiveMass, IDS.coordinate, IDS.damping, IDS.stiffness],
  [EQUATION_NOTATION_IDS.stateX]: [IDS.coordinate],
  [EQUATION_NOTATION_IDS.stateY]: [IDS.coordinate],
};

/** Returns the unique symbols used by one equation definition. */
export function getEquationSymbols(equation: EquationDefinition): readonly EquationSymbolDefinition[] {
  const ids = equation.lines.flatMap((line) => NOTATION_SYMBOLS[line.notationId]);
  return [...new Set(ids)].map((id) => createSymbolCatalog()[id]);
}

function createSymbolCatalog(): Record<EquationSymbolId, EquationSymbolDefinition> {
  return { ...createMechanicalSymbols(), ...createMaterialSymbols(), ...createGeometrySymbols() };
}

function createMechanicalSymbols() {
  return {
    [IDS.mass]: define(IDS.mass, "m", UI_COPY.symbolMass, "kg"),
    [IDS.coordinate]: define(IDS.coordinate, "q, x, y", UI_COPY.symbolCoordinate, "m"),
    [IDS.stiffness]: define(IDS.stiffness, "k", UI_COPY.symbolStiffness, "N/m"),
    [IDS.force]: define(IDS.force, "F", UI_COPY.symbolForce, "N"),
    [IDS.effectiveMass]: define(IDS.effectiveMass, "m_eff", UI_COPY.symbolEffectiveMass, "kg"),
    [IDS.springMass]: define(IDS.springMass, "m_s", UI_COPY.symbolSpringMass, "kg"),
    [IDS.damping]: define(IDS.damping, "c", UI_COPY.symbolDamping, "N·s/m"),
    [IDS.friction]: define(IDS.friction, "μ", UI_COPY.symbolFriction, "—"),
    [IDS.gravity]: define(IDS.gravity, "g", UI_COPY.symbolGravity, "m/s²"),
    [IDS.equilibriumExtension]: define(IDS.equilibriumExtension, "δ_eq", UI_COPY.symbolEquilibriumExtension, "m"),
  };
}

function createMaterialSymbols() {
  return {
    [IDS.shearModulus]: define(IDS.shearModulus, "G", UI_COPY.symbolShearModulus, "Pa"),
    [IDS.youngModulus]: define(IDS.youngModulus, "E", UI_COPY.symbolYoungModulus, "Pa"),
    [IDS.poissonRatio]: define(IDS.poissonRatio, "ν", UI_COPY.symbolPoissonRatio, "—"),
    [IDS.density]: define(IDS.density, "ρ", UI_COPY.symbolDensity, "kg/m³"),
  };
}

function createGeometrySymbols() {
  return {
    [IDS.wireDiameter]: define(IDS.wireDiameter, "d", UI_COPY.symbolWireDiameter, "m"),
    [IDS.coilDiameter]: define(IDS.coilDiameter, "D", UI_COPY.symbolCoilDiameter, "m"),
    [IDS.activeCoils]: define(IDS.activeCoils, "N_a", UI_COPY.symbolActiveCoils, "—"),
    [IDS.wireLength]: define(IDS.wireLength, "L_w", UI_COPY.symbolWireLength, "m"),
  };
}

function define(id: EquationSymbolId, symbol: string, meaning: string, unit: string): EquationSymbolDefinition {
  return { id, symbol, meaning, unit };
}
