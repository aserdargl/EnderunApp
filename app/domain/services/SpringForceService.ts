import { GRAVITY_M_PER_S2, STATIC_VELOCITY_THRESHOLD_M_PER_S } from "../constants/simulationConstants";
import type { SpringMechanics } from "../entities/SpringMechanics";
import type { SpringMassState } from "../entities/SpringMassState";
import { SYSTEM_ORIENTATIONS } from "../entities/SystemOrientation";
import type { ISpringForceService, MotionDerivative } from "./ISpringForceService";

export class SpringForceService implements ISpringForceService {
  /** Calculates viscous motion with horizontal Coulomb friction when applicable. */
  public calculate(state: SpringMassState, mechanics: SpringMechanics, positionM: number, velocityMPerS: number): MotionDerivative {
    const springForce = -mechanics.stiffnessNPerM * positionM;
    const dampingForce = this.getDampingForce(state, velocityMPerS);
    if (state.orientation === SYSTEM_ORIENTATIONS.vertical) return this.createDerivative(velocityMPerS, springForce + dampingForce, mechanics.effectiveMassKg);
    return this.calculateHorizontal(state, mechanics, positionM, velocityMPerS);
  }

  private calculateHorizontal(state: SpringMassState, mechanics: SpringMechanics, positionM: number, velocityMPerS: number): MotionDerivative {
    const springForce = -mechanics.stiffnessNPerM * positionM;
    const dampingForce = this.getDampingForce(state, velocityMPerS);
    if (!state.isFrictionIncluded) return this.createDerivative(velocityMPerS, springForce + dampingForce, mechanics.effectiveMassKg);
    const frictionLimit = state.frictionCoefficient * state.massKg * GRAVITY_M_PER_S2;
    if (this.isSticking(springForce, frictionLimit, velocityMPerS)) return { position: 0, velocity: 0 };
    const frictionForce = -frictionLimit * this.getMotionDirection(velocityMPerS, springForce);
    const netForce = springForce + dampingForce + frictionForce;
    return this.createDerivative(velocityMPerS, netForce, mechanics.effectiveMassKg);
  }

  private getDampingForce(state: SpringMassState, velocityMPerS: number): number {
    return state.isDampingIncluded ? -state.dampingNsPerM * velocityMPerS : 0;
  }

  private isSticking(springForce: number, frictionLimit: number, velocityMPerS: number): boolean {
    return Math.abs(velocityMPerS) <= STATIC_VELOCITY_THRESHOLD_M_PER_S && Math.abs(springForce) <= frictionLimit;
  }

  private getMotionDirection(velocityMPerS: number, springForce: number): number {
    return Math.abs(velocityMPerS) > STATIC_VELOCITY_THRESHOLD_M_PER_S ? Math.sign(velocityMPerS) : Math.sign(springForce);
  }

  private createDerivative(position: number, forceN: number, massKg: number): MotionDerivative {
    return { position, velocity: forceN / massKg };
  }
}
