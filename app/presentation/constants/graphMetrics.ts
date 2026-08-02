import { UI_COPY, type UiLanguage } from "../../domain/constants/uiCopy";
import { getEquationModel } from "../../domain/constants/equationModelCatalog";
import type { EquationId } from "../../domain/entities/EquationDefinition";
import { SIMULATION_METRIC_IDS, type SimulationMetricId } from "../../domain/entities/SimulationMetric";
import type { SystemOrientation } from "../../domain/entities/SystemOrientation";
import type { GraphMetricDefinition } from "../models/GraphMetricDefinition";
import { GRAPH_METRIC_MINIMUM_RANGES as RANGES, GRAPH_METRIC_UNITS as UNITS, GRAPH_RANGE_MODES as MODES, type GraphRangeMode } from "./graphMetricConstants";

const IDS = SIMULATION_METRIC_IDS;

/** Returns graph choices that are physically available for the active orientation. */
export function getGraphMetricDefinitions(equationId: EquationId, orientation: SystemOrientation, language: UiLanguage): readonly GraphMetricDefinition<SimulationMetricId>[] {
  void language;
  const model = getEquationModel(equationId, orientation);
  return createDefinitions().filter((item) => isAvailable(item.id, model));
}

/** Returns display metadata for one graph metric. */
export function getGraphMetricDefinition(id: SimulationMetricId, equationId: EquationId, orientation: SystemOrientation, language: UiLanguage): GraphMetricDefinition<SimulationMetricId> {
  const definitions = getGraphMetricDefinitions(equationId, orientation, language);
  return definitions.find((item) => item.id === id) ?? definitions[0];
}

function isAvailable(id: SimulationMetricId, model: ReturnType<typeof getEquationModel>): boolean {
  if (id === IDS.dampingForce) return model.isDampingIncluded;
  if (id === IDS.frictionForce) return model.isFrictionIncluded;
  return true;
}

function createDefinitions(): GraphMetricDefinition<SimulationMetricId>[] {
  return [
    define(IDS.displacement, UI_COPY.graphMetricDisplacement, UNITS.displacement, RANGES.displacement, MODES.symmetric),
    define(IDS.velocity, UI_COPY.graphMetricVelocity, UNITS.velocity, RANGES.velocity, MODES.symmetric),
    define(IDS.acceleration, UI_COPY.graphMetricAcceleration, UNITS.acceleration, RANGES.acceleration, MODES.symmetric),
    define(IDS.netForce, UI_COPY.graphMetricNetForce, UNITS.force, RANGES.force, MODES.symmetric),
    define(IDS.springForce, UI_COPY.graphMetricSpringForce, UNITS.force, RANGES.force, MODES.symmetric),
    define(IDS.dampingForce, UI_COPY.graphMetricDampingForce, UNITS.force, RANGES.force, MODES.symmetric),
    define(IDS.frictionForce, UI_COPY.graphMetricFrictionForce, UNITS.force, RANGES.force, MODES.symmetric),
    define(IDS.kineticEnergy, UI_COPY.graphMetricKineticEnergy, UNITS.energy, RANGES.energy, MODES.nonnegative),
    define(IDS.springPotentialEnergy, UI_COPY.graphMetricSpringPotentialEnergy, UNITS.energy, RANGES.energy, MODES.nonnegative),
    define(IDS.mechanicalEnergy, UI_COPY.graphMetricMechanicalEnergy, UNITS.energy, RANGES.energy, MODES.nonnegative),
  ];
}

function define(id: SimulationMetricId, label: string, unit: string, minimumRange: number, rangeMode: GraphRangeMode): GraphMetricDefinition<SimulationMetricId> {
  return { id, label, unit, minimumRange, rangeMode, axisLabel: `${label} (${unit})` };
}
