
import ProductController from "../controllers/productController.js";
import InspectionController from "../controllers/inspectionController.js";
import ShiftController from "../controllers/shiftController.js";
import DocumentController from "../controllers/documentController.js";
import DocumentViewController from "../controllers/documentViewController.js";
import ScannerController from "../controllers/scannerController.js";
import ScannerViewController from "../controllers/scannerViewController.js";
import VisualInspectionController from "../controllers/visualInspectionController.js";
import VisualInspectionViewController from "../controllers/visualInspectionViewController.js";
import RuleBookController from "../controllers/ruleBookController.js";
import Player from "./player.js";

export default class Game {

    constructor() {
        this.mainMenu = document.getElementById("main-menu");
        this.instructionsScreen = document.getElementById("instructions-screen");
        this.inspectionScreen = document.getElementById("inspection-screen");
        this.inspectionContent = document.getElementById("inspection-content");

        this.startButton = document.getElementById("start-button");
        this.instructionsButton = document.getElementById("instructions-button");
        this.backButton = document.getElementById("back-button");

        this.productController = new ProductController();
        this.ruleBookController = new RuleBookController();

        this.player = null;
        this.inspectionController = null;
        this.shiftController = null;
        this.currentProduct = null;
        this.isRunning = false;

        this.InitializeTools();
        this.ResetInspection();
        this.SetupMenu();
    }

    // Initialize inspection tools.

    InitializeTools() {
        this.documentController = new DocumentController();
        this.documentViewController =
            new DocumentViewController(this.documentController);

        this.scannerController = new ScannerController();
        this.scannerViewController =
            new ScannerViewController(this.scannerController);

        this.visualInspectionController =
            new VisualInspectionController();

        this.visualInspectionViewController =
            new VisualInspectionViewController(
                this.visualInspectionController
            );
    }

    // Reset the current inspection state.

    ResetInspection() {
        this.documentVerified = false;
        this.scannerCompleted = false;
        this.visualInspectionCompleted = false;

        this.documentVerificationResult = null;
        this.scannerResult = null;
    }

    // Configure main menu events.

    SetupMenu() {
        this.startButton.onclick = () => this.Start();
        this.instructionsButton.onclick = () => this.ShowInstructions();
        this.backButton.onclick = () => this.ShowMainMenu();
    }

    // Start a new inspection shift.

    async Start() {
        this.startButton.disabled = true;

        try {
            const products =
                await this.productController.LoadProducts();

            if (products.length < 8) {
                throw new Error("Not enough products to start the shift.");
            }

            this.player = new Player();

            this.inspectionController =
                new InspectionController(this.player);

            this.InitializeTools();

            this.shiftController = new ShiftController(
                products,
                this.player,
                this.inspectionController
            );

            this.shiftController.StartShift();
            this.isRunning = true;

            this.mainMenu.classList.add("hidden");
            this.instructionsScreen.classList.add("hidden");
            this.inspectionScreen.classList.remove("hidden");

            this.ShowCurrentProduct();

        } catch (error) {
            console.error("Error starting game:", error);

            this.ShowMainMenu();

            alert(
                "No se ha podido iniciar la jornada. " +
                "Comprueba los archivos del videojuego."
            );

        } finally {
            this.startButton.disabled = false;
        }
    }

    // Display the current product.

