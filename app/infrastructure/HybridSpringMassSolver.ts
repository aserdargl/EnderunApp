import {
  RK4_FULL_STEP_SCALE,
  RK4_HALF_STEP_SCALE,
  RK4_MIDDLE_WEIGHT,
  RK4_WEIGHT_DIVISOR,
  TIME_STEP_SECONDS,
} from "../domain/constants/simulationConstants";
import type { SimulationSample } from "../domain/entities/SimulationSample";
import type { SpringMassState } from "../domain/entities/SpringMassState";
import type { ISpringMassSolver } from "../domain/services/ISpringMassSolver";
import type { ISpringMechanicsService } from "../domain/services/ISpringMechanicsService";
import type { ISpringForceService, MotionDerivative } from "../domain/services/ISpringForceService";

type Derivative = MotionDerivative;

export class HybridSpringMassSolver implements ISpringMassSolver {
  public constructor(
    private readonly mechanicsService: ISpringMechanicsService,
    private readonly forceService: ISpringForceService,
  ) {}

  /** Solves conservative motion exactly and resistant motion with RK4. */
  public solve(state: SpringMassState, durationSeconds: number): SimulationSample[] {
    if (!state.isDampingIncluded && !state.isFrictionIncluded) return this.solveUndamped(state, durationSeconds);
    return this.solveWithRk4(state, durationSeconds);
  }

  private solveUndamped(state: SpringMassState, durationSeconds: number): SimulationSample[] {
    const mechanics = this.mechanicsService.calculate(state);
    const angularFrequency = Math.sqrt(mechanics.stiffnessNPerM / mechanics.effectiveMassKg);
    const samples: SimulationSample[] = [];
    for (let time = 0; time <= durationSeconds; time += TIME_STEP_SECONDS) {
      samples.push(this.createUndampedSample(state, time, angularFrequency));
    }
    return samples;
  }

  private createUndampedSample(state: SpringMassState, timeSeconds: number, angularFrequency: number): SimulationSample {
    const phase = angularFrequency * timeSeconds;
    const positionM = state.initialPositionM * Math.cos(phase) + state.initialVelocityMPerS * Math.sin(phase) / angularFrequency;
    const velocityMPerS = -state.initialPositionM * angularFrequency * Math.sin(phase) + state.initialVelocityMPerS * Math.cos(phase);
    return { timeSeconds, positionM, velocityMPerS };
  }

  private solveWithRk4(state: SpringMassState, durationSeconds: number): SimulationSample[] {
    const samples: SimulationSample[] = [];
    let sample = this.createInitialSample(state);
    for (let time = 0; time <= durationSeconds; time += TIME_STEP_SECONDS) {
      samples.push({ ...sample, timeSeconds: time });
      sample = this.step(state, sample);
    }
    return samples;
  }

  private createInitialSample(state: SpringMassState): SimulationSample {
    return { timeSeconds: 0, positionM: state.initialPositionM, velocityMPerS: state.initialVelocityMPerS };
  }

  private step(state: SpringMassState, sample: SimulationSample): SimulationSample {
    const k1 = this.derivative(state, sample.positionM, sample.velocityMPerS);
    const k2 = this.offsetDerivative(state, sample, k1, RK4_HALF_STEP_SCALE);
    const k3 = this.offsetDerivative(state, sample, k2, RK4_HALF_STEP_SCALE);
    const k4 = this.offsetDerivative(state, sample, k3, RK4_FULL_STEP_SCALE);
    return this.combine(sample, k1, k2, k3, k4);
  }

  private offsetDerivative(state: SpringMassState, sample: SimulationSample, derivative: Derivative, scale: number): Derivative {
    const position = sample.positionM + derivative.position * TIME_STEP_SECONDS * scale;
    const velocity = sample.velocityMPerS + derivative.velocity * TIME_STEP_SECONDS * scale;
    return this.derivative(state, position, velocity);
  }

  private derivative(state: SpringMassState, position: number, velocity: number): Derivative {
    const mechanics = this.mechanicsService.calculate(state);
    return this.forceService.calculate(state, mechanics, position, velocity);
  }

  private combine(sample: SimulationSample, k1: Derivative, k2: Derivative, k3: Derivative, k4: Derivative): SimulationSample {
    const positionM = this.weightedValue(sample.positionM, k1.position, k2.position, k3.position, k4.position);
    const velocityMPerS = this.weightedValue(sample.velocityMPerS, k1.velocity, k2.velocity, k3.velocity, k4.velocity);
    return { timeSeconds: sample.timeSeconds + TIME_STEP_SECONDS, positionM, velocityMPerS };
  }

  private weightedValue(current: number, k1: number, k2: number, k3: number, k4: number): number {
    return current + (TIME_STEP_SECONDS / RK4_WEIGHT_DIVISOR) * (k1 + RK4_MIDDLE_WEIGHT * k2 + RK4_MIDDLE_WEIGHT * k3 + k4);
  }
}
