
export default class ScannerViewController {

    constructor(scannerController) {
        this.controller = scannerController;
        this.modal = null;
        this.onComplete = null;
        this.activeTest = null;
        this.animationFrame = null;
    }

    // Generate the scanner interface.

    Render() {
        return `
            <dialog id="scanner-modal" class="scanner-modal">

                <div class="scanner-modal-header">
                    <h2>ESCÁNER DE COMPONENTES</h2>

                    <div class="scanner-system-status">
                        <span class="scanner-status-light"></span>
                        SISTEMA OPERATIVO
                    </div>
                </div>

                <p class="scanner-modal-instructions">
                    Ejecuta las tres pruebas de diagnóstico
                    y analiza los resultados obtenidos.
                </p>

                <div id="scanner-monitor" class="scanner-monitor">

                    <span class="scanner-monitor-label">
                        ANÁLISIS DE HARDWARE
                    </span>

                    <img id="scanner-product-image"
                         class="scanner-product-image"
                         alt="Componente analizado"
                         draggable="false">

                    <div class="diagnostic-scan-line"></div>

                    <span id="scanner-monitor-mode"
                          class="scanner-monitor-mode">
                        MODO: ESPERA
                    </span>

                </div>

                <div class="scanner-test-progress-container">

                    <div class="scanner-test-progress-label">
                        <span id="scanner-current-test">
                            PRUEBA PENDIENTE
                        </span>

                        <span id="scanner-test-percentage">0%</span>
                    </div>

                    <div class="scanner-test-progress-bar">
                        <div id="scanner-test-progress-fill"
                             class="scanner-test-progress-fill">
                        </div>
                    </div>

                </div>

                <div class="scanner-tests-panel">
                    <h3>PRUEBAS DE DIAGNÓSTICO</h3>
                    <div id="scanner-tests-list"></div>
                </div>

                <div id="scanner-console" class="scanner-console"
                     aria-live="polite">

                    <h3>CONSOLA DE DIAGNÓSTICO</h3>
                    <div id="scanner-console-logs"></div>

                </div>

                <div class="scanner-overall-progress">

                    <div class="scanner-overall-label">
                        <span>PROGRESO TOTAL DEL DIAGNÓSTICO</span>
                        <span id="scanner-overall-counter">0 / 3</span>
                    </div>

                    <div class="scanner-overall-bar">
                        <div id="scanner-overall-fill"
                             class="scanner-overall-fill">
                        </div>
                    </div>

                </div>

                <div class="scanner-modal-actions">

                    <button id="close-scanner-button">
                        VOLVER
                    </button>

                    <button id="complete-scanner-button" disabled>
                        FINALIZAR DIAGNÓSTICO
                    </button>

                </div>

            </dialog>
        `;
    }

    // Open the scanner window.

    Open(product, onComplete) {
        this.modal = document.getElementById("scanner-modal");

        if (!this.modal || this.modal.open) return;

        this.onComplete = onComplete;

        if (this.controller.currentProduct !== product) {
            this.controller.StartScan(product);
        }

        const image = document.getElementById("scanner-product-image");
        const imagePath = this.controller.GetProductImage();

        image.hidden = !imagePath;

        if (imagePath) {
            image.src = imagePath;
        } else {
            image.removeAttribute("src");
        }

        this.RenderTests();
        this.RestoreLogs();
        this.BindEvents();
        this.UpdateProgress();
        this.SetTestProgress(0);

        document.getElementById("scanner-current-test").textContent =
            "SELECCIONA UNA PRUEBA";

        this.modal.showModal();
    }

    // Configure scanner events.

    BindEvents() {
        document.getElementById("close-scanner-button").onclick =
            () => this.Close();

        document.getElementById("complete-scanner-button").onclick =
            () => this.CompleteScan();

        this.modal.oncancel = event => {
            if (this.activeTest !== null) {
                event.preventDefault();
            }
        };
    }

    // Display available diagnostic tests.

    RenderTests() {
        const container = document.getElementById("scanner-tests-list");

        container.innerHTML = this.controller.GetTests().map(test => {
            const completed = this.controller.IsTestCompleted(test.id);
            const running = this.activeTest === test.id;

            const status = completed
                ? "COMPLETADO"
                : running
                    ? "ANALIZANDO..."
                    : "EJECUTAR";

            return `
                <div class="scanner-test-row">

                    <div class="scanner-test-information">
                        <h4>${test.name}</h4>
                        <p>${test.description}</p>
                    </div>

                    <button
                        class="scanner-test-button
                        ${completed ? "completed" : ""}
                        ${running ? "running" : ""}"

                        data-test="${test.id}"

                        ${completed || this.activeTest !== null
                            ? "disabled"
                            : ""}>

                        ${status}

                    </button>

                </div>
            `;
        }).join("");

        container.querySelectorAll(".scanner-test-button")
            .forEach(button => {
                button.onclick = () => {
                    this.RunTest(button.dataset.test);
                };
            });
    }