    ShowCurrentProduct() {
        const product = this.shiftController.GetCurrentProduct();
        const progress = this.shiftController.GetProgress();
        const statistics = this.player.GetStatistics();

        if (!product) {
            this.isRunning = false;
            this.ShowShiftSummary();
            return;
        }

        this.currentProduct = product;
        this.ResetInspection();

        this.documentController.StartVerification(product);
        this.scannerController.StartScan(product);
        this.visualInspectionController.StartInspection(product);

        this.inspectionContent.innerHTML = `

            <div class="inspection-header">
                <p>JORNADA DE INSPECCIÓN</p>

                <p>
                    PRODUCTO ${progress.current + 1}
                    DE ${progress.total}
                </p>

                <button id="open-rule-book-button">
                    REGLAMENTO DE INSPECCIÓN
                </button>
            </div>

            <div class="player-statistics">
                <div>
                    <span>SALDO</span>
                    <strong>${statistics.money} €</strong>
                </div>

                <div>
                    <span>ERRORES</span>
                    <strong>
                        ${statistics.errors} / ${statistics.maxErrors}
                    </strong>
                </div>

                <div>
                    <span>INSPECCIONES</span>
                    <strong>${statistics.inspectedProducts}</strong>
                </div>
            </div>

            <div class="product-document">
                <span class="document-label">
                    DOCUMENTO DE MERCANCÍA
                </span>

                <h3>${this.GetProductTypeName(product.type)}</h3>

                <div class="product-data">
                    <p>
                        <strong>Fabricante declarado:</strong>
                        ${product.declaredManufacturer}
                    </p>

                    <p>
                        <strong>Modelo declarado:</strong>
                        ${product.declaredModel}
                    </p>

                    <p>
                        <strong>Número de serie declarado:</strong>
                        ${product.declaredSerialNumber}
                    </p>

                    <p>
                        <strong>Valor declarado:</strong>
                        ${product.price} €
                    </p>
                </div>

                <p class="inspection-warning">
                    Comprueba la mercancía antes de tomar una decisión.
                </p>
            </div>

            <div class="inspection-tools">
                <h3>HERRAMIENTAS DE INSPECCIÓN</h3>

                <div class="inspection-actions">
                    <button id="document-button" class="btn-primary">
                        VERIFICAR DOCUMENTACIÓN
                    </button>

                    <button id="scanner-button" class="btn-secondary">
                        ESCANEAR COMPONENTE
                    </button>

                    <button id="visual-button" class="btn-secondary">
                        EXAMINAR MERCANCÍA
                    </button>
                </div>

                <div id="document-result" class="tool-result">
                    <p>Documentación pendiente de verificar.</p>
                </div>

                <div id="scanner-result" class="tool-result">
                    <p>Escáner pendiente de utilizar.</p>
                </div>

                <div id="visual-result" class="tool-result">
                    <p>Inspección visual pendiente.</p>
                </div>
            </div>

            <div class="inspection-actions decision-actions">
                <button id="approve-button"
                        class="btn-primary" disabled>
                    APROBAR MERCANCÍA
                </button>

                <button id="reject-button"
                        class="btn-secondary" disabled>
                    RECHAZAR MERCANCÍA
                </button>
            </div>

            <p id="decision-warning">
                Utiliza las tres herramientas para desbloquear las decisiones.
            </p>

            ${this.ruleBookController.Render()}
            ${this.documentViewController.Render()}
            ${this.scannerViewController.Render()}
            ${this.visualInspectionViewController.Render()}

        `;

        this.BindInspectionEvents();
    }

    // Configure inspection buttons.

    BindInspectionEvents() {
        document.getElementById("open-rule-book-button").onclick =
            () => this.ruleBookController.Open();

        document.getElementById("close-rule-book-button").onclick =
            () => this.ruleBookController.Close();

        document.getElementById("document-button").onclick =
            () => this.VerifyCurrentDocuments();

        document.getElementById("scanner-button").onclick =
            () => this.ScanCurrentProduct();

        document.getElementById("visual-button").onclick =
            () => this.ExamineCurrentProduct();

        document.getElementById("approve-button").onclick =
            () => this.ProcessDecision("approve");

        document.getElementById("reject-button").onclick =
            () => this.ProcessDecision("reject");
    }

    // Open the document verification interface.

    VerifyCurrentDocuments() {
        if (!this.isRunning || this.documentVerified) return;

        this.documentViewController.Open(
            this.currentProduct,
            result => this.CompleteDocumentVerification(result)
        );
    }

    // Display the document verification report.

