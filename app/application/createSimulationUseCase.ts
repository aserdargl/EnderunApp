import { SimulateSpringMassUseCase } from "./SimulateSpringMassUseCase";
import { HybridSpringMassSolver } from "../infrastructure/HybridSpringMassSolver";
import { HelicalSpringMechanicsService } from "../domain/services/HelicalSpringMechanicsService";
import { SpringForceService } from "../domain/services/SpringForceService";

/** Creates the spring-mass simulation use case with injected dependencies. */
export function createSimulationUseCase(): SimulateSpringMassUseCase {
  return new SimulateSpringMassUseCase(new HybridSpringMassSolver(new HelicalSpringMechanicsService(), new SpringForceService()));
}
