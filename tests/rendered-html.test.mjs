import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const STUDIO_SOURCE_PATHS = [
  "EnderunStudio.tsx",
  "components/LazyStudioWorkspace.tsx",
  "components/StudioShell.tsx",
  "hooks/useAnimationClock.ts",
  "hooks/useSpringControls.ts",
  "hooks/useSpringGraphModels.ts",
  "hooks/useSpringSimulationModel.ts",
  "hooks/useSpringStudio.ts",
  "hooks/useStudioExternalTools.ts",
  "hooks/useStudioNavigation.ts",
  "services/StudioParameterUpdater.ts",
];

async function readStudioSources() {
  const sources = await Promise.all(STUDIO_SOURCE_PATHS.map((path) =>
    readFile(new URL(`../app/presentation/${path}`, import.meta.url), "utf8")));
  return sources.join("\n");
}

const MATHEMATICS_LABELS = [
  "Lineer Cebir (Linear Algebra)", "Analiz (Calculus)", "Diferansiyel Denklemler (Differential Equations)",
  "Sayısal Yöntemler (Numerical Methods)", "Olasılık ve İstatistik (Probability & Statistics)", "Ayrık Matematik (Discrete Mathematics)",
  "Kompleks Analiz (Complex Analysis)", "Dönüşüm Yöntemleri (Transform Methods)", "Optimizasyon (Optimization)",
  "Tensör Analizi (Tensor Calculus)", "Geometri ve Topoloji (Geometry & Topology)", "Varyasyonlar Hesabı (Calculus of Variations)",
  "Soyut Cebir ve Grup Teorisi (Abstract Algebra & Group Theory)", "Dinamik Sistemler ve Kaos Teorisi (Dynamical Systems & Chaos Theory)",
  "Bulanık Mantık ve Kümeler Teorisi (Fuzzy Logic & Set Theory)", "Bilgi Teorisi (Information Theory)", "Fraktal Geometri (Fractal Geometry)",
  "Sayılar Teorisi (Number Theory)", "Stokastik Hesap (Stochastic Calculus)", "Kategori Teorisi (Category Theory)",
];

const LINEAR_ALGEBRA_TOPIC_KEYS = [
  "vectorsVectorSpaces", "matricesMatrixAlgebra", "linearEquationSystems", "determinants",
  "linearTransformations", "eigenvaluesEigenvectors", "innerProductOrthogonality", "numericalAdvancedLinearAlgebra",
];

const PHYSICS_LABELS = [
  "Klasik Mekanik (Classical Mechanics)", "Elektromanyetizma (Electromagnetism)", "Termodinamik (Thermodynamics)",
  "İstatistiksel Fizik (Statistical Physics)", "Akışkanlar Mekaniği (Fluid Mechanics)", "Dalga Mekaniği ve Akustik (Wave Mechanics & Acoustics)",
  "Optik ve Fotonik (Optics & Photonics)", "Katı Hal ve Yoğun Madde Fiziği (Solid State & Condensed Matter Physics)", "Malzeme Fiziği (Materials Physics)",
  "Kuantum Mekaniği (Quantum Mechanics)", "Atom ve Molekül Fiziği (Atomic & Molecular Physics)", "Nükleer Fizik (Nuclear Physics)",
  "Parçacık Fiziği / Yüksek Enerji Fiziği (Particle / High Energy Physics)", "Görelilik (Özel ve Genel Görelilik - Relativity)",
  "Astrofizik ve Kozmoloji (Astrophysics & Cosmology)", "Plazma Fiziği (Plasma Physics)", "Biyofizik (Biophysics)",
  "Jeofizik (Geophysics)", "Kuantum Alan Teorisi (Quantum Field Theory)", "Sicim Teorisi ve Kuantum Kütleçekimi (String Theory & Quantum Gravity)",
];

const CHEMISTRY_COPY_KEYS = [
  "generalChemistry", "analyticalChemistry", "inorganicChemistry", "organicChemistry", "physicalChemistry",
  "biochemistry", "electrochemistry", "thermochemistry", "polymerChemistry", "materialsSolidStateChemistry",
  "quantumChemistry", "environmentalChemistry", "nuclearChemistry", "industrialChemistry", "spectroscopy",
  "computationalChemistry", "photochemistry", "medicinalPharmaceuticalChemistry", "supramolecularChemistry", "astrochemistry",
];

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), createBindings(), createContext());
}

async function readAppStyles() {
  const paths = ["globals.css", "learning-catalog.css", "learning-home.css"];
  const styles = await Promise.all(paths.map((path) =>
    readFile(new URL(`../app/${path}`, import.meta.url), "utf8")));
  return styles.join("\n");
}

function createBindings() {
  return { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
}

function createContext() {
  return { waitUntil() {}, passThroughOnException() {} };
}

test("server-renders the Enderun studio shell", async () => {
  const response = await render();
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Enderun<\/title>/i);
  assert.match(html, /Interactive engineering learning studio/);
  assert.match(html, /class="simulation-page-title">Linear Vibration<\/h2>/);
  assert.match(html, /m q̈ \+ kq = 0/);
  assert.match(html, />Equations</);
  assert.match(html, /<math aria-label="m q̈ \+ kq = 0"/);
  assert.doesNotMatch(html, /Helical spring dynamics|equation-summary/);
});