    CompleteDocumentVerification(result) {
        if (!result || !this.isRunning) return;

        this.documentVerified = true;
        this.documentVerificationResult = result;

        const answers = result.playerAnswers;

        const answerText = answer =>
            answer === "match" ? "COINCIDE" : "DISCREPANCIA";

        document.getElementById("document-result").innerHTML = `
            <h4>INFORME DE VERIFICACIÓN DOCUMENTAL</h4>

            <p>
                <strong>Fabricante:</strong>
                ${answerText(answers.manufacturer)}
            </p>

            <p>
                <strong>Modelo:</strong>
                ${answerText(answers.model)}
            </p>

            <p>
                <strong>Número de serie:</strong>
                ${answerText(answers.serialNumber)}
            </p>

            <p>
                <strong>Campos revisados:</strong>
                ${result.totalAnswers} / ${result.totalAnswers}
            </p>

            <p>
                <strong>Discrepancias registradas:</strong>
                ${result.reportedDiscrepancies}
            </p>

            <p>Verificación documental completada por el inspector.</p>
        `;

        document.getElementById("document-button").disabled = true;

        this.UpdateDecisionButtons();
    }

    // Open the interactive scanner.

    ScanCurrentProduct() {
        if (!this.isRunning || this.scannerCompleted) return;

        this.scannerViewController.Open(
            this.currentProduct,
            result => this.CompleteScannerInspection(result)
        );
    }

    // Display the diagnostic report.

    CompleteScannerInspection(result) {
        if (!result || !this.isRunning) return;

        this.scannerCompleted = true;
        this.scannerResult = result;

        const tests = result.tests.map(test => `
            <p>
                <strong>${test.name}:</strong>
                ${test.message}
            </p>
        `).join("");

        document.getElementById("scanner-result").innerHTML = `
            <h4>INFORME DE DIAGNÓSTICO ELECTRÓNICO</h4>

            ${tests}

            <p>
                <strong>Pruebas completadas:</strong>
                ${result.completedTests} / ${result.totalTests}
            </p>

            <p>
                <strong>Anomalías registradas:</strong>
                ${result.anomalies}
            </p>

            <p>Diagnóstico electrónico completado.</p>
        `;

        document.getElementById("scanner-button").disabled = true;

        this.UpdateDecisionButtons();
    }

    // Open the visual inspection interface.

    ExamineCurrentProduct() {
        if (!this.isRunning || this.visualInspectionCompleted) return;

        if (
            this.visualInspectionController.SupportsProduct(
                this.currentProduct
            )
        ) {
            this.visualInspectionViewController.Open(
                this.currentProduct,
                result => this.CompleteVisualInspection(result)
            );

            return;
        }

        const result =
            this.visualInspectionController.ExamineProduct(
                this.currentProduct
            );

        this.CompleteVisualInspection(result);
    }

    // Display the visual inspection report.

    CompleteVisualInspection(result) {
        if (!result || !this.isRunning) return;

        this.visualInspectionCompleted = true;

        document.getElementById("visual-result").innerHTML = `
            <h4>RESULTADO DEL EXAMEN VISUAL</h4>

            <p><strong>Aspecto del componente:</strong></p>
            <p>${result.description}</p>

            <p><strong>Observaciones del inspector:</strong></p>
            <p>${result.clue}</p>

            <p><strong>Inspección visual completada.</strong></p>
        `;

        document.getElementById("visual-button").disabled = true;

        this.UpdateDecisionButtons();
    }

    // Check if all required inspections are completed.

    CanDecide() {
        return (
            this.isRunning &&
            this.documentVerified &&
            this.scannerCompleted &&
            this.visualInspectionCompleted
        );
    }

    // Update the decision buttons.

    UpdateDecisionButtons() {
        const canDecide = this.CanDecide();

        document.getElementById("approve-button").disabled =
            !canDecide;

        document.getElementById("reject-button").disabled =
            !canDecide;

        document.getElementById("decision-warning").textContent =
            canDecide
                ? "Inspección completada. Ya puedes tomar una decisión."
                : "Utiliza las tres herramientas para desbloquear las decisiones.";
    }

    // Process the player's decision.

