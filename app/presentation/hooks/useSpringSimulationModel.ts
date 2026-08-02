import { useMemo } from "react";
import type { StudioDependencies } from "../models/StudioDependencies";
import { buildSpringMassState } from "../services/SpringMassStateBuilder";
import type { useSpringControls } from "./useSpringControls";

/** Calculates the current physical state, mechanics, and samples. */
export function useSpringSimulationModel(controls: ReturnType<typeof useSpringControls>, dependencies: StudioDependencies) {
  const state = useMemo(() => buildSpringMassState(controls.parameters, controls.orientation, controls.equationId), [controls.parameters, controls.orientation, controls.equationId]);
  const mechanics = useMemo(() => dependencies.springMechanicsCalculator.calculate(state), [dependencies, state]);
  const samples = useMemo(() => getSamples(state, dependencies), [dependencies, state]);
  return { state, mechanics, samples };
}

function getSamples(state: SpringMassState, dependencies: StudioDependencies) {
  const result = dependencies.simulationRunner.execute(state);
  return result.isSuccess ? result.value : [];
}