test("assigns every animation topic one unique stable page code", async () => {
  const [topicIds, pageCodes, reference, studio, styles] = await Promise.all([
    readFile(new URL("../app/presentation/constants/simulationCatalogIds.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/simulationPageCodes.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationPageReference.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  const topicCatalog = topicIds.match(/SIMULATION_TOPIC_IDS = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
  const topicCount = (topicCatalog.match(/^  \w+: "/gm) ?? []).length;
  const codes = pageCodes.match(/END-ANI-\d{3}/g) ?? [];
  assert.equal(codes.length, topicCount);
  assert.equal(new Set(codes).size, codes.length);
  assert.match(reference, /SIMULATION_PAGE_CODES\[props\.simulationId\]/);
  assert.match(studio, /!navigation\.isHome && <SimulationPageReference simulationId=\{navigation\.activeSimulationId\} \/>/);
  assert.match(styles, /\.simulation-page-reference\s*{[^}]*bottom:\s*var\(--layout-gap\)[^}]*left:\s*var\(--layout-gap\)[^}]*position:\s*fixed/);
  assert.doesNotMatch(studio, /<main[^>]*>[\s\S]*<SimulationPageReference/);
});

test("opens available simulation leaves directly without the launch page fallback", async () => {
  const [studio, home, tree, details, service, styles, copy, response] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/presentation/components/LearningHome.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/LearningTree.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/LearningNodeDetails.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/LearningTreeService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/learning-home.css", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(studio, /useState\(!initialSimulation\)/);
  assert.match(studio, /navigation\.setIsHome\(false\)/);
  assert.match(studio, /hidden=\{!props\.navigation\.isHome\}[\s\S]*<LearningHome/);
  assert.match(home, /<LearningTree[\s\S]*<LearningNodeDetails expandedNodeIds=\{selectedPath\.map/);
  assert.match(home, /node\?\.simulation\?\.isAvailable[\s\S]*onSimulationSelect\(node\.simulation\)/);
  assert.match(home, /onSelect=\{selectNode\}/);
  assert.match(home, /onNodeSelect=\{selectNode\}/);
  assert.match(tree, /knowledge-tree-root/);
  assert.match(service, /findLearningNode\(node\.children, nodeId\)/);
  assert.match(details, /UI_COPY\.prerequisites[\s\S]*UI_COPY\.relatedTopics/);
  assert.doesNotMatch(details, /learning-launch-action|openSimulation|onSimulationSelect/);
  assert.doesNotMatch(styles, /\.learning-launch-action/);
  assert.doesNotMatch(copy, /openSimulation/);
  assert.match(html, /Explore the knowledge map/);
  assert.match(html, /class="learning-home"/);
});

test("opens subjects side by side and reveals child topics only in the branches panel", async () => {
  const [home, tree, details, service, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/LearningHome.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/LearningTree.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/LearningNodeDetails.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/LearningTreeService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/learning-home.css", import.meta.url), "utf8"),
  ]);
  assert.match(styles, /knowledge-tree-root[\s\S]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(styles, /learning-branch-grid[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(details, /renderBranches\(props\)[\s\S]*renderBranchNode\(child, props\)/);
  assert.match(home, /findLearningPath\(props\.tree, selectedNode\.id\)/);
  assert.match(details, /node\.children\.map\(\(child\) => renderBranchNode\(child, props\)\)/);
  assert.match(styles, /learning-branch-children[\s\S]*border-left/);
  assert.match(tree, /is-path-active/);
  assert.match(service, /getLearningAvailabilityClass[\s\S]*has-available-content[\s\S]*is-planned-content/);
  assert.match(tree, /getLearningAvailabilityClass\(node\)/);
  assert.match(details, /learning-branch-card \$\{availabilityClass\}/);
  assert.match(styles, /learning-branch-card\.is-planned-content > strong/);
  assert.doesNotMatch(`${home}\n${tree}\n${styles}`, /onExpand|onToggle|knowledge-tree-level|renderExpandedLevels/);
  assert.doesNotMatch(`${tree}\n${styles}`, /knowledge-tree li > ul|<li key=\{node\.id\}>/);
});

test("keeps the learning home and serves the interactive network directly on its own route", async () => {
  const [homeResponse, networkResponse, home, service, networkPage, styles, copy] = await Promise.all([
    render(),
    render("/knowledge-network"),
    readFile(new URL("../app/presentation/components/LearningHome.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/KnowledgeGraphService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/KnowledgeNetworkPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/knowledge-network.css", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
  ]);
  const homeHtml = await homeResponse.text();
  const networkHtml = await networkResponse.text();
  assert.match(homeHtml, /class="learning-home"/);
  assert.match(home, /<h2><Link className="learning-home-title-link" href="\/knowledge-network">\{UI_COPY\.learningHomeTitle\}<\/Link><\/h2>/);
  assert.doesNotMatch(`${home}\n${copy}`, /openKnowledgeNetwork|knowledge-network-link/);
  assert.match(networkHtml, /class="knowledge-network-page"/);
  assert.match(networkHtml, /Trace how knowledge branches and reconnects/);
  assert.match(service, /getLearningTree|LearningTreeNode/);
  assert.match(service, /prerequisiteNodeIds|relatedNodeIds/);
  assert.doesNotMatch(`${networkPage}\n${styles}\n${copy}`, /KnowledgeGraphControls|KnowledgeGraphLegend|knowledge-network-panel|Reset view|Branch connection/);
});

test("opens Enderun Mobile beside Export image and redirects the legacy iframe route", async () => {
  const [homeResponse, mobileResponse, header, constants, styles] = await Promise.all([
    render(),
    render("/enderun-mobile"),
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/mobileAppConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  const homeHtml = await homeResponse.text();
  assert.match(homeHtml, /Enderun Mobile/);
  assert.match(header, /UI_COPY\.exportAction[\s\S]*className="mobile-app-action"/);
  assert.match(header, /href=\{MOBILE_APP_SOURCE\}[\s\S]*target="_blank"/);
  assert.match(styles, /\.mobile-app-action\s*{[\s\S]*width:\s*34px/);
  assert.equal(mobileResponse.status, 308);
  assert.equal(mobileResponse.headers.get("location"), "https://enderun.ai.studio/");
  assert.match(constants, /MOBILE_APP_SOURCE\s*=\s*\r?\n?\s*"https:\/\/enderun\.ai\.studio\/"/);
  assert.doesNotMatch(constants, /ais-pre-.+\.run\.app/);
  assert.doesNotMatch(`${header}\n${constants}`, /MOBILE_APP_ROUTE|iframe|geolocation/);
});

test("opens network nodes through one canonical learning destination", async () => {
  const [simulationResponse, topicResponse, canvas, menu, navigation] = await Promise.all([
    render("/?learningNode=vectors-vector-spaces"),
    render("/?learningNode=linear-algebra"),
    readFile(new URL("../app/presentation/components/KnowledgeGraphCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/KnowledgeNodeContextMenu.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/LearningNodeNavigationService.ts", import.meta.url), "utf8"),
  ]);
  const simulationHtml = await simulationResponse.text();
  const topicHtml = await topicResponse.text();
  assert.match(canvas, /onContextMenu=.*props\.onContextMenu/);
  assert.match(menu, /role="menu"[\s\S]*role="menuitem"[\s\S]*knowledgeNetworkOpen/);
  assert.match(navigation, /LEARNING_NAVIGATION\.nodeQueryKey/);
  assert.match(simulationHtml, /<main class="app-shell">/);
  assert.match(simulationHtml, /Vector Spaces/);
  assert.match(topicHtml, /<main class="app-shell" hidden="">/);
  assert.match(topicHtml, /aria-pressed="true"[^>]*><strong>Linear Algebra/);
});

test("opens the matrix laboratory without restoring the spring fallback", async () => {
  const [response, mathematics, studio, lab, flow, routes, routePaths, routeService, grid, algebra, styles] = await Promise.all([
    render("/?learningNode=matrices-matrix-algebra"),
    readFile(new URL("../app/presentation/constants/mathematicsFoundations.ts", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/components/MatrixLab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MatrixOperationFlow.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useMatrixCellRoutes.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MatrixCellRoutes.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MatrixRoutePathService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MatrixGrid.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/MatrixAlgebraService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  const html = await response.text();
  assert.match(mathematics, /matricesMatrixAlgebra[\s\S]*isAvailable: true/);
  assert.match(studio, /matricesMatrixAlgebra\) return <MatrixLab/);
  assert.match(lab, /MatrixOperationSelector[\s\S]*MatrixEditor[\s\S]*MatrixResultPanel[\s\S]*MatrixPropertiesPanel/);
  assert.match(flow, /MatrixCellRoutes[\s\S]*name="C"/);
  assert.match(flow, /MatrixTerm name="A"[\s\S]*MatrixTerm name="B"/);
  assert.match(flow, /getProductCells[\s\S]*createCell\("A", row, sourceColumn[\s\S]*createCell\("B", sourceRow, column/);
  assert.match(flow, /setRoutesPinned\(true\)/);
  assert.match(flow, /areRoutesPinned \? "\*" : null/);
  assert.doesNotMatch(flow, /MatrixFlowRoutes|matrix-flow-node|matrix-flow-operator/);
  assert.match(routes, /querySelector<HTMLElement>\(getCellSelector\(cell\)\)/);
  assert.match(routes, /routePathService\.create\(geometry\)/);
  assert.match(routes, /source,[\s\S]*target:\s*getElementRectangle/);
  assert.doesNotMatch(routes, /getElementCenter|getCellCenter/);
  assert.doesNotMatch(routes, /getObstacles|MATRIX_ROUTE_OBSTACLE_PADDING/);
  assert.match(routeService, /rounded orthogonal routes[\s\S]*source\.x[\s\S]*target\.x[\s\S]*getLaneY/);
  assert.match(routes, /groupSources\(sources\)[\s\S]*index === 0/);
  assert.match(routes, /sourceBounds = expandRectangle\(getElementsRectangle/);
  assert.doesNotMatch(routeService, /findPath|createBlockedKeys|MATRIX_ROUTE_GRID_SIZE/);
  assert.match(grid, /className="matrix-entry-value"[\s\S]*data-matrix-name/);
  assert.match(routePaths, /MATRIX_ROUTE_CORNER_RADIUS[\s\S]*Q \$\{corner\.x\} \$\{corner\.y\}/);
  assert.match(routePaths, /sourceBounds/);
  assert.match(routePaths, /matrix-flow-cluster/);
  assert.doesNotMatch(routePaths, /marker|MATRIX_FLOW_MARKER_IDS/);
  assert.match(routePaths, /data-route-id=\{route\.id\}/);
  assert.match(algebra, /constructor\(private readonly analysis: IMatrixAnalysisService\)/);
  assert.match(algebra, /getColumnCount\(first\) !== second\.length/);
  assert.match(styles, /\.matrix-lab-grid\s*{[^}]*grid-template-columns:/);
  assert.match(styles, /\.matrix-operation-flow\s*{[^}]*display:\s*flex/);
  assert.match(styles, /\.matrix-flow-route\s*{[^}]*opacity:\s*0\.04/);
  assert.match(styles, /\.matrix-flow-hit\s*{[^}]*stroke-width:\s*14/);
  assert.match(styles, /\.matrix-flow-route-group:is\(:hover, \.is-active\) \.matrix-flow-route\s*{[^}]*opacity:\s*0\.82/);
  assert.match(styles, /\.matrix-flow-route-group:hover \.matrix-flow-route\s*{[^}]*opacity:\s*1/);
  assert.doesNotMatch(styles, /matrix-flow-arrow|marker-end/);
  assert.doesNotMatch(styles, /\.matrix-flow-node|\.matrix-flow-operator|\.matrix-flow-routes/);
  assert.match(html, /Matrix Operations and Structure/);
  assert.match(html, /Selected cell/);
  assert.doesNotMatch(html, /class="simulation-layout/);
});

test("links matrices to the reserved tensor topic without restoring the spring fallback", async () => {
  const [matrixResponse, tensorResponse, foundations, studio, matrixLab, tree] = await Promise.all([
    render("/?learningNode=matrices-matrix-algebra"),
    render("/?learningNode=tensors-multidimensional-arrays"),
    readFile(new URL("../app/presentation/constants/mathematicsFoundations.ts", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/components/MatrixLab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningTree.ts", import.meta.url), "utf8"),
  ]);
  const matrixHtml = await matrixResponse.text();
  const tensorHtml = await tensorResponse.text();
  assert.match(foundations, /tensorCalculus\) return getTensorCalculusSimulations/);
  assert.match(matrixLab, /onOpenTensorTopic[\s\S]*tensorBridgeAction/);
  assert.match(studio, /tensorsMultidimensionalArrays\) return <TensorTopicPlaceholder/);
  assert.match(tree, /matricesMatrixAlgebra.*tensorsMultidimensionalArrays/);
  assert.match(matrixHtml, /Tensors and Multidimensional Arrays/);
  assert.match(tensorHtml, /This topic is reserved in the curriculum/);
  assert.doesNotMatch(tensorHtml, /class="simulation-layout/);
});

test("maps cross-disciplinary relations without restoring the old roadmap", async () => {
  const [tree, workspace, copy, styles] = await Promise.all([
    readFile(new URL("../app/presentation/constants/learningTree.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(tree, /SIMULATION_TOPIC_IDS\.linearVibration[\s\S]*differentialEquations[\s\S]*waveMechanicsAcoustics[\s\S]*materialsPhysics/);
  assert.doesNotMatch(`${workspace}\n${copy}\n${styles}`, /RoadmapPanel|roadmap-panel|roadmapTitle|roadmapBody|Next modules/);
  await assert.rejects(readFile(new URL("../app/presentation/components/RoadmapPanel.tsx", import.meta.url), "utf8"));
});

test("uses one selectable equation catalog and does not restore static equation constants", async () => {
  const [catalog, copy, panel, browser, studio, simulationConstants] = await Promise.all([
    readFile(new URL("../app/domain/constants/equationCatalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationBrowser.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/domain/constants/simulationConstants.ts", import.meta.url), "utf8"),
  ]);
  assert.match(catalog, /UI_COPY\.simpleSpringMassModel/);
  assert.match(catalog, /UI_COPY\.completeSystemEquation/);
  assert.match(copy, /simpleSpringMassModel: "Simple spring–mass model"/);
  assert.match(panel, /getEquationDefinition\(props\.activeEquationId/);
  assert.match(browser, /aria-pressed=\{isSelected\}/);
  assert.match(browser, /data-equation-id=\{equation\.id\}/);
  assert.match(panel, /<EquationNotation id=\{equation\.previewNotationId\}/);
  assert.match(browser, /<EquationNotation id=\{line\.notationId\}/);
  assert.match(studio, /setEquationId\(id\)/);
  assert.match(catalog, /UI_COPY\.stickingCondition/);
  assert.doesNotMatch(simulationConstants, /HORIZONTAL_EQUATION_TEXT|VERTICAL_EQUATION_TEXT|STIFFNESS_EQUATION_TEXT/);
});

test("loads one modern math font source for every mathematical surface", async () => {
  const [layout, styles] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /Noto_Sans_Math/);
  assert.match(layout, /variable: "--font-math"/);
  assert.match(layout, /notoSansMath\.variable/);
  assert.match(styles, /--math-font-family:\s*var\(--font-math\)/);
  assert.match(styles, /\.equation-panel math,[\s\S]*font-family:\s*var\(--math-font-family\)/);
  assert.match(styles, /\.vector-name-value\s*{[^}]*font-family:\s*var\(--math-font-family\)/);
  assert.match(styles, /\.vector-name-editor input\s*{[^}]*font-family:\s*var\(--math-font-family\)/);
  assert.match(styles, /\.vector-arrow text\s*{[^}]*font-family:\s*var\(--math-font-family\)/);
  assert.doesNotMatch(styles, /font-family:\s*"Cambria Math"/);
});

test("shows the current system name centered above Equations and removes the old header subtitle", async () => {
  const [header, panel, studio, copy, styles, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationPanel.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(panel, /simulation-page-title[^>]*>\{props\.systemTitle\}<\/h2>[\s\S]*equation-panel/);
  assert.match(studio, /systemTitle=\{UI_COPY\.linearVibration\}/);
  assert.match(styles, /\.equation-region\s*{[^}]*position:\s*relative/);
  assert.match(styles, /\.simulation-page-title\s*{[^}]*bottom:\s*calc\(100% \+ 6px\)[^}]*color:\s*var\(--accent-strong\)[^}]*position:\s*absolute[^}]*text-align:\s*center[^}]*text-transform:\s*uppercase[^}]*width:\s*100%/);
  assert.doesNotMatch(styles, /\.simulation-page-title\s*{[^}]*(?:margin|padding|position:\s*(?:static|relative))/);
  assert.match(html, /class="simulation-page-title">Linear Vibration<\/h2>/);
  assert.doesNotMatch(`${header}\n${copy}\n${styles}\n${html}`, /moduleTitle|module-summary|Linear vibration lab|Doğrusal titreşim laboratuvarı/);
});

test("keeps equation browser symbol explanations collapsed and centrally sourced", async () => {
  const [browser, list, table, catalog, copy, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/EquationBrowser.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationSymbolList.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationSymbolTable.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/equationSymbolCatalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(browser, /<EquationSymbolList equation=\{equation\}/);
  assert.match(list, /<details className="equation-symbols">/);
  assert.doesNotMatch(list, /<details[^>]*open/);
  assert.match(list, /<EquationSymbolTable equation=\{props\.equation\}/);
  assert.match(table, /<table className="equation-symbol-table">/);
  assert.match(table, /UI_COPY\.equationSymbolNotation[\s\S]*UI_COPY\.equationSymbolMeaning[\s\S]*UI_COPY\.equationSymbolUnit/);
  assert.match(table, /<tbody>\{getEquationSymbols\(props\.equation\)\.map\(renderSymbol\)\}<\/tbody>/);
  assert.match(table, /<tr key=\{symbol\.id\}>[\s\S]*<td><code>\{symbol\.symbol\}<\/code><\/td>[\s\S]*<td>\{symbol\.meaning\}<\/td>[\s\S]*<td>\{symbol\.unit\}<\/td>/);
  assert.match(catalog, /NOTATION_SYMBOLS/);
  assert.match(catalog, /UI_COPY\.symbolMass/);
  assert.match(copy, /equationSymbols: "Symbols"/);
  assert.match(styles, /\.equation-symbol-table\s*{[^}]*border-collapse:\s*collapse[^}]*width:\s*100%/);
  assert.match(styles, /\.equation-symbol-table th,[\s\S]*\.equation-symbol-table td\s*{[^}]*border:\s*1px solid var\(--line\)/);
  assert.doesNotMatch(table, /<dl|<dt|<dd/);
  assert.doesNotMatch(styles, /\.equation-panel span\s*{/);
});

test("opens main equation symbols in the shared external-window path", async () => {
  const [panel, studio, symbolWindow, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/EquationPanel.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/components/EquationSymbolsWindow.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/externalWindowConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(panel, /className="equation-symbol-trigger"[\s\S]*onClick=\{props\.onOpenSymbols\}/);
  assert.doesNotMatch(panel, /EquationSymbolList/);
  assert.match(studio, /useExternalWindow\(UI_COPY\.equationSymbolWindowTitle, EXTERNAL_WINDOW_VARIANTS\.equationSymbols\)/);
  assert.match(studio, /onOpenSymbols=\{props\.external\.symbolWindow\.open\}/);
  assert.match(symbolWindow, /<EquationSymbolTable equation=\{props\.equation\}/);
  assert.match(symbolWindow, /createPortal\(content, props\.container\)/);
  assert.match(constants, /"equation-symbols": \{ name: "enderun-equation-symbols"/);
  assert.match(styles, /\.equation-symbol-trigger:hover/);
});

test("does not restore the old starter preview path", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview|_sites-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview|_sites-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});

test("keeps the motion viewport driven by an animation clock", async () => {
  const studio = await readStudioSources();
  assert.match(studio, /useAnimationClock\(simulation\.samples, graphs\.setFrameIndex, activeSimulationId === SIMULATION_TOPIC_IDS\.linearVibration\)/);
  assert.match(studio, /if \(!isEnabled \|\| samples\.length === 0\) return/);
  assert.match(studio, /ANIMATION_INTERVAL_MS/);
  assert.match(studio, /getNextFrame\(current, samples\.length\)/);
  assert.match(studio, /Math\.min\(current \+ 1, Math\.max\(sampleCount - 1, 0\)\)/);
  assert.doesNotMatch(studio, /\(current \+ 1\) % sampleCount/);
});

test("uses a depth-aware physical helix without artificial motion lag", async () => {
  const [viewport, spring, geometry, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/RealisticSpring.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/SpringGeometryService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /<RealisticSpring \{\.\.\.springProps\} orientation=\{props\.orientation\}/);
  assert.match(spring, /className="spring-outline"/);
  assert.match(spring, /createSpringGeometry\(props\.activeCoilCount/);
  assert.match(spring, /spring-wire-front/);
  assert.match(spring, /spring-wire-back/);
  assert.match(geometry, /Math\.cos\(angle\) \* envelope/);
  assert.match(geometry, /SPRING_END_TAPER_TURNS/);
  assert.doesNotMatch(styles, /\.spring\s*\{[^}]*repeating-linear-gradient\(90deg/);
  assert.doesNotMatch(styles, /transition:\s*--mass-axis-position/);
});

test("keeps the spring endpoint and mass on one animated position source", async () => {
  const [viewport, spring, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/RealisticSpring.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /"--mass-axis-position": `\$\{position\}px`/);
  assert.doesNotMatch(viewport, /springLength|createMassStyle/);
  assert.doesNotMatch(spring, /readonly length|props\.length|moving-spring/);
  assert.match(styles, /width:\s*calc\(var\(--mass-axis-position\) - var\(--spring-anchor-position\)\)/);
  assert.match(styles, /left:\s*var\(--mass-axis-position\)/);
  assert.match(styles, /height:\s*calc\(var\(--mass-axis-position\) - var\(--spring-anchor-position\)\)/);
  assert.match(styles, /top:\s*var\(--mass-axis-position\)/);
  assert.match(styles, /@property --mass-axis-position/);
  assert.doesNotMatch(styles, /\.moving-spring|\.moving-mass/);
  assert.doesNotMatch(viewport, /layoutService/);
});

test("removes the nested viewport frame and aligns systems with the graph start", async () => {
  const [viewport, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(viewport, /motion-stage|stageRef/);
  assert.doesNotMatch(styles, /\.motion-stage/);
  assert.match(viewport, /className="motion-canvas"/);
  assert.match(styles, /\.motion-canvas\s*{[^}]*flex:\s*1[^}]*min-height:\s*0[^}]*overflow:\s*hidden/);
  assert.match(viewport, /"--content-start-position": `\$\{GRAPH_MARGIN_LEFT\}px`/);
  assert.match(styles, /\.motion-scene\s*{\s*left:\s*0/);
  assert.match(styles, /\.wall\s*{[^}]*left:\s*var\(--content-start-position\)/);
  assert.match(styles, /\.motion-scene\.vertical \.wall\s*{[^}]*left:\s*var\(--content-start-position\)/);
  assert.match(styles, /\.spring\.vertical\s*{[^}]*left:\s*var\(--vertical-spring-left-position\)/);
  assert.match(styles, /\.mass\.vertical\s*{[^}]*left:\s*var\(--vertical-mass-left-position\)/);
  assert.match(viewport, /const verticalAxis = GRAPH_MARGIN_LEFT \+ MASS_BLOCK_WIDTH_PX \/ 2/);
  assert.doesNotMatch(viewport, /VERTICAL_SYSTEM_SUPPORT_WIDTH_PX \/ 2/);
  assert.doesNotMatch(styles, /\.motion-scene\.vertical\s*{[^}]*left:\s*50%/);
});

test("opens motion and graph panels through one synchronized external-window path", async () => {
  const [workspace, panel, handle, hook, closureMonitor, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/DetachablePanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ExternalWindowHandle.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useExternalWindow.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/ExternalWindowClosureMonitor.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/externalWindowConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.equal((workspace.match(/<DetachablePanel/g) ?? []).length, 2);
  assert.match(panel, /ExternalWindowHandle/);
  assert.match(handle, /external-window-handle/);
  assert.match(panel, /useExternalWindow/);
  assert.match(panel, /createPortal\(props\.children, panel\.container\)/);
  assert.match(panel, /if \(panel\.container\) return createPortal/);
  assert.doesNotMatch(panel, /detachable-panel-placeholder|is-external/);
  assert.doesNotMatch(styles, /\.detachable-panel-placeholder|\.detachable-panel-shell\.is-external/);
  assert.doesNotMatch(hook, /isOpen/);
  assert.match(hook, /window\.open\(/);
  assert.match(hook, /popup=yes,resizable=yes/);
  assert.match(hook, /beforeunload/);
  assert.match(hook, /monitorExternalWindowClosure\(window, popup, handleClose\)/);
  assert.match(hook, /popupRef\.current !== popup/);
  assert.match(closureMonitor, /setInterval[\s\S]*popup\.closed[\s\S]*beforeunload/);
  assert.match(hook, /window\.open\(EXTERNAL_WINDOW_PAGE_PATH/);
  assert.match(hook, /EXTERNAL_WINDOW_READY_EVENT[\s\S]*popup\.customElements\.get\("math-field"\)/);
  assert.doesNotMatch(hook, /copyDocumentStyles|body\.replaceChildren/);
  assert.match(constants, /EXTERNAL_WINDOW_CONFIGS/);
  assert.match(constants, /equations:/);
  assert.doesNotMatch(panel, /WindowLayer|WindowCloseButton|onPointerMove/);
  await assert.rejects(readFile(new URL("../app/presentation/hooks/useDetachablePanel.ts", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/presentation/hooks/useExternalPanelWindow.ts", import.meta.url), "utf8"));
  const detachHandleStyles = styles.match(/\.external-window-handle\s*\{([^}]*)\}/)?.[1] ?? "";
  assert.match(detachHandleStyles, /var\(--muted\) 26% 30%/);
  assert.match(detachHandleStyles, /var\(--muted\) 45% 54%/);
  assert.match(detachHandleStyles, /left:\s*2px/);
  assert.match(detachHandleStyles, /top:\s*2px/);
  assert.doesNotMatch(detachHandleStyles, /right:/);
  assert.doesNotMatch(detachHandleStyles, /bottom:/);
  assert.match(styles, /\.external-window-root\s*{[^}]*min-height:\s*100vh[^}]*width:\s*100vw/);
  assert.doesNotMatch(styles, /\.detached-panel-window|\.detached-panel-resize-handle/);
});

test("switches stiffness between direct and geometry-derived sources", async () => {
  const [state, solver, force, parameterIds, modelCatalog, stateBuilder, mechanics] = await Promise.all([
    readFile(new URL("../app/domain/entities/SpringMassState.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/infrastructure/HybridSpringMassSolver.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/SpringForceService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/simulationParameterIds.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/equationModelCatalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/SpringMassStateBuilder.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/HelicalSpringMechanicsService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(state, /readonly stiffnessNPerM/);
  assert.match(state, /extends SpringMassModel/);
  assert.match(parameterIds, /stiffness: "stiffnessNPerM"/);
  assert.match(modelCatalog, /BASIC_MODEL[^\n]*false, false, false, false/);
  assert.match(modelCatalog, /HELICAL_MODEL[^\n]*true, true, false, false/);
  assert.match(stateBuilder, /getEquationModel\(equationId, orientation\)/);
  assert.match(solver, /forceService\.calculate/);
  assert.match(force, /mechanics\.stiffnessNPerM/);
  assert.match(force, /mechanics\.effectiveMassKg/);
  assert.match(mechanics, /wireDiameterM \*\* 4/);
  assert.match(mechanics, /state\.isStiffnessDerived \? derivedStiffnessNPerM : state\.stiffnessNPerM/);
  assert.match(mechanics, /state\.isSpringMassIncluded \? springMassKg \/ EFFECTIVE_SPRING_MASS_DIVISOR : 0/);
});

test("filters parameter inputs through the selected equation profile", async () => {
  const [panel, workspace, profile, studio, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/equationParameterProfiles.ts", import.meta.url), "utf8"),
    readStudioSources(),
    render(),
  ]);
  const html = await response.text();
  assert.match(panel, /getEquationParameterProfile\(props\.activeEquationId, props\.orientation\)/);
  assert.match(panel, /ids\.includes\(parameter\.id\)/);
  assert.match(workspace, /activeEquationId=\{props\.activeEquationId\}/);
  assert.match(profile, /EQUATION_IDS\.damped[^\n]*IDS\.damping/);
  assert.match(profile, /id === EQUATION_IDS\.complete[\s\S]*createCompleteProfile[\s\S]*IDS\.friction/);
  assert.match(studio, /function selectEquation[\s\S]*setEquationId\(id\)[\s\S]*equationWindow\.close/);
  assert.doesNotMatch(studio, /function selectEquation[\s\S]{0,180}setParameters/);
  assert.match(html, /aria-label="Stiffness, k"/);
  assert.doesNotMatch(html, /Damping, c|Surface friction|Young&#x27;s modulus/);
});

test("shows calculated quantities as read-only values for derived equations", async () => {
  const [panel, values, groups, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationDerivedValues.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/parameterGroups.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(panel, /profile\.derivedParameterIds\.length > 0 && <EquationDerivedValues/);
  assert.match(values, /mechanics\.shearModulusPa/);
  assert.match(values, /mechanics\.stiffnessNPerM/);
  assert.match(values, /mechanics\.springMassKg/);
  assert.match(values, /mechanics\.effectiveMassKg/);
  assert.match(values, /mechanics\.staticExtensionM/);
  assert.doesNotMatch(values, /<input|onChange/);
  assert.match(groups, /spring[\s\S]*mass[\s\S]*advancedSpring[\s\S]*motionAndResistance/);
  assert.match(html, /<h3>Spring<\/h3>[\s\S]*<h3>Mass<\/h3>[\s\S]*<h3>Motion &amp; resistance<\/h3>/);
});

test("removes the manual advanced-mode path from the active parameter flow", async () => {
  const [panel, workspace, studio, constants] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/constants/externalWindowConstants.ts", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(panel, /AdvancedParameterControls|isAdvancedMode|onAdvancedModeChange/);
  assert.doesNotMatch(workspace, /isAdvancedMode|onAdvancedModeChange/);
  assert.doesNotMatch(studio, /setAdvancedMode|useState\(false\)/);
  assert.doesNotMatch(constants, /spring-properties|springProperties/);
  await assert.rejects(readFile(new URL("../app/presentation/components/AdvancedParameterControls.tsx", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/presentation/components/SpringPropertiesPanel.tsx", import.meta.url), "utf8"));
});

test("stacks every parameter title above its values through the shared control", async () => {
  const [panel, control, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ParameterControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(panel, /<ParameterControl/);
  assert.match(control, /parameter-title[\s\S]*parameter-metadata[\s\S]*<NumericRangeInput/);
  assert.match(styles, /\.parameter-metadata\s*{[^}]*justify-content:\s*space-between[^}]*width:\s*100%/);
  assert.doesNotMatch(control, /parameter-control-heading|parameter-label/);
});

test("adds one exact zero target only to ranges spanning both signs", async () => {
  const [control, marker, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ParameterZeroMarker.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/parameterControlConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(control, /<ParameterZeroMarker parameter=\{parameter\}/);
  assert.match(marker, /parameter\.min < PARAMETER_ZERO_VALUE && parameter\.max > PARAMETER_ZERO_VALUE/);
  assert.match(marker, /\(PARAMETER_ZERO_VALUE - parameter\.min\) \/ \(parameter\.max - parameter\.min\)/);
  assert.match(marker, /props\.onSelect\(PARAMETER_ZERO_VALUE\)/);
  assert.match(constants, /PARAMETER_ZERO_VALUE = 0/);
  assert.match(styles, /\.parameter-zero-marker\s*{[^}]*width:\s*26px/);
  assert.doesNotMatch(control, /min < 0|maximum > 0/);
});

test("replaces the Governing equation label with the Equations trigger", async () => {
  const [panel, styles, constants, studio] = await Promise.all([
    readFile(new URL("../app/presentation/components/EquationPanel.tsx", import.meta.url), "utf8"),
    readAppStyles(),
    readFile(new URL("../app/domain/constants/simulationConstants.ts", import.meta.url), "utf8"),
    readStudioSources(),
  ]);
  assert.match(panel, /equation-region">[\s\S]*equation-browser-trigger[\s\S]*className="equation-panel"/);
  assert.doesNotMatch(panel, /className="equation-main">[\s\S]*equation-browser-trigger/);
  assert.doesNotMatch(panel, /UI_COPY\.equationTitle|Governing equation/);
  assert.doesNotMatch(panel, /equation-summary|PHASE_LABEL|formatStiffnessSummary|mechanics/);
  assert.doesNotMatch(constants, /PHASE_LABEL|Helical spring dynamics/);
  assert.doesNotMatch(styles, /\.equation-summary/);
  assert.doesNotMatch(studio, /<EquationPanel[^>]*mechanics=/);
  assert.match(styles, /--catalog-heading-row-height:\s*27px/);
  assert.match(styles, /\.learning-catalog > h2\s*{[^}]*height:\s*var\(--catalog-heading-row-height\)/);
  assert.match(styles, /\.equation-browser-trigger\s*{[^}]*height:\s*var\(--catalog-heading-row-height\)[^}]*top:\s*var\(--panel-padding\)/);
  assert.doesNotMatch(styles, /--equation-trigger-gap|\.equation-browser-trigger\s*{[^}]*bottom:/);
});

test("renders examples only inside the contextual catalog details", async () => {
  const response = await render();
  const html = await response.text();
  assert.match(html, /Mathematics/);
  assert.match(html, /Physics/);
  assert.match(html, /Chemistry/);
  assert.match(html, /Linear Vibration/);
  assert.match(html, /Vector Mechanics/);
  assert.match(html, /Force and Moment Equilibrium/);
  assert.match(html, /Projectile Motion/);
  assert.match(html, /Friction on an Inclined Plane/);
  assert.match(html, /Work-Energy Principle/);
  assert.match(html, /Impulse and Momentum/);
  assert.match(html, /Rigid-Body Rotation/);
  assert.match(html, /Center of Mass/);
  assert.equal((html.match(/Planned simulation/g) ?? []).length, 7);
  assert.doesNotMatch(html, /Underdamped|Near critical|Overdamped/);
  const parameterPanel = await readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(parameterPanel, /preset|onPresetSelect/i);
});

test("orders the learning catalog as Mathematics, Physics, then Chemistry", async () => {
  const catalog = await readFile(new URL("../app/presentation/constants/learningCatalog.ts", import.meta.url), "utf8");
  const mathematics = catalog.indexOf('id: "mathematics"');
  const physics = catalog.indexOf('id: "physics"');
  const chemistry = catalog.indexOf('id: "chemistry"');
  assert.ok(mathematics >= 0 && mathematics < physics);
  assert.ok(physics < chemistry);
});

test("keeps catalog foundations collapsed until one subject is expanded", async () => {
  const [catalog, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/LearningCatalog.tsx", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.match(catalog, /useState<string \| null>\(null\)/);
  assert.match(catalog, /current === subjectId \? null : subjectId/);
  assert.match(catalog, /aria-expanded=\{isExpanded\}/);
  assert.match(catalog, /className="foundation-list" hidden=\{!isExpanded\}/);
  assert.match(styles, /\.subject-trigger\[aria-expanded="true"\]/);
  assert.doesNotMatch(catalog, /<h3>\{subject\.label\}<\/h3>/);
});

test("distinguishes empty and populated learning catalog topics", async () => {
  const [catalog, styles, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/LearningCatalog.tsx", import.meta.url), "utf8"),
    readAppStyles(),
    render(),
  ]);
  const html = await response.text();
  assert.match(catalog, /foundation\.simulations\.length > 0 \? " has-content" : " is-empty"/);
  assert.match(styles, /\.foundation-link\.is-empty\s*{[^}]*color:\s*color-mix/);
  assert.match(styles, /\.foundation-link\.has-content,[\s\S]*color:\s*var\(--ink\)/);
  assert.match(html, /foundation-link has-content is-selected[^>]*>Classical Mechanics/);
  assert.match(html, /foundation-link is-empty[^>]*>Electromagnetism/);
});

test("renders the learning catalog title uppercase with a divider", async () => {
  const [copy, styles, response] = await Promise.all([
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readAppStyles(),
    render(),
  ]);
  const html = await response.text();
  assert.match(copy, /learningCatalogTitle: "LEARNING CATALOG"/);
  assert.match(copy, /learningCatalogTitle: "ÖĞRENME KATALOĞU"/);
  assert.match(html, /<h2>LEARNING CATALOG<\/h2>/);
  assert.match(styles, /\.learning-catalog > h2\s*{[^}]*border-bottom:\s*1px solid var\(--line\)[^}]*height:\s*var\(--catalog-heading-row-height\)/);
});

test("localizes the complete mathematics foundation catalog from one source", async () => {
  const [foundations, catalog, styles] = await Promise.all([
    readFile(new URL("../app/presentation/constants/mathematicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningCatalog.ts", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.equal((foundations.match(/^\s{2}\w+: "[a-z-]+",$/gm) ?? []).length, MATHEMATICS_LABELS.length);
  assert.match(foundations, /Object\.entries\(MATHEMATICS_FOUNDATION_IDS\)/);
  assert.match(foundations, /UI_COPY\[copyKey/);
  assert.match(catalog, /getMathematicsFoundations\(\)/);
  assert.match(styles, /\.learning-catalog\s*{[^}]*max-height:[^}]*overflow-y:\s*auto/);
  assert.doesNotMatch(`${catalog}\n${foundations}`, /id: "algebra"|label: "Algebra"|label: "Calculus"/);
});

test("adds every linear algebra topic through the shared mathematics catalog", async () => {
  const [foundations, topicIds, copy] = await Promise.all([
    readFile(new URL("../app/presentation/constants/mathematicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/simulationCatalogIds.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
  ]);
  const positions = LINEAR_ALGEBRA_TOPIC_KEYS.map((copyKey) => foundations.indexOf(`SIMULATION_TOPIC_IDS.${copyKey}`));
  positions.forEach((position) => assert.notEqual(position, -1));
  assert.deepEqual(positions, [...positions].sort((left, right) => left - right));
  assert.match(foundations, /foundationId === MATHEMATICS_FOUNDATION_IDS\.linearAlgebra/);
  assert.equal((foundations.match(/SIMULATION_TOPIC_IDS\./g) ?? []).length, LINEAR_ALGEBRA_TOPIC_KEYS.length + 2);
  LINEAR_ALGEBRA_TOPIC_KEYS.forEach((copyKey) => assert.match(topicIds, new RegExp(`^  ${copyKey}:`, "m")));
  LINEAR_ALGEBRA_TOPIC_KEYS.forEach((copyKey) => assert.equal((copy.match(new RegExp(`\\b${copyKey}:`, "g")) ?? []).length, 2));
});

test("localizes the complete physics foundation catalog from one source", async () => {
  const [foundations, catalog, response] = await Promise.all([
    readFile(new URL("../app/presentation/constants/physicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningCatalog.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.equal((foundations.match(/^\s{2}\w+: "[a-z-]+",$/gm) ?? []).length, PHYSICS_LABELS.length);
  assert.match(foundations, /Object\.entries\(PHYSICS_FOUNDATION_IDS\)/);
  assert.match(foundations, /UI_COPY\[copyKey/);
  assert.match(catalog, /getPhysicsFoundations\(\)/);
  assert.match(html, /Classical Mechanics/);
  assert.match(html, /String Theory &amp; Quantum Gravity/);
});

test("localizes the complete chemistry foundation catalog from one source", async () => {
  const [foundations, catalog, copy, response] = await Promise.all([
    readFile(new URL("../app/presentation/constants/chemistryFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningCatalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.equal((foundations.match(/^\s{2}\w+: "[a-z-]+",$/gm) ?? []).length, CHEMISTRY_COPY_KEYS.length);
  CHEMISTRY_COPY_KEYS.forEach((copyKey) => assert.equal((copy.match(new RegExp(`\\b${copyKey}:`, "g")) ?? []).length, 2));
  assert.match(foundations, /Object\.entries\(CHEMISTRY_FOUNDATION_IDS\)/);
  assert.match(catalog, /getChemistryFoundations\(\)/);
  assert.match(html, /General Chemistry/);
  assert.match(html, /Medicinal &amp; Pharmaceutical Chemistry/);
  assert.doesNotMatch(catalog, /label: UI_COPY\.generalChemistry|label: UI_COPY\.physicalChemistry/);
});

test("positions the language selector above Export Frame without moving the export action", async () => {
  const [header, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(header, /header-actions/);
  assert.match(header, /className="language-selector"/);
  assert.match(header, /UI_COPY\.exportAction/);
  assert.match(styles, /\.header-actions\s*{[^}]*position:\s*relative/);
  assert.match(styles, /\.language-selector\s*{[^}]*bottom:\s*calc\(100% \+ 8px\)[^}]*position:\s*absolute[^}]*right:\s*0/);
  assert.doesNotMatch(styles, /\.header-actions\s*{[^}]*flex-direction:\s*column/);
});

test("defaults to EN and keeps both languages on the shared dynamic path", async () => {
  const [header, studio, copy, catalog, parameters, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningCatalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/parameterDefinitions.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(header, />EN<\/button>[\s\S]*>TR<\/button>/);
  assert.match(studio, /useState<UiLanguage>\(UI_LANGUAGES\.english\)/);
  assert.match(studio, /setUiLanguage\(language\)/);
  assert.match(copy, /appTagline: "Etkileşimli mühendislik öğrenme stüdyosu"/);
  assert.match(catalog, /getLearningSubjects/);
  assert.match(parameters, /localizeParameters/);
  assert.match(html, /aria-label="English" aria-pressed="true"[^>]*>EN<\/button>/);
  assert.match(html, /aria-label="Turkish" aria-pressed="false"[^>]*>TR<\/button>/);
  assert.doesNotMatch(catalog, /MATHEMATICS_FOUNDATIONS|PHYSICS_FOUNDATIONS/);
});

test("keeps planned mechanics topics empty and removes the preset control path", async () => {
  const [presets, copy, physicsFoundations, details, styles] = await Promise.all([
    readFile(new URL("../app/presentation/constants/presets.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/physicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/CatalogDetails.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(`${presets}\n${copy}`, /underdamped|near-critical|overdamped/i);
  assert.equal((presets.match(/createPreset\(/g) ?? []).length, 2);
  assert.match(physicsFoundations, /SIMULATION_TOPIC_IDS\.vectorMechanics/);
  assert.match(details, /disabled=\{!simulation\.isAvailable\}/);
  assert.doesNotMatch(details, /defaultPreset|findDefaultPreset|presets/);
  assert.doesNotMatch(details, /preset-list|preset-link|renderPreset/);
  assert.doesNotMatch(styles, /\.preset-list|\.preset-link/);
});

test("orders mechanics topics from foundational physics to vibration", async () => {
  const foundations = await readFile(new URL("../app/presentation/constants/physicsFoundations.ts", import.meta.url), "utf8");
  const labels = [
    "vectorMechanics", "projectileMotion", "forceEquilibrium", "inclinedPlaneFriction", "workEnergy",
    "impulseMomentum", "centerOfMass", "rigidBodyRotation", "linearVibration",
  ];
  const positions = labels.map((label) => foundations.indexOf(`UI_COPY.${label}`));
  positions.forEach((position) => assert.notEqual(position, -1));
  assert.deepEqual(positions, [...positions].sort((left, right) => left - right));
});

test("opens active vector mechanics with a vector graph and synchronized definitions", async () => {
  const [physics, tree, ids, codes, copy, studio, lab, service, controls, componentEditor, unitInput, selector, canvas, composition, parser, styles, response] = await Promise.all([
    readFile(new URL("../app/presentation/constants/physicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/learningTree.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/simulationCatalogIds.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/simulationPageCodes.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/components/VectorMechanicsLab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/VectorMechanicsService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorMechanicsControls.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ForceComponentEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/UnitVectorForceInput.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorMechanicsDefinitionSelector.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorMechanicsCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/vectorMechanicsComposition.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/UnitVectorExpressionParser.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    render("/?learningNode=vector-mechanics"),
  ]);
  const html = await response.text();
  const sources = `${physics}\n${tree}\n${ids}\n${codes}\n${copy}`;
  assert.match(physics, /vectorMechanics, label: UI_COPY\.vectorMechanics, isAvailable: true/);
  assert.match(tree, /NODE_MATHEMATICAL_FOUNDATIONS[\s\S]*SIMULATION_TOPIC_IDS\.vectorMechanics\]: \[SIMULATION_TOPIC_IDS\.vectorsVectorSpaces\]/);
  assert.match(tree, /vectorsVectorSpaces\]: \[SIMULATION_TOPIC_IDS\.vectorMechanics/);
  assert.match(studio, /vectorMechanics\) return <VectorMechanicsLab/);
  assert.match(lab, /VectorMechanicsControls[\s\S]*VectorMechanicsCanvas[\s\S]*VectorMechanicsSummary/);
  assert.doesNotMatch(lab, /VectorMechanicsGraph|StandardGraphPanel/);
  assert.match(service, /forces\.reduce\(addVectors[\s\S]*Math\.hypot[\s\S]*Math\.atan2/);
  assert.match(controls, /ForceComponentEditor[\s\S]*UnitVectorForceInput[\s\S]*MagnitudeDirectionEditor/);
  assert.match(controls, /VectorCountStepper[\s\S]*onVectorCountChange/);
  assert.doesNotMatch(controls, /index === 0 \? UI_COPY\.forceA : UI_COPY\.forceB/);
  assert.match(componentEditor, /NumericRangeInput[\s\S]*BoundedNumberEditor/);
  assert.match(unitInput, /unitVectorExpressionParser\.parse[\s\S]*aria-invalid/);
  assert.match(selector, /cartesianComponents[\s\S]*unitVectorNotation[\s\S]*magnitudeDirection[\s\S]*>3D</);
  assert.match(parser, /2i \+ 3j[\s\S]*matchAll[\s\S]*dimension === 2/);
  assert.match(canvas, /forceVectorGraph[\s\S]*VectorMechanicsCoordinateGrid[\s\S]*ForceArrow[\s\S]*ResultantArrow/);
  assert.match(canvas, /props\.dimension === 3/);
  assert.doesNotMatch(composition, /ForceSeries|GraphPathService/);
  assert.match(styles, /\.vector-mechanics-grid\s*{[^}]*grid-template-columns:/);
  assert.doesNotMatch(`${canvas}\n${styles}`, /MotionPreview|force-motion-preview|force-preview-body|vector-mechanics-preview|--preview-[xy]/);
  assert.match(html, /aria-pressed="true"[^>]*><strong>Vector Mechanics/);
  assert.match(html, /<h3>Mathematical foundations<\/h3>[\s\S]*>Vectors and Vector Spaces<\/button>/);
  assert.match(html, /<main class="app-shell">[\s\S]*CLASSICAL MECHANICS LABORATORY/);
  assert.match(html, /Force vector graph/);
  assert.doesNotMatch(html, /Resultant-force response/);
  assert.match(html, /60i \+ 20j \+ 25k/);
  assert.doesNotMatch(html, /<section class="equation-region">/);
  assert.doesNotMatch(sources, /vectorComponents|vector-components|Vector Addition and Components/);
});

test("uses one external-window source and close control for every application window", async () => {
  const [equationBrowser, equationSymbols, closeButton, externalWindow, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/EquationBrowser.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/EquationSymbolsWindow.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/WindowCloseButton.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useExternalWindow.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(equationBrowser, /<WindowCloseButton/);
  assert.match(equationSymbols, /<WindowCloseButton/);
  assert.match(equationBrowser, /createPortal\(content, props\.container\)/);
  assert.match(equationSymbols, /createPortal\(content, props\.container\)/);
  assert.match(externalWindow, /window\.open\(/);
  assert.match(externalWindow, /EXTERNAL_WINDOW_CLOSE_KEY/);
  await assert.rejects(readFile(new URL("../app/presentation/components/WindowLayer.tsx", import.meta.url), "utf8"));
  assert.match(closeButton, /className="window-close-button"/);
  assert.match(styles, /\.window-close-button:hover\s*{[^}]*background:\s*#c42b1c/);
  assert.doesNotMatch(`${equationBrowser}\n${equationSymbols}`, />×</);
});

test("moves simulation options below the foundation catalog", async () => {
  const [rail, catalog, details] = await Promise.all([
    readFile(new URL("../app/presentation/components/CatalogRail.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/LearningCatalog.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/CatalogDetails.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(rail, /<LearningCatalog[\s\S]*<CatalogDetails/);
  assert.doesNotMatch(catalog, /simulation-link|preset-link|SIMULATION_PRESETS/);
  assert.match(details, /simulation-link/);
  assert.doesNotMatch(details, /preset-link/);
  assert.match(catalog, /onFoundationSelect/);
});

test("keeps the catalog in the outer left rail", async () => {
  const [studio, styles] = await Promise.all([
    readStudioSources(),
    readAppStyles(),
  ]);
  assert.doesNotMatch(studio, /className="left-frame"/);
  assert.match(studio, /<AppHeader/);
  assert.match(studio, /<CatalogRail/);
  assert.match(studio, /<EquationPanel[\s\S]*<SimulationWorkspace/);
  assert.match(styles, /grid-template-columns:\s*220px minmax\(0, 1fr\)/);
  assert.match(styles, /grid-row:\s*2 \/ span 2/);
  assert.match(styles, /grid-template-columns:\s*330px minmax\(0, 1fr\)/);
});

test("does not restore the centered shell gap on the left", async () => {
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const appShell = styles.match(/\.app-shell\s*\{[^}]*\}/)?.[0] ?? "";
  assert.doesNotMatch(appShell, /width:\s*min\(1440px, 100%\)/);
  assert.doesNotMatch(appShell, /margin:\s*0 auto/);
  assert.match(styles, /--edge-gutter:\s*32px/);
  assert.match(styles, /padding:\s*22px var\(--edge-gutter\)/);
});

test("uses browser-native external resizing without restoring the old floating settings path", async () => {
  const [header, panel, hook, sizeStorage, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/DetachablePanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useExternalWindow.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/ExternalWindowSizeStorage.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/externalWindowConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(panel, /panel\.container/);
  assert.match(hook, /EXTERNAL_WINDOW_CONFIGS/);
  assert.match(hook, /resizable=yes/);
  assert.match(hook, /sizes\.load\(windowName\)/);
  assert.match(hook, /config\.initialWidth[\s\S]*config\.initialHeight/);
  assert.match(hook, /latestSize = readWindowSize\(popup\)/);
  assert.match(hook, /readWindowSize\(popup, latestSize\)/);
  assert.match(hook, /addEventListener\("resize", schedule\)/);
  assert.match(sizeStorage, /storage\.getItem[\s\S]*storage\.setItem/);
  assert.match(sizeStorage, /EXTERNAL_WINDOW_SIZE_STORAGE_PREFIX/);
  assert.match(constants, /EXTERNAL_WINDOW_SIZE_STORAGE_PREFIX = "enderun:external-window-size:v2:"/);
  assert.match(constants, /graph:[^\n]*initialWidth: 720[^\n]*initialHeight: 480/);
  assert.match(constants, /"vector-input":[^\n]*initialWidth: 560[^\n]*initialHeight: 620/);
  assert.doesNotMatch(hook, /width:\s*window\.screen\.availWidth/);
  assert.match(hook, /addEventListener\("pagehide", save\)/);
  assert.match(styles, /\.external-window-root > \.motion-panel,[\s\S]*height:\s*100%/);
  assert.match(styles, /\.vector-detached-editor\s*{[^}]*width:\s*100%/);
  assert.doesNotMatch(styles, /\.vector-detached-editor\s*{[^}]*max-width:/);
  assert.doesNotMatch([panel, hook, constants, styles].join("\n"), /detached-panel-resize-handle|PANEL_INTERACTION_MODES|constrainResize/);
  assert.doesNotMatch(styles, /resize:\s*(both|horizontal|vertical)/);
  assert.doesNotMatch(header, /SettingsMenu|settings-trigger/);
});

test("drives mass release and graph data from the same physical state", async () => {
  const [studio, metrics, viewport, dragService] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/domain/services/SimulationMetricService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MassDragService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /onPointerDown/);
  assert.match(viewport, /onPointerMove/);
  assert.match(viewport, /onPointerUp/);
  assert.match(studio, /applyRelease\(props\.spring\.parameters, positionM, velocityMPerS\)/);
  assert.match(studio, /dependencies\.metricCalculator\.createSeries\(simulation\.samples, simulation\.state, simulation\.mechanics, metric\.id\)/);
  assert.match(studio, /series\.map\(\(point\) => \(\{ x: point\.timeSeconds, y: point\.value \}\)\)/);
  assert.match(studio, /dependencies\.graphModelFactory\.createModel\(\{ points, currentIndex: frameIndex/);
  assert.match(metrics, /forceService\.calculate\(state, mechanics, sample\.positionM, sample\.velocityMPerS\)/);
  assert.match(metrics, /net\(sample\) - spring\(sample\) - damping\(sample\)/);
  assert.match(metrics, /kinetic\(sample\) \+ potential\(sample\)/);
  assert.match(dragService, /getPositionM/);
  assert.match(dragService, /getVelocityMPerS/);
});

test("allows unconstrained mass dragging beyond the motion panel", async () => {
  const [geometry, dragService, layoutService, constants, viewport, styles] = await Promise.all([
    readFile(new URL("../app/presentation/services/MassAxisGeometryService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MassDragService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/SpringLayoutService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/simulationConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(geometry, /minimum:\s*MASS_AXIS_MINIMUM_PX/);
  assert.match(geometry, /maximum = sceneSize - MASS_BLOCK_WIDTH_PX/);
  assert.match(geometry, /equilibrium = \(MASS_AXIS_MINIMUM_PX \+ maximum\) \/ MASS_AXIS_CENTER_DIVISOR/);
  assert.match(dragService, /return \(clientCoordinate - sceneStart\) \/ sceneScale - pointerOffset/);
  assert.doesNotMatch(dragService, /getBounds\(orientation\)/);
  assert.doesNotMatch(geometry, /this\.clamp/);
  assert.match(layoutService, /geometryService\.getAxisPosition/);
  assert.doesNotMatch(viewport, /is-mass-dragging/);
  assert.match(styles, /\.motion-panel \.motion-canvas\s*{[^}]*overflow:\s*visible/);
  assert.doesNotMatch(styles, /\.detached-panel-window\.motion/);
  assert.match(constants, /INITIAL_VELOCITY_MAX_M_PER_S = 4/);
  assert.doesNotMatch([geometry, dragService, layoutService, constants].join("\n"), /MASS_BLOCK_(BASE_LEFT|TRAVEL)_PX|VERTICAL_MASS_(BASE_TOP|TRAVEL)_PX/);
});

test("renders one selected metric through the central graph system", async () => {
  const [graph, panel, adapter, selector, catalog, service, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/graphs/StandardGraphPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ResponseGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/GraphMetricSelector.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/graphMetrics.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(graph, /renderVerticalGrid/);
  assert.match(graph, /renderHorizontalGrid/);
  assert.match(graph, /renderAxes/);
  assert.match(graph, /renderAxisTitles\(props\.xAxisLabel, props\.yAxisLabel\)/);
  assert.match(panel, /<CartesianLineGraph/);
  assert.match(adapter, /xAxisLabel=\{UI_COPY\.graphXAxis\}/);
  assert.match(selector, /<select[^>]*value=\{props\.value\}[^>]*onChange=\{change\}/);
  assert.match(catalog, /graphMetricDisplacement[\s\S]*graphMetricMechanicalEnergy/);
  assert.match(catalog, /getEquationModel\(equationId, orientation\)/);
  assert.match(catalog, /id === IDS\.frictionForce[\s\S]*model\.isFrictionIncluded/);
  assert.doesNotMatch(service, /positionM|maxPositionM/);
  assert.match(styles, /--graph-heading-font-size:\s*10pt/);
  assert.match(styles, /--graph-tick-font-size:\s*8pt/);
  assert.match(styles, /\.response-chart\s*{[^}]*flex:\s*1[^}]*height:\s*auto[^}]*min-height:\s*0/);
  assert.doesNotMatch(styles, /@container \(max-width:\s*520px\)[\s\S]*\.graph-grid text/);
});

test("prevents page-local graph rendering from returning", async () => {
  const [adapter, graph, panel, service] = await Promise.all([
    readFile(new URL("../app/presentation/components/ResponseGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/graphs/StandardGraphPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(adapter, /<StandardGraphPanel/);
  assert.doesNotMatch(adapter, /<svg|renderVerticalGrid|renderAxes/);
  assert.match(panel, /<CartesianLineGraph/);
  assert.match(graph, /useId\(\)/);
  assert.doesNotMatch(service, /SimulationMetricPoint|DURATION_SECONDS|timeSeconds/);
});

test("pans every central graph with pointer capture and synchronized axes", async () => {
  const [graph, hook, viewport, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/visualization/hooks/useVisualizationPan.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/visualization/services/VisualizationViewportService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(graph, /className="graph-pan-surface"[\s\S]*onPointerDown[\s\S]*onPointerMove[\s\S]*onPointerUp[\s\S]*onPointerCancel/);
  assert.match(graph, /translateGraph[\s\S]*renderGrid\(model\)[\s\S]*translate\(\$\{offset\.x\} \$\{offset\.y\}\)/);
  assert.match(hook, /setPointerCapture[\s\S]*getBoundingClientRect[\s\S]*dimensions\.width/);
  assert.match(viewport, /minimumX: model\.minimumX \+ xShift[\s\S]*maximumY: model\.maximumY \+ yShift/);
  assert.match(styles, /\.response-chart\.is-panning\s*{[^}]*cursor:\s*grabbing/);
  assert.match(styles, /\.graph-pan-surface\s*{[^}]*touch-action:\s*none/);
});

test("adds headroom and advances the Y axis to a readable scale limit", async () => {
  const [service, constants, metricConstants, catalog] = await Promise.all([
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/graphConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/graphMetricConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/graphMetrics.ts", import.meta.url), "utf8"),
  ]);
  assert.match(service, /dataMaximum \* GRAPH_VALUE_HEADROOM_RATIO/);
  assert.match(service, /GRAPH_VALUE_SCALE_STOPS\.find/);
  assert.match(service, /getReadableAxisLimit\(requiredLimit\)/);
  assert.match(constants, /GRAPH_VALUE_HEADROOM_RATIO = 1\.1/);
  assert.match(constants, /GRAPH_VALUE_SCALE_STOPS = \[1, 1\.25, 1\.5, 2, 2\.5, 3, 4, 5, 7\.5, 10\]/);
  assert.match(metricConstants, /nonnegative: "nonnegative"/);
  assert.match(catalog, /kineticEnergy[\s\S]*MODES\.nonnegative/);
  assert.match(service, /rangeMode === GRAPH_RANGE_MODES\.nonnegative/);
  assert.doesNotMatch(service, /positionM/);
});

test("keeps vertical graph typography compact in both main and external windows", async () => {
  const [graph, panel, workspace, detachablePanel, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ResponseGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/graphs/StandardGraphPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/DetachablePanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(graph, /className = `\$\{props\.orientation\}/);
  assert.match(panel, /`graph-panel\$\{props\.className/);
  assert.match(workspace, /orientation=\{props\.state\.orientation\}/);
  assert.match(styles, /--vertical-graph-heading-font-size:\s*10pt/);
  assert.match(styles, /--vertical-graph-tick-font-size:\s*8pt/);
  assert.match(styles, /\.graph-panel h2\s*{[^}]*font-weight:\s*var\(--graph-text-font-weight\)/);
  assert.match(workspace, /variant="graph"/);
  assert.match(detachablePanel, /createPortal\(props\.children, panel\.container\)/);
  assert.match(styles, /\.external-window-root > \.motion-panel,[\s\S]*\.external-window-root > \.graph-panel/);
  assert.doesNotMatch(styles, /\.axis-titles text\s*{[^}]*font-weight:\s*(?:[6-9]\d\d|bold)/);
});

test("keeps every chart label on the shared normal font weight", async () => {
  const styles = await readAppStyles();
  assert.match(styles, /--graph-text-font-weight:\s*400/);
  assert.match(styles, /\.graph-panel \.panel-title-row span\s*{[^}]*font-weight:\s*var\(--graph-text-font-weight\)/);
  assert.match(styles, /\.graph-metric-selector select\s*{[^}]*font-weight:\s*var\(--graph-text-font-weight\)/);
  assert.match(styles, /\.vector-axis-label\s*{[^}]*font-weight:\s*var\(--graph-text-font-weight\)/);
  assert.match(styles, /\.vector-scaled-arrow text\s*{[^}]*font:\s*var\(--graph-text-font-weight\)/);
  assert.match(styles, /\.vector-arrow text\s*{[^}]*font-weight:\s*var\(--graph-text-font-weight\)/);
  assert.doesNotMatch(styles, /\.(?:graph-grid|axis-titles|vector-axis-label|vector-scaled-arrow|vector-arrow)[^{]*\{[^}]*font-weight:\s*(?:[6-9]\d\d|bold)/);
});

test("keeps interface fonts at eleven points except the explicit graph labels", async () => {
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /--minimum-font-size:\s*11pt/);
  assert.doesNotMatch(styles, /font-size:\s*(?:0\.[0-8]\d*rem|(?:[1-9]|1[0-4])px)/);
  assert.match(styles, /small\s*{\s*font-size:\s*var\(--minimum-font-size\)/);
});

test("preserves motion size and physical travel when orientation changes", async () => {
  const [viewport, scaleHook, geometry, styles, copy] = await Promise.all([
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useMotionSceneScale.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MassAxisGeometryService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /useMotionSceneScale\(canvasRef\)/);
  assert.doesNotMatch(scaleHook, /SystemOrientation|VERTICAL_MOTION_SCENE_FIT_WIDTH/);
  assert.match(geometry, /\(positionM \+ equilibriumOffsetM\) \/ INITIAL_POSITION_MAX_M/);
  assert.match(styles, /\.simulation-layout\.horizontal,\s*\.simulation-layout\.vertical\s*{\s*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.doesNotMatch(styles, /vertical-simulation-panel-height/);
  assert.match(copy, /viewportTitle:\s*"Motion Viewport"/);
});

test("keeps live and static graph metric selections independent", async () => {
  const [studio, workspace, staticGraph, service] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/StaticResponseGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(studio, /graphMetricId, setGraphMetricId/);
  assert.match(studio, /staticGraphMetricId, setStaticGraphMetricId/);
  assert.match(studio, /onGraphMetricChange: props\.spring\.setGraphMetricId/);
  assert.match(studio, /onStaticGraphMetricChange: props\.spring\.setStaticGraphMetricId/);
  assert.match(workspace, /renderGraphWindow\(props(?:\.graphModel)?\)/);
  assert.match(workspace, /<ResponseGraph model=\{props\.graphModel\} metric=\{props\.graphMetric\}/);
  assert.match(staticGraph, /metric=\{props\.metric\}[\s\S]*onMetricChange=\{props\.onMetricChange\}/);
  assert.match(service, /points\.slice\(0, currentIndex \+ 1\)/);
});

test("keeps Motion Viewport and the live graph full-width", async () => {
  const [panel, workspace, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/DetachablePanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(panel, /detachable-panel-shell \$\{props\.variant\}/);
  assert.match(workspace, /renderMotionWindow\(props\)}\{renderGraphWindow\(props\)}/);
  assert.match(styles, /\.detachable-panel-shell\.motion\s*{[^}]*height:\s*var\(--motion-panel-height\)/);
  assert.match(styles, /\.detachable-panel-shell\.graph\s*{[^}]*height:\s*var\(--graph-panel-height\)/);
});

test("places orientation options beside the Parameters heading and removes the old viewport path", async () => {
  const [parameters, viewport, workspace, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(parameters, /parameter-title-row"><h2>\{UI_COPY\.parametersTitle\}<\/h2><SystemOrientationControl/);
  assert.match(workspace, /<ParameterPanel[\s\S]*onOrientationChange=\{props\.onOrientationChange\}/);
  assert.doesNotMatch(viewport, /SystemOrientationControl|onOrientationChange/);
  assert.doesNotMatch(styles, /\.motion-title-row/);
  assert.match(styles, /\.parameter-title-row \.orientation-control button\s*{[^}]*font-size:\s*var\(--section-heading-font-size\)/);
});

test("aligns vertical equilibrium to the mass center and raises the vertical system", async () => {
  const [studio, viewport, layout, geometry, constants, styles] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/SpringLayoutService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MassAxisGeometryService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/motionSceneConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /--equilibrium-position/);
  assert.match(viewport, /equilibriumPosition \+ MASS_BLOCK_WIDTH_PX \/ MASS_AXIS_CENTER_DIVISOR/);
  assert.match(studio, /getMassPosition\(simulation\.samples, frameIndex, orientation, extension\)/);
  assert.match(studio, /getEquilibriumPosition\(orientation, extension\)/);
  assert.match(layout, /SYSTEM_ORIENTATIONS\.vertical \? staticExtensionM : 0/);
  assert.match(geometry, /positionM \+ equilibriumOffsetM/);
  assert.match(geometry, /INITIAL_POSITION_MAX_M - equilibriumOffsetM/);
  assert.match(viewport, /VERTICAL_SCENE_TRANSLATE_PERCENT/);
  assert.match(constants, /VERTICAL_SCENE_TRANSLATE_PERCENT = -53/);
  assert.match(styles, /\.equilibrium-marker\s*{[^}]*top:\s*var\(--equilibrium-position\)/);
  assert.doesNotMatch(styles, /\.equilibrium-marker\s*{[^}]*top:\s*209px/);
});

test("renders the static response graph at the bottom without the old roadmap", async () => {
  const [workspace, staticGraph, graph, service] = await Promise.all([
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/StaticResponseGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(workspace, /<\/div><StaticResponseGraph model=\{props\.staticGraphModel\}/);
  assert.doesNotMatch(workspace, /RoadmapPanel/);
  assert.match(staticGraph, /isStatic/);
  assert.match(graph, /model\.fullPath/);
  assert.match(service, /fullPath = points\.map/);
});

test("keeps both response graphs taller and framed without clipped labels", async () => {
  const [graph, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/graphConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(graph, /className="response-chart-frame"[\s\S]*className=\{className\}/);
  assert.match(graph, /GRAPH_VIEW_HEIGHT - GRAPH_AXIS_TITLE_INSET/);
  assert.match(constants, /GRAPH_MARGIN_BOTTOM = 58/);
  assert.match(styles, /--graph-panel-height:\s*400px/);
  assert.match(styles, /--static-graph-panel-height:\s*380px/);
  assert.match(styles, /\.response-chart-frame\s*{[^}]*border:[^}]*overflow:\s*hidden[^}]*padding:\s*8px/);
  assert.doesNotMatch(graph, /GRAPH_VIEW_HEIGHT - 3|translate\(12 /);
});

test("uniformly scales panel contents while preserving interaction coordinates", async () => {
  const [viewport, scaleHook, resizeObserver, dragService] = await Promise.all([
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useMotionSceneScale.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/ElementResizeObserver.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/MassDragService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(viewport, /motion-scene/);
  assert.match(viewport, /scale\(\$\{scale\}\)/);
  assert.match(scaleHook, /observeElementResize/);
  assert.match(scaleHook, /getStableResizeScale/);
  assert.match(resizeObserver, /getStableResizeScale/);
  assert.match(resizeObserver, /requestAnimationFrame/);
  assert.match(scaleHook, /Math\.min\(horizontalScale, verticalScale\)/);
  assert.match(dragService, /\/ sceneScale - pointerOffset/);
});

test("keeps the complete studio layout fitted to narrow browser windows", async () => {
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /--layout-gap:\s*14px/);
  assert.match(styles, /html\s*{\s*font-size:\s*16px/);
  assert.match(styles, /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.doesNotMatch(styles, /\.app-shell\s*\{[^}]*display:\s*block/);
  assert.doesNotMatch(styles, /\.workspace-grid\s*\{[^}]*grid-template-columns:\s*1fr/);
  assert.doesNotMatch(styles, /\.motion-monitor-grid\s*\{[^}]*grid-template-columns:\s*1fr/);
  assert.doesNotMatch(styles, /minmax\((?:320|360|380)px,/);
});

test("keeps natural desktop typography until viewport fitting is required", async () => {
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /h1\s*{[^}]*font-size:\s*4rem/);
  assert.match(styles, /--motion-panel-height:\s*400px/);
  assert.match(styles, /--graph-panel-height:\s*400px/);
  assert.match(styles, /--static-graph-panel-height:\s*380px/);
  assert.doesNotMatch(styles, /font-size:\s*clamp\([^)]*(?:vw|vh)/);
  assert.doesNotMatch(styles, /--(?:edge-gutter|layout-gap|panel-padding):\s*clamp/);
});

test("aligns the Enderun title with the Learning Catalog left edge", async () => {
  const styles = await readAppStyles();
  assert.match(styles, /\.app-header\s*{[^}]*grid-column:\s*1 \/ -1/);
  assert.match(styles, /\.catalog-rail\s*{[^}]*grid-column:\s*1/);
});

test("places the Interactive tagline below the Enderun title", async () => {
  const brand = await readFile(new URL("../app/presentation/components/BrandLockup.tsx", import.meta.url), "utf8");
  assert.match(brand, /<h1>\{title\}<\/h1><p className="eyebrow">\{UI_COPY\.appTagline\}<\/p>/);
  assert.doesNotMatch(brand, /UI_COPY\.appTagline[\s\S]*<h1>/);
});

test("uses the Enderun brand as the only Home action and removes the old Home fallback", async () => {
  const [header, brand, context, styles, copy, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/AppHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/BrandLockup.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/HeaderContext.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(header, /BrandLockup onHome=\{props\.onHome\}/);
  assert.match(brand, /brand-home-action[\s\S]*onClick=\{props\.onHome\}[\s\S]*UI_COPY\.appName/);
  assert.match(context, /header-context-path/);
  assert.match(styles, /\.header-primary\s*{[^}]*display:\s*flex/);
  assert.doesNotMatch(copy, /homeAction/);
  assert.doesNotMatch(html, />Home<|>Ana Sayfa</);
});

test("keeps centrally sourced headings capitalized", async () => {
  const copy = await readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8");
  const titles = [...copy.matchAll(/\w+Title:\s*"([^"]+)"/g)].map((match) => match[1]);
  assert.ok(titles.length > 0);
  titles.forEach((title) => assert.equal(title[0], title[0].toUpperCase()));
});

test("fits only to viewport width and keeps vertical scrolling", async () => {
  const [studio, fitHook, resizeObserver, styles] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/presentation/hooks/useViewportFitScale.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/ElementResizeObserver.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(studio, /<ViewportFit>/);
  assert.match(fitHook, /Math\.min\(widthScale, VIEWPORT_FIT_MAX_SCALE\)/);
  assert.doesNotMatch(fitHook, /heightScale|scrollHeight/);
  assert.match(fitHook, /observeElementResize/);
  assert.match(resizeObserver, /view\.addEventListener\("resize", schedule\)/);
  assert.match(styles, /body\s*{[\s\S]*overflow-x:\s*hidden;[\s\S]*overflow-y:\s*auto/);
  assert.match(styles, /\.viewport-fit\s*\{[\s\S]*min-height:\s*100vh;[\s\S]*overflow-y:\s*visible/);
});

test("shows editable parameter boundaries and updates them through one validated path", async () => {
  const [control, editor, inlineEditor, workspace, useCase, response] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ParameterBoundaryEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/InlineNumberEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SimulationWorkspace.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/application/UpdateParameterBoundaryUseCase.ts", import.meta.url), "utf8"),
    render(),
  ]);
  const html = await response.text();
  assert.match(control, /ParameterBoundaryEditor/);
  assert.match(editor, /InlineNumberEditor/);
  assert.match(inlineEditor, /onClick=\{startEditing\}/);
  assert.doesNotMatch(inlineEditor, /onDoubleClick/);
  assert.match(workspace, /onParameterBoundaryChange/);
  assert.match(useCase, /minimum >= maximum/);
  assert.match(useCase, /Math\.min\(Math\.max\(parameter\.value, min\), max\)/);
  assert.match(html, /Minimum: 0\.2/);
  assert.match(html, /Maximum: 6/);
});

test("edits selected parameter values through the shared single-click editor", async () => {
  const [control, valueEditor, boundedEditor, validator, inlineEditor, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ParameterValueEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/BoundedNumberEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/BoundedNumberValidator.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/InlineNumberEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(control, /<ParameterValueEditor parameter=\{parameter\}/);
  assert.match(valueEditor, /<BoundedNumberEditor/);
  assert.match(boundedEditor, /validateBoundedNumber/);
  assert.match(validator, /value < min \|\| value > max/);
  assert.match(inlineEditor, /INLINE_NUMBER_EDITOR_KEYS\.confirm/);
  assert.match(inlineEditor, /INLINE_NUMBER_EDITOR_KEYS\.cancel/);
  assert.match(inlineEditor, /onClick=\{startEditing\}/);
  assert.doesNotMatch(inlineEditor, /onDoubleClick/);
  assert.match(styles, /\.inline-number-editor :is\(\.inline-number-value, input\)\s*{[^}]*background:\s*transparent[^}]*border:\s*0[^}]*outline:\s*0/);
  assert.match(styles, /\.parameter-current-value :is\(\.inline-number-value, input\)\s*{[^}]*color:\s*var\(--muted\)/);
  assert.match(styles, /\.parameter-current-value input\s*{[^}]*text-align:\s*right/);
  assert.doesNotMatch(styles, /\.parameter-current-value input\s*{[^}]*(?:border|background):/);
  assert.doesNotMatch(control, /<b>\{parameter\.value\.toFixed/);
});

test("routes every animated numeric range through the central interaction standard", async () => {
  const [parameter, vector, range, vectorEditor, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/ParameterControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorCoordinateControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/NumericRangeInput.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorCoordinateValueEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(parameter, /<NumericRangeInput/);
  assert.match(vector, /<NumericRangeInput/);
  assert.match(vector, /<VectorCoordinateValueEditor/);
  assert.match(vectorEditor, /<BoundedNumberEditor/);
  assert.match(range, /type="range"/);
  assert.doesNotMatch(`${parameter}${vector}`, /type="range"|<output/);
  const componentDirectory = new URL("../app/presentation/components/", import.meta.url);
  const componentNames = (await readdir(componentDirectory)).filter((name) => name.endsWith(".tsx"));
  const componentSources = await Promise.all(componentNames.map(async (name) => [name, await readFile(new URL(name, componentDirectory), "utf8")]));
  const rawRangeOwners = componentSources.filter(([, source]) => /type="range"/.test(source)).map(([name]) => name);
  assert.deepEqual(rawRangeOwners, ["NumericRangeInput.tsx"]);
  componentSources.filter(([, source]) => /<NumericRangeInput/.test(source)).forEach(([, source]) => assert.match(source, /ValueEditor|BoundedNumberEditor/));
  assert.match(styles, /\.inline-number-editor input\[type="number"\]\s*{[^}]*appearance:\s*textfield/);
  assert.match(styles, /::-webkit-inner-spin-button,[\s\S]*::-webkit-outer-spin-button\s*{[^}]*appearance:\s*none/);
});

test("switches orientation directly beside Parameters", async () => {
  const [studio, parameters, control, styles] = await Promise.all([
    readStudioSources(),
    readFile(new URL("../app/presentation/components/ParameterPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/SystemOrientationControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(parameters, /<SystemOrientationControl/);
  assert.match(control, /SYSTEM_ORIENTATIONS\.horizontal/);
  assert.match(control, /SYSTEM_ORIENTATIONS\.vertical/);
  assert.match(studio, /setOrientation/);
  assert.match(styles, /\.simulation-layout\.horizontal,\s*\.simulation-layout\.vertical\s*{\s*grid-template-columns:\s*minmax\(0, 1fr\)/);
});

test("keeps gravity in the physics model without restoring its viewport label", async () => {
  const [force, mechanics, parameters, viewport, styles] = await Promise.all([
    readFile(new URL("../app/domain/services/SpringForceService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/HelicalSpringMechanicsService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/parameterDefinitions.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/MotionViewport.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(force, /state\.orientation === SYSTEM_ORIENTATIONS\.vertical/);
  assert.match(force, /frictionCoefficient \* state\.massKg \* GRAVITY_M_PER_S2/);
  assert.match(mechanics, /state\.massKg \* GRAVITY_M_PER_S2 \/ stiffnessNPerM/);
  assert.match(parameters, /id: IDS\.friction[\s\S]*orientations: \[SYSTEM_ORIENTATIONS\.horizontal\]/);
  assert.match(viewport, /staticExtensionM/);
  assert.match(viewport, /surface-track/);
  assert.doesNotMatch(viewport, /mg downward|gravity-label/i);
  assert.doesNotMatch(styles, /\.gravity-label/);
});

test("renders past and future response in different colors around one live point", async () => {
  const [graph, service, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/graphs/CartesianLineGraph.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/GraphPathService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(graph, /response-future/);
  assert.match(graph, /response-past/);
  assert.match(graph, /response-current-point/);
  assert.match(service, /points\.slice\(0, currentIndex \+ 1\)/);
  assert.match(service, /points\.slice\(currentIndex\)/);
  assert.match(styles, /\.response-past[\s\S]*\.response-future/);
});

test("opens an interactive vectors and vector spaces workspace through the general catalog path", async () => {
  const [mathematics, details, rail, studio, explorer, service, matrices, styles] = await Promise.all([
    readFile(new URL("../app/presentation/constants/mathematicsFoundations.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/CatalogDetails.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/CatalogRail.tsx", import.meta.url), "utf8"),
    readStudioSources(),
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/VectorSpaceAnalysisService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/MatrixAnalysisService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(mathematics, /SIMULATION_TOPIC_IDS\.vectorsVectorSpaces[\s\S]*isAvailable: true/);
  assert.match(details, /props\.onSimulationSelect\(simulation\)/);
  assert.match(rail, /onSimulationSelect=\{props\.onSimulationSelect\}/);
  assert.match(studio, /simulationId === SIMULATION_TOPIC_IDS\.vectorsVectorSpaces\) return <VectorSpaceExplorer/);
  assert.match(explorer, /VectorExplorerParameters[\s\S]*VectorSpaceCanvas3D[\s\S]*VectorSpaceSummary/);
  assert.match(service, /createColumnMatrix\(vectors, dimension\)/);
  assert.match(service, /rank === augmentedRank/);
  assert.match(matrices, /reduceToEchelon[\s\S]*reduceToReducedEchelon/);
  assert.match(styles, /\.vector-explorer-grid\s*{[^}]*grid-template-columns:/);
});

test("visualizes basis span and provides exact zero targets for every vector coordinate", async () => {
  const [canvas, control, constants, summary] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorCoordinateControl.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/vectorExplorerConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceSummary.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(canvas, /vector-span-plane/);
  assert.match(canvas, /vector-span-line/);
  assert.match(canvas, /vector-decomposition/);
  assert.match(canvas, /props\.vectors\.map[\s\S]*DraggableVectorArrow[\s\S]*value=\{props\.target\}/);
  assert.match(control, /className="vector-zero-target"/);
  assert.match(control, /props\.onChange\(0\)/);
  assert.match(constants, /minimum: -4, maximum: 4, step: 0\.1/);
  assert.match(summary, /det\(B\)/);
  assert.match(summary, /rank\(B\)/);
});

test("keeps determinant and rank methods available in an expandable live calculation panel", async () => {
  const [summary, details, analysis] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorSpaceSummary.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCalculationDetails.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/VectorSpaceAnalysisService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(summary, /VectorSpaceCalculationDetails analysis=\{analysis\}/);
  assert.match(details, /<details className="vector-calculation-details">/);
  assert.match(details, /basisMatrix/);
  assert.match(details, /det\(B\)/);
  assert.match(details, /rank\(B\)/);
  assert.match(details, /determinantPurpose/);
  assert.match(details, /rankPurpose/);
  assert.match(analysis, /basisMatrix: matrix/);
});

test("derives the target as a linear combination and drags all valid vector arrows", async () => {
  const [explorer, canvas, drag, sync, combination, constants] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useVectorDrag.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/VectorRepresentationSyncService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/VectorLinearCombinationService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/vectorExplorerConstants.ts", import.meta.url), "utf8"),
  ]);
  assert.match(combination, /vectors\.reduce[\s\S]*getCoefficient\(coefficients, index, areCoefficientsEnabled\)/);
  assert.match(explorer, /calculateTarget\(state\.vectors, state\.coefficients, areCoefficientsActive\)/);
  assert.match(explorer, /analysis\.coordinates[\s\S]*actions\.updateCoefficients/);
  assert.match(canvas, /props\.vectors\.map[\s\S]*onVectorChange\(index, value\)/);
  assert.match(drag, /setPointerCapture[\s\S]*getBoundingClientRect[\s\S]*VECTOR_EXPLORER_RANGE/);
  assert.match(sync, /updateVector[\s\S]*vectors:\s*replace[\s\S]*equations[\s\S]*parametricEquations/);
  assert.doesNotMatch(constants, /target:\s*\{\s*x:/);
});

test("switches coefficients off without allowing the weighted path to return", async () => {
  const [group, explorerConstants, explorer, canvas, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/CoefficientInputGroup.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/vectorExplorerConstants.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas.tsx", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.match(group, /aria-pressed=\{props\.isEnabled\}/);
  assert.match(group, /isDisabled=\{!props\.isEnabled\}/g);
  assert.match(explorerConstants, /areCoefficientsEnabled: false/);
  assert.match(explorer, /notation === VECTOR_NOTATION_TYPES\.linearCombination && state\.areCoefficientsEnabled/);
  assert.match(explorer, /coefficients=\{state\.coefficients\}[\s\S]*areCoefficientsEnabled=\{areCoefficientsActive\}/);
  assert.match(canvas, /if \(!props\.areCoefficientsEnabled\) return null/);
  assert.match(canvas, /scale\(vector, props\.coefficients\[index\] \?\? 1\)/);
  assert.match(canvas, /vector-scaled-arrow/);
  assert.match(styles, /\.vector-scaled-arrow\s*\{[^}]*opacity:[^}]*pointer-events: none/);
  await assert.rejects(readFile(new URL("../app/domain/constants/linearCombinationConstants.ts", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/domain/entities/LinearCombinationCoefficients.ts", import.meta.url), "utf8"));
});

test("standardizes Parameters with notation, dimension, and count controls", async () => {
  const [parameters, notation, dimension, stepper, stateHook, copy, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorExplorerParameters.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorNotationSelector.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorDimensionToggle.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorCountStepper.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useVectorExplorerState.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/constants/uiCopy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(parameters, /<h2>\{UI_COPY\.parametersTitle\}<\/h2>[\s\S]*VectorDimensionToggle[\s\S]*VectorNotationSelector[\s\S]*VectorCountStepper/);
  assert.match(notation, /orderedTuple[\s\S]*columnVector[\s\S]*parametricVector[\s\S]*linearCombination/);
  assert.match(dimension, /aria-pressed=\{is3D\}[\s\S]*vector-dimension-toggle/);
  assert.match(stepper, /type="number"/);
  assert.match(stepper, /decreaseVectorCount[\s\S]*increaseVectorCount/);
  assert.match(stateHook, /syncService\.changeDimension[\s\S]*syncService\.resize/);
  assert.equal([...copy.matchAll(/parametersTitle: "Parameters"/g)].length, 2);
  assert.match(styles, /--vector-parameter-gap:\s*12px/);
  assert.match(styles, /--vector-parameter-row-gap:\s*6px/);
  assert.match(styles, /--vector-parameter-content-gap:\s*2px/);
  assert.match(styles, /\.vector-controls\s*{[^}]*gap:\s*var\(--vector-parameter-gap\)/);
  assert.match(styles, /\.vector-input-group\s*{[^}]*gap:\s*var\(--vector-parameter-row-gap\)/);
  assert.match(styles, /\.vector-coordinate-control\s*{[^}]*gap:\s*var\(--vector-parameter-content-gap\)/);
  assert.doesNotMatch(styles, /\.vector-controls\s*{[^}]*gap:\s*15px/);
  assert.doesNotMatch(styles, /\.vector-input-group\s*{[^}]*gap:\s*8px/);
  assert.doesNotMatch(styles, /\.vector-coordinate-control\s*{[^}]*gap:\s*4px/);
  await assert.rejects(readFile(new URL("../app/presentation/components/VectorModeSelector.tsx", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/presentation/models/VectorExplorerMode.ts", import.meta.url), "utf8"));
});

test("parses vector equations and renders the shared state in 3D", async () => {
  const [parser, equationInput, canvas3D, rotationHook, projection, explorer] = await Promise.all([
    readFile(new URL("../app/domain/services/VectorEquationParser.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorEquationInput.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/visualization/hooks/useVisualizationRotation.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/visualization/services/VisualizationProjectionService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(parser, /VECTOR_EQUATION_PATTERN[\s\S]*components\.length === dimension[\s\S]*Number\.isFinite/);
  assert.match(equationInput, /aria-invalid=\{!result\.isSuccess\}/);
  assert.match(canvas3D, /useVisualizationRotation[\s\S]*visualizationProjectionService\.project/);
  assert.match(rotationHook, /setPointerCapture[\s\S]*configuration\.sensitivity[\s\S]*update\(\{ yaw/);
  assert.match(projection, /horizontal[\s\S]*depth[\s\S]*vertical[\s\S]*viewport\.originX/);
  assert.match(explorer, /is3D \? <VectorSpaceCanvas3D[\s\S]*: <VectorSpaceCanvas/);
});

test("renders a neutral engineering wireframe only for a rank-two 3D span", async () => {
  const [explorer, canvas, wireframe, constants, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/VectorSpanWireframeService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/vectorExplorerConstants.ts", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.match(explorer, /spanWireframeService\.create\(state\.vectors, analysis\.rank, viewport\.extent\)/);
  assert.match(explorer, /<VectorSpaceCanvas3D[\s\S]*spanWireframe=\{spanWireframe\}/);
  assert.match(canvas, /renderSpanWireframe\(props\.spanWireframe, rotation\.rotation, props\.viewport\)/);
  assert.match(canvas, /"vector-span-wireframe-line"/);
  assert.match(wireframe, /rank !== VECTOR_SPAN_WIREFRAME\.visibleRank/);
  assert.match(wireframe, /createLines\(createOrthonormalBasis\(pair\), radius\)/);
  assert.match(constants, /visibleRank: 2/);
  assert.match(styles, /\.vector-span-wireframe-line\s*{[^}]*stroke:\s*#84918c/);
  assert.doesNotMatch(`${canvas}\n${wireframe}\n${styles}`, /vector-span-surface|colorLevel|applyZColors|--vector-span-level|<polygon/);
  await assert.rejects(readFile(new URL("../app/presentation/services/VectorSpanSurfaceService.ts", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/presentation/models/VectorSpanSurfaceModel.ts", import.meta.url), "utf8"));
});

test("renders notation-specific named vector inputs from one state path", async () => {
  const [input, column, group, nameEditor, detached, parameters, scalar, parametric, hook, sync, canvas, canvas3D, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorEquationInput.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorColumnInput.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorInputGroup.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorNameEditor.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorDetachedInputWindow.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorExplorerParameters.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/ScalarExpressionEvaluator.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/domain/services/ParametricVectorEquationParser.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useVectorExplorerState.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/VectorRepresentationSyncService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas3D.tsx", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.match(nameEditor, /VECTOR_NAME_PATTERN[\s\S]*type="button"[\s\S]*onClick=\{startEditing\}/);
  assert.match(nameEditor, /autoFocus[\s\S]*onBlur=\{commit\}[\s\S]*INLINE_NUMBER_EDITOR_KEYS\.cancel/);
  assert.match(input, /<VectorNameEditor suffix=\{suffix\} value=\{props\.name\} onChange=\{props\.onNameChange\}/);
  assert.match(column, /<VectorNameEditor value=\{props\.name\} onChange=\{props\.onNameChange\}/);
  assert.match(group, /<VectorNameEditor value=\{props\.name\} onChange=\{props\.onNameChange\}/);
  assert.match(detached, /<VectorNameEditor value=\{state\.vectorNames\[index\]\}/);
  assert.match(column, /vector-column-brackets[\s\S]*renderComponent\("x"[\s\S]*renderComponent\("y"/);
  assert.match(parameters, /columnVector[\s\S]*renderColumn[\s\S]*orderedTuple[\s\S]*renderEquation[\s\S]*parametricVector[\s\S]*renderEquation/);
  assert.match(parameters, /vectorParameterValue[\s\S]*renderVectorInputs/);
  assert.doesNotMatch(`${input}\n${column}\n${group}\n${detached}`, /vector-name-input|vector-inline-name|showNameEditor/);
  assert.doesNotMatch(styles, /\.vector-name-input|\.vector-inline-name/);
  assert.match(scalar, /parseExpression[\s\S]*parseTerm[\s\S]*parsePower[\s\S]*parseUnary/);
  assert.match(scalar, /replace\(\/\(\\d\|t\|\\\)\)\(\?=t\|\\\(\)\/g, "\$1\*"\)/);
  assert.doesNotMatch(scalar, /\beval\b|new Function/);
  assert.match(parametric, /constructor\(private readonly expressions: IScalarExpressionEvaluator\)/);
  assert.match(hook, /setParameterValue[\s\S]*syncService\.updateParameter/);
  assert.match(sync, /updateParameter[\s\S]*parametricParser\.parse/);
  assert.match(canvas, /getName\(props\.names, index\)/);
  assert.match(canvas3D, /getName\(props\.names, index\)/);
  assert.match(styles, /\.vector-dimension-row[\s\S]*\.vector-column-brackets/);
  await assert.rejects(readFile(new URL("../app/presentation/components/VectorEquationModeToggle.tsx", import.meta.url), "utf8"));
  await assert.rejects(readFile(new URL("../app/presentation/models/VectorEquationMode.ts", import.meta.url), "utf8"));
});

test("keeps detached vector representations synchronized without reviving a hidden notation", async () => {
  const [window, parameters, shell, handle, sync, hook, external, styles] = await Promise.all([
    readFile(new URL("../app/presentation/components/VectorDetachedInputWindow.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorExplorerParameters.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorInputShell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/ExternalWindowHandle.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/VectorRepresentationSyncService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useVectorExplorerState.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/externalWindowConstants.ts", import.meta.url), "utf8"),
    readAppStyles(),
  ]);
  assert.match(parameters, /renderVectorInputs\(actions\)[\s\S]*VectorInputShell/);
  assert.match(shell, /vector-input-shell vector-\$\{props\.index\}[\s\S]*VectorDetachedInputWindow/);
  assert.doesNotMatch(parameters, /VectorDetachedInputWindow/);
  assert.match(window, /ExternalWindowHandle label=\{`\$\{UI_COPY\.floatVectorInput\}: \$\{name\}`\}/);
  assert.doesNotMatch(window, /vector-input-detach|↗/);
  assert.match(handle, /className="external-window-handle"/);
  assert.match(window, /renderOrdered[\s\S]*renderColumn[\s\S]*renderParametric[\s\S]*CoefficientInputGroup/);
  assert.match(window, /setNotation\(VECTOR_NOTATION_TYPES\.orderedTuple\)[\s\S]*updateOrderedEquation/);
  assert.match(sync, /updateVector[\s\S]*formatConstant[\s\S]*parametricEquations/);
  assert.match(sync, /updateOrdered[\s\S]*formatConstant[\s\S]*updateParametric[\s\S]*equations/);
  assert.doesNotMatch(hook, /updateEquation|evaluateAll|getActiveEquations/);
  assert.match(external, /"vector-input"[\s\S]*enderun-vector-input/);
  assert.match(styles, /\.vector-input-shell\s*{[^}]*border:[^}]*border-left:[^}]*position:\s*relative/);
  assert.match(styles, /\.external-window-handle\s*{[^}]*linear-gradient[^}]*left:\s*2px[^}]*top:\s*2px/);
  assert.match(styles, /\.vector-representation-grid[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
});

test("auto-fits enlarged vectors and coefficients in both vector canvases", async () => {
  const [service, explorer, canvas, canvas3D, drag, constants] = await Promise.all([
    readFile(new URL("../app/presentation/services/VectorViewportService.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/components/VectorSpaceCanvas3D.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/hooks/useVectorDrag.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/constants/vectorExplorerConstants.ts", import.meta.url), "utf8"),
  ]);
  assert.match(service, /getDisplayPoints[\s\S]*VECTOR_CANVAS\.fitRadius \/ magnitude/);
  assert.match(service, /\.\.\.vectors, \.\.\.scaled, \.\.\.getCumulativePoints\(scaled\), target/);
  assert.match(service, /getNiceStep[\s\S]*normalized <= 2[\s\S]*normalized <= 5/);
  assert.match(explorer, /viewportService\.create[\s\S]*viewport=\{viewport\}/);
  assert.match(canvas, /viewport=\{props\.viewport\}/);
  assert.match(canvas, /viewport\.xGridValues[\s\S]*viewport\.yGridValues/);
  assert.match(canvas3D, /viewport\.gridValues[\s\S]*visualizationProjectionService\.project/);
  assert.match(drag, /viewport\.originX\) \/ viewport\.scale[\s\S]*viewport\.originY - canvasY\) \/ viewport\.scale/);
  assert.doesNotMatch(`${canvas}\n${canvas3D}\n${drag}`, /VECTOR_CANVAS\.scale|VECTOR_CANVAS\.gridExtent/);
  assert.match(constants, /maximumScale: 60[\s\S]*fitRadius: 240[\s\S]*preferredGridPixels: 60/);
});

test("keeps the vector origin and pan offset fixed across every zoom path", async () => {
  const [viewportHook, viewportService] = await Promise.all([
    readFile(new URL("../app/presentation/visualization/hooks/useVisualizationCamera.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/presentation/services/VectorViewportService.ts", import.meta.url), "utf8"),
  ]);
  assert.match(viewportHook, /zoomIn = \(\) => setCamera\(\(current\) => zoom\(current/);
  assert.match(viewportHook, /updateZoom[\s\S]*setCamera\(\(current\) => zoom\(current/);
  assert.match(viewportHook, /visualizationViewportService\.zoomCamera/);
  assert.match(viewportService, /originX = VECTOR_CANVAS\.center \+ camera\.offsetX/);
  assert.match(viewportService, /originY = VECTOR_CANVAS\.center \+ camera\.offsetY/);
  assert.doesNotMatch(viewportHook, /offsetX:.*ratio|offsetY:.*ratio/);
});