    ProcessDecision(decision) {
        if (!this.CanDecide()) return;

        const outcome =
            this.shiftController.ProcessDecision(decision);

        if (!outcome) return;

        if (this.player.HasLost() || outcome.completed) {
            this.isRunning = false;
            this.ShowShiftSummary();
            return;
        }

        this.ShowFeedback(outcome.result);
    }

    // Display feedback after a decision.

    ShowFeedback(result) {
        const documentResult = this.documentVerificationResult;

        this.inspectionContent.innerHTML = `
            <div class="panel">
                <h2>
                    ${result.correct
                        ? "DECISIÓN CORRECTA"
                        : "DECISIÓN INCORRECTA"}
                </h2>

                <p>${result.message}</p>

                ${
                    documentResult
                        ? `
                            <div class="tool-result">
                                <h4>VERIFICACIÓN DOCUMENTAL</h4>

                                <p>
                                    Comprobaciones acertadas:
                                    ${documentResult.correctAnswers}
                                    / ${documentResult.totalAnswers}
                                </p>

                                <p>
                                    Discrepancias registradas:
                                    ${documentResult.reportedDiscrepancies}
                                </p>
                            </div>
                        `
                        : ""
                }

                <button id="continue-button" class="btn-primary">
                    CONTINUAR INSPECCIÓN
                </button>
            </div>
        `;

        document.getElementById("continue-button").onclick =
            () => this.ShowCurrentProduct();
    }

    // Display the final shift summary.

    ShowShiftSummary() {
        const statistics = this.player.GetStatistics();
        const won = this.shiftController.HasWon();
        const documentResult = this.documentVerificationResult;

        this.inspectionContent.innerHTML = `
            <div class="shift-summary">
                <h2>
                    ${won
                        ? "JORNADA COMPLETADA"
                        : "JORNADA FINALIZADA"}
                </h2>

                <p>
                    ${won
                        ? "¡Enhorabuena! Has superado la jornada de inspección."
                        : "No has conseguido superar la jornada. Debes mejorar tus decisiones."}
                </p>

                <div class="player-statistics">
                    <div>
                        <span>SALDO FINAL</span>
                        <strong>${statistics.money} €</strong>
                    </div>

                    <div>
                        <span>ERRORES</span>
                        <strong>${statistics.errors}</strong>
                    </div>

                    <div>
                        <span>INSPECCIONES</span>
                        <strong>${statistics.inspectedProducts}</strong>
                    </div>
                </div>

                ${
                    documentResult
                        ? `
                            <div class="tool-result">
                                <h4>ÚLTIMA VERIFICACIÓN DOCUMENTAL</h4>

                                <p>
                                    Comprobaciones acertadas:
                                    ${documentResult.correctAnswers}
                                    / ${documentResult.totalAnswers}
                                </p>
                            </div>
                        `
                        : ""
                }

                <button id="menu-button" class="btn-primary">
                    VOLVER AL MENÚ
                </button>
            </div>
        `;

        document.getElementById("menu-button").onclick =
            () => this.ShowMainMenu();
    }

    // Translate product types into Spanish.

    GetProductTypeName(type) {
        const productTypes = {
            "Graphics Card": "Tarjeta gráfica",
            "Motherboard": "Placa base",
            "USB Drive": "Memoria USB",
            "Router": "Router"
        };

        return productTypes[type] || type;
    }

    // Display the instructions screen.

    ShowInstructions() {
        this.mainMenu.classList.add("hidden");
        this.instructionsScreen.classList.remove("hidden");
        this.inspectionScreen.classList.add("hidden");
    }

    // Close all interactive inspection windows.

    CloseInspectionWindows() {
        this.documentViewController.Close();
        this.scannerViewController.Close();
        this.visualInspectionViewController.Close();

        const ruleBook = document.getElementById("rule-book");

        if (ruleBook?.open) {
            ruleBook.close();
        }
    }

    // Return to the main menu.

    ShowMainMenu() {
        this.CloseInspectionWindows();

        this.isRunning = false;

        this.instructionsScreen.classList.add("hidden");
        this.inspectionScreen.classList.add("hidden");
        this.mainMenu.classList.remove("hidden");
    }

}
