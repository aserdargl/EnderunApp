import { useMemo, useState } from "react";
import { DURATION_SECONDS } from "../../domain/constants/simulationConstants";
import type { SimulationMetricId } from "../../domain/entities/SimulationMetric";
import { INITIAL_GRAPH_FRAME_INDEX } from "../constants/graphConstants";
import { getGraphMetricDefinition, getGraphMetricDefinitions } from "../constants/graphMetrics";
import type { GraphMetricDefinition } from "../models/GraphMetricDefinition";
import type { StudioDependencies } from "../models/StudioDependencies";
import type { useSpringControls } from "./useSpringControls";
import type { useSpringSimulationModel } from "./useSpringSimulationModel";

/** Builds animated and static graph models from one metric pipeline. */
export function useSpringGraphModels(controls: ReturnType<typeof useSpringControls>, simulation: ReturnType<typeof useSpringSimulationModel>, language: Parameters<typeof getGraphMetricDefinitions>[2], dependencies: StudioDependencies) {
  const [frameIndex, setFrameIndex] = useState(INITIAL_GRAPH_FRAME_INDEX);
  const options = useMemo(() => getGraphMetricDefinitions(controls.equationId, controls.orientation, language), [controls.equationId, controls.orientation, language]);
  const metric = useMemo(() => getGraphMetricDefinition(controls.graphMetricId, controls.equationId, controls.orientation, language), [controls.graphMetricId, controls.equationId, controls.orientation, language]);
  const staticMetric = useMemo(() => getGraphMetricDefinition(controls.staticGraphMetricId, controls.equationId, controls.orientation, language), [controls.staticGraphMetricId, controls.equationId, controls.orientation, language]);
  const graphModel = useMemo(() => createGraphModel(simulation, metric, frameIndex, dependencies), [simulation, metric, frameIndex, dependencies]);
  const staticGraphModel = useMemo(() => createGraphModel(simulation, staticMetric, INITIAL_GRAPH_FRAME_INDEX, dependencies), [simulation, staticMetric, dependencies]);
  return { frameIndex, setFrameIndex, graphMetricOptions: options, graphMetric: metric, staticGraphMetric: staticMetric, graphModel, staticGraphModel };
}

function createGraphModel(simulation: ReturnType<typeof useSpringSimulationModel>, metric: GraphMetricDefinition<SimulationMetricId>, frameIndex: number, dependencies: StudioDependencies) {
  const series = dependencies.metricCalculator.createSeries(simulation.samples, simulation.state, simulation.mechanics, metric.id);
  const points = series.map((point) => ({ x: point.timeSeconds, y: point.value }));
  return dependencies.graphModelFactory.createModel({ points, currentIndex: frameIndex, minimumXRange: DURATION_SECONDS, minimumYRange: metric.minimumRange, rangeMode: metric.rangeMode });
}
