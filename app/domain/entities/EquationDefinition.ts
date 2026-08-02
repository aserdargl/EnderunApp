export const EQUATION_IDS = {
  basic: "basic-spring-mass",
  damped: "damped-spring-mass",
  helical: "helical-spring-properties",
  complete: "complete-system",
} as const;

export type EquationId = typeof EQUATION_IDS[keyof typeof EQUATION_IDS];

export const EQUATION_NOTATION_IDS = {
  basicMotion: "basic-motion",
  newtonLaw: "newton-law",
  hookeLaw: "hooke-law",
  effectiveMass: "effective-mass",
  dampingForce: "damping-force",
  dampedMotion: "damped-motion",
  shearModulus: "shear-modulus",
  springStiffness: "spring-stiffness",
  wireLength: "wire-length",
  springMass: "spring-mass",
  helicalMotion: "helical-motion",
  horizontalSystem: "horizontal-system",
  stickingCondition: "sticking-condition",
  staticExtension: "static-extension",
  verticalSystem: "vertical-system",
  stateX: "state-x",
  stateY: "state-y",
} as const;

export type EquationNotationId = typeof EQUATION_NOTATION_IDS[keyof typeof EQUATION_NOTATION_IDS];

export interface EquationLine {
  readonly label: string;
  readonly expression: string;
  readonly notationId: EquationNotationId;
}

export interface EquationDefinition {
  readonly id: EquationId;
  readonly title: string;
  readonly description: string;
  readonly preview: string;
  readonly previewNotationId: EquationNotationId;
  readonly lines: readonly EquationLine[];
}