    // Start an animated diagnostic test.

    RunTest(testId) {
        if (this.activeTest !== null) return;
        if (this.controller.IsTestCompleted(testId)) return;

        const test = this.controller.GetTest(testId);

        if (!test || !this.modal?.open) return;

        this.activeTest = testId;

        this.RenderTests();
        this.UpdateProgress();
        this.SetTestProgress(0);

        document.getElementById("scanner-monitor")
            .classList.add("scanning");

        document.getElementById("scanner-monitor-mode").textContent =
            "MODO: ANALIZANDO";

        document.getElementById("scanner-current-test").textContent =
            test.name.toUpperCase();

        this.AddLog(
            `Iniciando ${test.name.toLowerCase()}...`,
            "system"
        );

        const startTime = performance.now();

        const animate = currentTime => {
            const elapsed = currentTime - startTime;

            const percentage = Math.min(
                elapsed / test.duration * 100,
                100
            );

            this.SetTestProgress(percentage);

            if (percentage < 100) {
                this.animationFrame = requestAnimationFrame(animate);
            } else {
                this.animationFrame = null;
                this.FinishTest(testId);
            }
        };

        this.animationFrame = requestAnimationFrame(animate);
    }

    // Finish the current diagnostic test.

    FinishTest(testId) {
        try {
            const result = this.controller.RunTest(testId);

            if (result) {
                this.AddLog(result.message, result.status);

                document.getElementById("scanner-current-test")
                    .textContent = "PRUEBA COMPLETADA";

                this.SetTestProgress(100);
            } else {
                this.AddLog("No se ha podido completar la prueba.", "warning");
                this.SetTestProgress(0);
            }
        } catch (error) {
            console.error("Diagnostic error:", error);

            this.AddLog("Error durante el diagnóstico.", "warning");
            this.SetTestProgress(0);

            document.getElementById("scanner-current-test")
                .textContent = "ERROR DE DIAGNÓSTICO";
        } finally {
            this.activeTest = null;

            document.getElementById("scanner-monitor")
                .classList.remove("scanning");

            document.getElementById("scanner-monitor-mode").textContent =
                this.controller.IsCompleted()
                    ? "MODO: COMPLETADO"
                    : "MODO: ESPERA";

            this.RenderTests();
            this.UpdateProgress();
        }
    }

    // Update the individual test progress.

    SetTestProgress(percentage) {
        document.getElementById("scanner-test-progress-fill")
            .style.width = `${percentage}%`;

        document.getElementById("scanner-test-percentage")
            .textContent = `${Math.round(percentage)}%`;
    }

    // Update the overall diagnostic progress.

    UpdateProgress() {
        const progress = this.controller.GetProgress();
        const running = this.activeTest !== null;

        document.getElementById("scanner-overall-counter")
            .textContent = `${progress.completed} / ${progress.total}`;

        document.getElementById("scanner-overall-fill")
            .style.width = `${progress.percentage}%`;

        document.getElementById("complete-scanner-button")
            .disabled = running || !this.controller.IsCompleted();

        document.getElementById("close-scanner-button")
            .disabled = running;
    }

    // Add a message to the diagnostic console.

    AddLog(message, status = "system") {
        const prefixes = {
            normal: "[OK]",
            warning: "[!]",
            system: "[SISTEMA]"
        };

        const log = document.createElement("p");

        log.className = `scanner-log ${status}`;
        log.textContent = `${prefixes[status] || "[INFO]"} ${message}`;

        document.getElementById("scanner-console-logs")
            .appendChild(log);

        const consolePanel = document.getElementById("scanner-console");

        consolePanel.scrollTop = consolePanel.scrollHeight;
    }

    // Restore previous results when reopening the scanner.

    RestoreLogs() {
        document.getElementById("scanner-console-logs")
            .replaceChildren();

        this.AddLog("Componente identificado.");
        this.AddLog("Sistema preparado para el diagnóstico.");

        this.controller.GetCompletedTests().forEach(test => {
            this.AddLog(test.message, test.status);
        });

        document.getElementById("scanner-monitor-mode").textContent =
            this.controller.IsCompleted()
                ? "MODO: COMPLETADO"
                : "MODO: ESPERA";
    }

    // Complete the diagnostic and return the final report.

    CompleteScan() {
        if (this.activeTest !== null) return;

        const result = this.controller.CompleteScan();

        if (!result) return;

        this.Close();

        if (typeof this.onComplete === "function") {
            this.onComplete(result);
        }
    }

    // Close the scanner and cancel pending animations.

    Close() {
        if (this.animationFrame !== null) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }

        this.activeTest = null;

        if (this.modal) {
            this.modal.querySelector(".scanner-monitor")
                ?.classList.remove("scanning");

            if (this.modal.open) {
                this.modal.close();
            }
        }
    }

}
