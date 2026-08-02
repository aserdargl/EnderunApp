import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

const SERVER_OPTIONS = { appType: "custom", configFile: false, server: { hmr: false, middlewareMode: true } };
const ENERGY_TOLERANCE = 0.000_01;
let server;
let runtime;

before(async () => {
  server = await createServer(SERVER_OPTIONS);
  runtime = await loadRuntime(server);
});

after(async () => server.close());

test("maps every equation and orientation to its stated physical model", () => {
  const { equations: ids, orientations, getEquationModel } = runtime;
  assert.deepEqual(getEquationModel(ids.basic, orientations.horizontal), model(false, false, false, false));
  assert.deepEqual(getEquationModel(ids.basic, orientations.vertical), model(false, false, false, false));
  assert.deepEqual(getEquationModel(ids.damped, orientations.horizontal), model(false, false, true, false));
  assert.deepEqual(getEquationModel(ids.damped, orientations.vertical), model(false, false, true, false));
  assert.deepEqual(getEquationModel(ids.helical, orientations.horizontal), model(true, true, false, false));
  assert.deepEqual(getEquationModel(ids.helical, orientations.vertical), model(true, true, false, false));
  assert.deepEqual(getEquationModel(ids.complete, orientations.horizontal), model(true, true, true, true));
  assert.deepEqual(getEquationModel(ids.complete, orientations.vertical), model(true, true, true, false));
});

test("basic model conserves energy and ignores hidden resistance values", () => {
  const base = createState(runtime.equations.basic, runtime.orientations.horizontal);
  const hidden = createState(runtime.equations.basic, runtime.orientations.horizontal, { dampingNsPerM: 80, frictionCoefficient: 0.6 });
  assert.deepEqual(simulate(base).samples, simulate(hidden).samples);
  assertEnergyConserved(simulate(base));
  assert.equal(simulate(base).mechanics.effectiveMassKg, base.massKg);
});

test("damped model uses payload mass, dissipates energy, and excludes friction", () => {
  const base = createState(runtime.equations.damped, runtime.orientations.horizontal);
  const highFriction = createState(runtime.equations.damped, runtime.orientations.horizontal, { frictionCoefficient: 0.6 });
  const result = simulate(base);
  assert.deepEqual(result.samples, simulate(highFriction).samples);
  assert.ok(lastEnergy(result) < firstEnergy(result));
  assert.equal(result.mechanics.effectiveMassKg, base.massKg);
});

test("helical model derives stiffness and moving spring mass without hidden damping", () => {
  const base = createState(runtime.equations.helical, runtime.orientations.horizontal);
  const hidden = createState(runtime.equations.helical, runtime.orientations.horizontal, { dampingNsPerM: 80, frictionCoefficient: 0.6 });
  const result = simulate(base);
  assert.deepEqual(result.samples, simulate(hidden).samples);
  assert.ok(result.mechanics.effectiveMassKg > base.massKg);
  assert.notEqual(result.mechanics.stiffnessNPerM, base.stiffnessNPerM);
  assertEnergyConserved(result);
});

test("complete model applies friction only in the horizontal system", () => {
  const horizontal = createState(runtime.equations.complete, runtime.orientations.horizontal);
  const vertical = createState(runtime.equations.complete, runtime.orientations.vertical);
  const noFriction = { frictionCoefficient: 0 };
  assert.notDeepEqual(simulate(horizontal).samples, simulate(createState(runtime.equations.complete, runtime.orientations.horizontal, noFriction)).samples);
  assert.deepEqual(simulate(vertical).samples, simulate(createState(runtime.equations.complete, runtime.orientations.vertical, noFriction)).samples);
});

test("validates only active effects and rejects nonphysical active coefficients", () => {
  const inactive = createState(runtime.equations.basic, runtime.orientations.horizontal, { dampingNsPerM: -1, frictionCoefficient: -1, poissonRatio: 0.5 });
  const negativeDamping = createState(runtime.equations.damped, runtime.orientations.horizontal, { dampingNsPerM: -1 });
  const negativeFriction = createState(runtime.equations.complete, runtime.orientations.horizontal, { frictionCoefficient: -1 });
  const invalidMaterial = createState(runtime.equations.helical, runtime.orientations.vertical, { poissonRatio: 0.5 });
  assert.equal(execute(inactive).isSuccess, true);
  assert.equal(execute(negativeDamping).isSuccess, false);
  assert.equal(execute(negativeFriction).isSuccess, false);
  assert.equal(execute(invalidMaterial).isSuccess, false);
});

