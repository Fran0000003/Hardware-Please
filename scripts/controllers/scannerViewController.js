
export default class ScannerViewController {

    constructor(
        scannerController,
        soundController = null,
        canInteract = () => true,
        isPaused = () => false
    ) {
        this.controller = scannerController;
        this.soundController = soundController;
        this.canInteract = canInteract;
        this.isPaused = isPaused;

        this.currentProduct = null;
        this.onComplete = null;

        this.reportCompleted = false;
        this.scanning = false;
        this.previousPosition = null;
    }

    // Prepare the scanner for a new product.

    Start(product, onComplete = null) {
        this.Close();

        this.currentProduct = product;
        this.onComplete = onComplete;

        this.controller.StartScan(product);
    }

    // Generate the scanner interface.

    Render() {
        return `
            <section class="manual-scanner">

                <div class="manual-scanner-header">

                    <span>ESCÁNER DE CONTRABANDO</span>

                    <span id="scanner-system-indicator">
                        ● ACTIVO
                    </span>

                </div>

                <div class="manual-scanner-monitor">

                    <div
                        id="scanner-surface"
                        class="scanner-surface">

                        <img
                            id="scanner-product-image"
                            class="manual-scanner-image"
                            alt="Mercancía escaneada"
                            draggable="false">

                        <div
                            id="scanner-grid"
                            class="scanner-grid">

                            ${this.RenderGrid()}

                        </div>

                        <div
                            id="scanner-hidden-items"
                            class="scanner-hidden-items">
                        </div>

                        <div
                            id="scanner-beam"
                            class="scanner-beam hidden">
                        </div>

                    </div>

                </div>

                <p id="scanner-message"
                   class="scanner-message"
                   aria-live="polite">

                    Desplaza el ratón sobre la mercancía.

                </p>

                <div class="scanner-overall-progress">

                    <div class="scanner-overall-label">

                        <span>SUPERFICIE ESCANEADA</span>

                        <span id="scanner-overall-counter">
                            0 %
                        </span>

                    </div>

                    <div
                        id="scanner-progress-bar"
                        class="scanner-overall-bar"
                        role="progressbar"
                        aria-label="Superficie escaneada"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-valuenow="0">

                        <div
                            id="scanner-overall-fill"
                            class="scanner-overall-fill">
                        </div>

                    </div>

                </div>

                <div
                    id="scanner-detections"
                    class="scanner-detections hidden">
                </div>

                <div
                    id="scanner-result"
                    class="tool-result hidden">
                </div>

            </section>
        `;
    }

    // Generate the scanner grid.

    RenderGrid() {
        const total =
            this.controller.columns *
            this.controller.rows;

        return Array.from(
            { length: total },
            (_, index) => `
                <div
                    class="scanner-cell"
                    data-cell="${index}">
                </div>
            `
        ).join("");
    }

    // Configure the scanner events.

    BindEvents() {
        const surface =
            document.getElementById("scanner-surface");

        const image =
            document.getElementById("scanner-product-image");

        if (!surface || !image) return;

        this.controller.LoadProductImage(image);

        surface.onpointermove = event =>
            this.HandlePointerMove(event);

        surface.onpointerleave = () =>
            this.StopScanning();

        surface.onpointercancel = () =>
            this.StopScanning();

        this.RestoreScannedCells();
        this.RenderDetectedItems();
        this.UpdateProgress();
    }

    // Convert mouse coordinates into percentages.

    GetPointerPosition(event) {
        const image =
            document.getElementById("scanner-product-image");

        if (!image || !image.complete || !image.naturalWidth) {
            return null;
        }

        const rect =
            image.getBoundingClientRect();

        if (!rect.width || !rect.height) {
            return null;
        }

        const x =
            (event.clientX - rect.left) / rect.width * 100;

        const y =
            (event.clientY - rect.top) / rect.height * 100;

        if (
            x < 0 || x > 100 ||
            y < 0 || y > 100
        ) {
            return null;
        }

        return { x, y };
    }

    // Scan the surface while the mouse moves.

    HandlePointerMove(event) {
        if (
            !this.currentProduct ||
            !this.canInteract() ||
            this.isPaused() ||
            document.querySelector("dialog[open]")
        ) {
            this.StopScanning();
            return;
        }

        if (this.controller.IsCompleted()) {
            this.StopScanning();
            return;
        }

        const position =
            this.GetPointerPosition(event);

        if (!position) {
            this.StopScanning();
            return;
        }

        if (!this.scanning) {
            this.scanning = true;
            this.soundController?.Play("scanner");
        }

        this.UpdateBeam(position.x);

        const previous =
            this.previousPosition;

        // Fill small gaps between mouse movement events.

        if (previous) {

            const dx = position.x - previous.x;
            const dy = position.y - previous.y;

            const distance =
                Math.hypot(dx, dy);

            if (distance <= 30) {

                const steps =
                    Math.max(1, Math.ceil(distance / 3));

                for (let i = 1; i <= steps; i++) {

                    this.ScanAtPosition(
                        previous.x + dx * i / steps,
                        previous.y + dy * i / steps
                    );
                }

            } else {

                this.ScanAtPosition(
                    position.x,
                    position.y
                );
            }

        } else {

            this.ScanAtPosition(
                position.x,
                position.y
            );
        }

        if (this.controller.IsCompleted()) {
            this.StopScanning();
        } else {
            this.previousPosition = position;
        }
    }

