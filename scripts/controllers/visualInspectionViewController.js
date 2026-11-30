
export default class VisualInspectionViewController {

    constructor(visualInspectionController) {

        this.controller = visualInspectionController;
        this.modal = null;
        this.onComplete = null;
        this.dragStartX = null;
    }

    Render() {

        return `

            <dialog id="visual-inspection-modal"
                    class="visual-inspection-modal">

                <div class="visual-inspection-header">

                    <h2>INSPECCIÓN VISUAL</h2>

                    <span id="visual-inspection-counter"
                          class="visual-inspection-counter">
                        0 / 4 zonas
                    </span>

                </div>

                <div class="visual-inspection-table">

                    <div id="visual-product-container"
                         class="visual-product-container">
                    </div>

                </div>

                <div class="visual-rotation-controls">

                    <span id="visual-side-label"
                          class="visual-side-label">
                        VISTA FRONTAL
                    </span>

                    <button id="rotate-product-button">
                        ↻ GIRAR OBJETO
                    </button>

                </div>

                <div class="visual-observation-panel"
                     aria-live="polite">

                    <h3 id="visual-observation-title">
                        OBSERVACIONES
                    </h3>

                    <p id="visual-observation-text">
                        Pulsa sobre una zona del componente
                        para examinarla.
                    </p>

                </div>

                <div class="visual-progress-container">

                    <div class="visual-progress-label">

                        <span>PROGRESO DE INSPECCIÓN</span>

                        <span id="visual-progress-percentage">
                            0%
                        </span>

                    </div>

                    <div class="visual-progress-bar">

                        <div id="visual-progress-fill"
                             class="visual-progress-fill">
                        </div>

                    </div>

                </div>

                <div class="visual-inspection-actions">

                    <button id="close-visual-inspection-button">
                        VOLVER
                    </button>

                    <button id="complete-visual-inspection-button"
                            disabled>
                        FINALIZAR INSPECCIÓN
                    </button>

                </div>

            </dialog>

        `;
    }

    Open(product, onComplete) {

        this.modal = document.getElementById(
            "visual-inspection-modal"
        );

        this.onComplete = onComplete;

        if (this.controller.currentProduct !== product) {

            this.controller.StartInspection(product);

            this.SetObservation(
                "OBSERVACIONES",
                "Pulsa sobre una zona del componente para examinarla."
            );
        }

        this.BindEvents();
        this.RenderProduct();
        this.UpdateProgress();

        if (!this.modal.open) {

            this.modal.showModal();
        }
    }

    BindEvents() {

        document.getElementById(
            "rotate-product-button"
        ).onclick = () => {

            this.RotateProduct();
        };

        document.getElementById(
            "close-visual-inspection-button"
        ).onclick = () => {

            this.Close();
        };

        document.getElementById(
            "complete-visual-inspection-button"
        ).onclick = () => {

            this.CompleteInspection();
        };

        const container = document.getElementById(
            "visual-product-container"
        );

        container.onpointerdown = (event) => {

            if (event.target.closest(".visual-zone")) {

                this.dragStartX = null;
                return;
            }

            this.dragStartX = event.clientX;

            container.setPointerCapture(event.pointerId);
        };

        container.onpointerup = (event) => {

            if (this.dragStartX === null) {

                return;
            }

            const distance =
                event.clientX - this.dragStartX;

            this.dragStartX = null;

            if (Math.abs(distance) > 60) {

                this.RotateProduct();
            }
        };

        container.onpointercancel = () => {

            this.dragStartX = null;
        };
    }

    RenderProduct() {

        const container = document.getElementById(
            "visual-product-container"
        );

        const image = this.controller.GetCurrentImage();

        const zones = this.controller.GetVisibleZones();

        const side = this.controller.GetCurrentSide();

        container.innerHTML = `

            <img src="${image}"
                 class="visual-product-image"
                 alt="Componente electrónico"
                 draggable="false">

            ${zones.map(zone => `

                <button
                    class="visual-zone ${
                        this.controller.IsZoneExamined(zone.id)
                            ? "examined"
                            : ""
                    }"
                    data-zone="${zone.id}"
                    style="left: ${zone.x}%; top: ${zone.y}%;"
                    title="${zone.name}"
                    aria-label="${zone.name}">

                    ${
                        this.controller.IsZoneExamined(zone.id)
                            ? "✓"
                            : "+"
                    }

                </button>

            `).join("")}

        `;

        document.getElementById(
            "visual-side-label"
        ).textContent = side === "front"
            ? "VISTA FRONTAL"
            : "VISTA TRASERA";

        container.querySelectorAll(".visual-zone")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.ExamineZone(button.dataset.zone);
                });
            });
    }

    RotateProduct() {

        this.controller.RotateProduct();

        this.RenderProduct();

        const container = document.getElementById(
            "visual-product-container"
        );

        container.classList.remove("rotating");

        void container.offsetWidth;

        container.classList.add("rotating");

        this.SetObservation(
            "ROTACIÓN DEL COMPONENTE",
            "Examina las zonas visibles de esta cara."
        );
    }

    ExamineZone(zoneId) {

        const result = this.controller.ExamineZone(zoneId);

        if (!result) {

            return;
        }

        this.SetObservation(
            result.name.toUpperCase(),
            result.observation
        );

        this.RenderProduct();
        this.UpdateProgress();
    }

    SetObservation(title, message) {

        document.getElementById(
            "visual-observation-title"
        ).textContent = title;

        document.getElementById(
            "visual-observation-text"
        ).textContent = message;
    }

    UpdateProgress() {

        const progress = this.controller.GetProgress();

        document.getElementById(
            "visual-inspection-counter"
        ).textContent =
            `${progress.examined} / ${progress.total} zonas`;

        document.getElementById(
            "visual-progress-percentage"
        ).textContent = `${progress.percentage}%`;

        document.getElementById(
            "visual-progress-fill"
        ).style.width = `${progress.percentage}%`;

        document.getElementById(
            "complete-visual-inspection-button"
        ).disabled = !this.controller.IsCompleted();
    }

    CompleteInspection() {

        const result = this.controller.CompleteInspection();

        if (!result) {

            return;
        }

        this.Close();

        if (typeof this.onComplete === "function") {

            this.onComplete(result);
        }
    }

    Close() {

        if (this.modal && this.modal.open) {

            this.modal.close();
        }
    }

}
