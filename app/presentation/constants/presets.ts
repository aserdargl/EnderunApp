import { UI_COPY } from "../../domain/constants/uiCopy";
import { DEFAULT_STIFFNESS_N_PER_M } from "../../domain/constants/simulationConstants";
import type { SpringMassState } from "../../domain/entities/SpringMassState";
import type { SpringMassModel } from "../../domain/entities/SpringMassModel";
import { SIMULATION_PRESET_IDS, SIMULATION_TOPIC_IDS } from "./simulationCatalogIds";

export interface SimulationPreset {
  readonly id: string;
  readonly label: string;
  readonly topicId: string;
  readonly state: Omit<SpringMassState, "orientation" | keyof SpringMassModel>;
}

const BASE_PRESET_STATE: Omit<SpringMassState, "orientation" | keyof SpringMassModel> = {
  massKg: 5,
  stiffnessNPerM: DEFAULT_STIFFNESS_N_PER_M,
  dampingNsPerM: 8,
  frictionCoefficient: 0.08,
  youngModulusGPa: 200,
  poissonRatio: 0.3,
  materialDensityKgPerM3: 7_850,
  wireDiameterMm: 5,
  meanCoilDiameterMm: 80,
  activeCoilCount: 10,
  freeLengthMm: 140,
  initialPositionM: 0.04,
  initialVelocityMPerS: 0,
};

/** Returns presets labeled with the active interface language. */
export function getSimulationPresets(): SimulationPreset[] {
  return [createPreset(SIMULATION_PRESET_IDS.linearVibrationDefault, UI_COPY.linearVibration)];
}

function createPreset(id: string, label: string): SimulationPreset {
  return {
    id,
    label,
    topicId: SIMULATION_TOPIC_IDS.linearVibration,
    state: BASE_PRESET_STATE,
  };
}