test("equations and graph choices expose exactly the active physical effects", () => {
  const damped = runtime.getEquationDefinition(runtime.equations.damped, runtime.orientations.horizontal);
  const helical = runtime.getEquationDefinition(runtime.equations.helical, runtime.orientations.horizontal);
  assert.equal(damped.preview, "m q̈ + cq̇ + kq = 0");
  assert.ok(helical.lines.some((line) => line.expression === "mₑff q̈ + kq = 0"));
  assertMetricAvailability(runtime.equations.basic, false, false);
  assertMetricAvailability(runtime.equations.damped, true, false);
  assertMetricAvailability(runtime.equations.complete, true, true);
});

async function loadRuntime(viteServer) {
  const paths = ["/app/domain/constants/equationModelCatalog.ts", "/app/domain/entities/EquationDefinition.ts", "/app/domain/entities/SystemOrientation.ts", "/app/domain/constants/simulationParameterIds.ts", "/app/presentation/constants/parameterDefinitions.ts", "/app/presentation/services/SpringMassStateBuilder.ts", "/app/domain/services/HelicalSpringMechanicsService.ts", "/app/domain/services/SpringForceService.ts", "/app/infrastructure/HybridSpringMassSolver.ts", "/app/domain/constants/equationCatalog.ts", "/app/presentation/constants/graphMetrics.ts", "/app/domain/entities/SimulationMetric.ts", "/app/application/SimulateSpringMassUseCase.ts"];
  const modules = await Promise.all(paths.map((path) => viteServer.ssrLoadModule(path)));
  return composeRuntime(modules);
}

function composeRuntime(modules) {
  const [models, equations, orientations, parameterIds, parameters, builder, mechanics, force, solver, catalog, metrics, metricIds, useCase] = modules;
  return { ...models, equations: equations.EQUATION_IDS, orientations: orientations.SYSTEM_ORIENTATIONS, parameterIds: parameterIds.SIMULATION_PARAMETER_IDS, parameters: parameters.DEFAULT_PARAMETERS, buildState: builder.buildSpringMassState, Mechanics: mechanics.HelicalSpringMechanicsService, Force: force.SpringForceService, Solver: solver.HybridSpringMassSolver, UseCase: useCase.SimulateSpringMassUseCase, getEquationDefinition: catalog.getEquationDefinition, getMetrics: metrics.getGraphMetricDefinitions, metricIds: metricIds.SIMULATION_METRIC_IDS };
}

function createState(equationId, orientation, overrides = {}) {
  const parameters = runtime.parameters.map((parameter) => ({ ...parameter, value: overrides[parameter.id] ?? parameter.value }));
  return runtime.buildState(parameters, orientation, equationId);
}

function simulate(state) {
  const mechanicsService = new runtime.Mechanics();
  const mechanics = mechanicsService.calculate(state);
  const solver = new runtime.Solver(mechanicsService, new runtime.Force());
  return { mechanics, samples: solver.solve(state, 8) };
}

function execute(state) {
  const mechanics = new runtime.Mechanics();
  const solver = new runtime.Solver(mechanics, new runtime.Force());
  return new runtime.UseCase(solver).execute(state);
}

function model(isStiffnessDerived, isSpringMassIncluded, isDampingIncluded, isFrictionIncluded) {
  return { isStiffnessDerived, isSpringMassIncluded, isDampingIncluded, isFrictionIncluded };
}

function assertEnergyConserved(result) {
  const relativeChange = Math.abs(lastEnergy(result) - firstEnergy(result)) / firstEnergy(result);
  assert.ok(relativeChange < ENERGY_TOLERANCE, `relative energy change ${relativeChange}`);
}

function firstEnergy(result) {
  return energy(result.samples[0], result.mechanics);
}

function lastEnergy(result) {
  return energy(result.samples.at(-1), result.mechanics);
}

function energy(sample, mechanics) {
  return 0.5 * mechanics.effectiveMassKg * sample.velocityMPerS ** 2 + 0.5 * mechanics.stiffnessNPerM * sample.positionM ** 2;
}

function assertMetricAvailability(equationId, hasDamping, hasFriction) {
  const metrics = runtime.getMetrics(equationId, runtime.orientations.horizontal, "en").map((item) => item.id);
  assert.equal(metrics.includes(runtime.metricIds.dampingForce), hasDamping);
  assert.equal(metrics.includes(runtime.metricIds.frictionForce), hasFriction);
}
