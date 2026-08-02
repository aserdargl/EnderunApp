import { ENERGY_QUADRATIC_FACTOR } from "../constants/simulationMetricConstants";
import { SIMULATION_METRIC_IDS, type SimulationMetricId, type SimulationMetricPoint } from "../entities/SimulationMetric";
import type { SimulationSample } from "../entities/SimulationSample";
import type { SpringMassState } from "../entities/SpringMassState";
import type { SpringMechanics } from "../entities/SpringMechanics";
import type { ISpringForceService } from "./ISpringForceService";

type MetricCalculator = (sample: SimulationSample) => number;

export class SimulationMetricService {
  public constructor(private readonly forceService: ISpringForceService) {}

  /** Calculates one physically consistent metric series from simulation samples. */
  public createSeries(samples: SimulationSample[], state: SpringMassState, mechanics: SpringMechanics, id: SimulationMetricId): SimulationMetricPoint[] {
    const calculate = this.createCalculators(state, mechanics)[id];
    return samples.map((sample) => ({ timeSeconds: sample.timeSeconds, value: calculate(sample) }));
  }

  private createCalculators(state: SpringMassState, mechanics: SpringMechanics): Record<SimulationMetricId, MetricCalculator> {
    const spring = (sample: SimulationSample) => -mechanics.stiffnessNPerM * sample.positionM;
    const damping = (sample: SimulationSample) => state.isDampingIncluded ? -state.dampingNsPerM * sample.velocityMPerS : 0;
    const net = (sample: SimulationSample) => this.getAcceleration(sample, state, mechanics) * mechanics.effectiveMassKg;
    const kinetic = (sample: SimulationSample) => ENERGY_QUADRATIC_FACTOR * mechanics.effectiveMassKg * sample.velocityMPerS ** 2;
    const potential = (sample: SimulationSample) => ENERGY_QUADRATIC_FACTOR * mechanics.stiffnessNPerM * sample.positionM ** 2;
    return this.composeCalculators(spring, damping, net, kinetic, potential, state, mechanics);
  }

  private composeCalculators(spring: MetricCalculator, damping: MetricCalculator, net: MetricCalculator, kinetic: MetricCalculator, potential: MetricCalculator, state: SpringMassState, mechanics: SpringMechanics): Record<SimulationMetricId, MetricCalculator> {
    return {
      [SIMULATION_METRIC_IDS.displacement]: (sample) => sample.positionM,
      [SIMULATION_METRIC_IDS.velocity]: (sample) => sample.velocityMPerS,
      [SIMULATION_METRIC_IDS.acceleration]: (sample) => this.getAcceleration(sample, state, mechanics),
      [SIMULATION_METRIC_IDS.netForce]: net,
      [SIMULATION_METRIC_IDS.springForce]: spring,
      [SIMULATION_METRIC_IDS.dampingForce]: damping,
      [SIMULATION_METRIC_IDS.frictionForce]: (sample) => net(sample) - spring(sample) - damping(sample),
      [SIMULATION_METRIC_IDS.kineticEnergy]: kinetic,
      [SIMULATION_METRIC_IDS.springPotentialEnergy]: potential,
      [SIMULATION_METRIC_IDS.mechanicalEnergy]: (sample) => kinetic(sample) + potential(sample),
    };
  }

  private getAcceleration(sample: SimulationSample, state: SpringMassState, mechanics: SpringMechanics): number {
    return this.forceService.calculate(state, mechanics, sample.positionM, sample.velocityMPerS).velocity;
  }
}