    // Scan an individual position.

    ScanAtPosition(x, y) {
        if (this.controller.IsCompleted()) return;

        const result =
            this.controller.ScanPosition(x, y);

        if (!result) return;

        if (result.isNewCell) {

            this.MarkCell(result.cell);
            this.UpdateProgress();
        }

        if (result.newItems.length > 0) {

            this.RenderDetectedItems();

            if (!result.completed) {
                this.soundController?.Play("scanComplete");
            }
        }

        if (result.completed) {
            this.CompleteScan();
        }
    }

    // Move the scanner beam.

    UpdateBeam(x) {
        const beam =
            document.getElementById("scanner-beam");

        if (!beam) return;

        beam.style.left = `${x}%`;
        beam.classList.remove("hidden");
    }

    // Mark an examined cell.

    MarkCell(cellIndex) {
        const cell = document.querySelector(
            `#scanner-grid [data-cell="${cellIndex}"]`
        );

        cell?.classList.add("scanned");
    }

    // Restore previously scanned cells.

    RestoreScannedCells() {
        this.controller.GetScannedCells()
            .forEach(cell => this.MarkCell(cell));
    }

    // Display hidden content on the product.

    RenderDetectedItems() {
        const markers =
            document.getElementById("scanner-hidden-items");

        const detections =
            document.getElementById("scanner-detections");

        if (!markers || !detections) return;

        const items =
            this.controller.GetDetectedItems();

        markers.replaceChildren();
        detections.replaceChildren();

        detections.classList.toggle(
            "hidden",
            items.length === 0
        );

        items.forEach(item => {

            const marker =
                document.createElement("div");

            marker.className =
                `scanner-marker ${item.type}`;

            marker.style.left = `${item.x}%`;
            marker.style.top = `${item.y}%`;

            marker.textContent =
                item.type === "note" ? "▤" : "!";

            markers.appendChild(marker);

            const information =
                document.createElement("div");

            information.className =
                `scanner-detection ${item.type}`;

            const title =
                document.createElement("strong");

            title.textContent =
                item.name ||
                (item.type === "note"
                    ? "Nota secreta"
                    : "Material prohibido");

            const description =
                document.createElement("p");

            description.textContent =
                item.description || "";

            information.append(title, description);

            detections.appendChild(information);
        });

        if (items.length > 0) {

            this.SetMessage(
                "¡Contenido oculto detectado!",
                true
            );
        }
    }

    // Update the scanner progress.

    UpdateProgress() {
        const progress =
            this.controller.GetProgress();

        const counter =
            document.getElementById("scanner-overall-counter");

        const fill =
            document.getElementById("scanner-overall-fill");

        const bar =
            document.getElementById("scanner-progress-bar");

        if (counter) {
            counter.textContent = `${progress.percentage} %`;
        }

        if (fill) {
            fill.style.width = `${progress.percentage}%`;
        }

        if (bar) {
            bar.setAttribute(
                "aria-valuenow",
                String(progress.percentage)
            );
        }
    }

    // Display a scanner status message.

    SetMessage(message, warning = false) {
        const element =
            document.getElementById("scanner-message");

        if (!element) return;

        element.textContent = message;

        element.classList.toggle(
            "warning",
            warning
        );
    }

    // Complete the scan automatically.

    CompleteScan() {
        if (
            this.reportCompleted ||
            !this.canInteract()
        ) {
            return;
        }

        const result =
            this.controller.CompleteScan();

        if (!result) return;

        this.reportCompleted = true;

        this.StopScanning();

        this.SetMessage(
            result.message,
            result.anomalies > 0
        );

        const indicator =
            document.getElementById("scanner-system-indicator");

        if (indicator) {
            indicator.textContent = "● COMPLETADO";
        }

        if (typeof this.onComplete === "function") {

            this.onComplete(result);

        } else {

            this.soundController?.Play("scanComplete");
        }
    }

    // Hide the scanner beam without losing progress.

    StopScanning() {
        this.scanning = false;
        this.previousPosition = null;

        const beam =
            document.getElementById("scanner-beam");

        beam?.classList.add("hidden");
    }

    // Return the current scanner activity.

    IsRunning() {
        return this.scanning;
    }

    // Temporary compatibility with Game.

    CancelTest() {
        this.StopScanning();
    }

    RenderTests() {
        this.RestoreScannedCells();
        this.RenderDetectedItems();
        this.UpdateProgress();
    }

    // Close the scanner and clear the product state.

    Close() {
        this.StopScanning();

        this.currentProduct = null;
        this.onComplete = null;

        this.reportCompleted = false;

        this.controller.Reset();
    }

}
