
export default class DocumentViewController {

    constructor(documentController) {

        this.controller = documentController;
        this.modal = null;
        this.onComplete = null;
    }

    // Generate the document verification interface.

    Render() {

        return `

            <dialog id="document-verification-modal"
                    class="document-verification-modal">

                <div class="document-verification-header">

                    <h2>VERIFICACIÓN DOCUMENTAL</h2>

                    <span id="document-verification-counter"
                          class="document-verification-counter">

                        0 / 3 campos

                    </span>

                </div>

                <p class="document-verification-instructions">

                    Compara los datos declarados con los datos
                    reales del componente. Registra las
                    coincidencias y discrepancias encontradas.

                </p>

                <div class="document-comparison-table">

                    <div class="official-document">

                        <div class="document-paper-header">

                            <h3>DOCUMENTO OFICIAL</h3>

                            <p>REGISTRO DE MERCANCÍA</p>

                        </div>

                        <div id="declared-document-fields">
                        </div>

                        <span class="document-paper-stamp">
                            REGISTRADO
                        </span>

                    </div>

                    <div class="actual-document">

                        <div class="document-paper-header">

                            <h3>DATOS DEL PRODUCTO</h3>

                            <p>IDENTIFICACIÓN TÉCNICA</p>

                        </div>

                        <div id="actual-document-fields">
                        </div>

                        <span class="document-paper-stamp">
                            IDENTIFICADO
                        </span>

                    </div>

                </div>

                <div class="document-answer-panel">

                    <h3>COMPROBACIONES DEL INSPECTOR</h3>

                    <div id="document-answer-fields">
                    </div>

                </div>

                <div class="document-progress-container">

                    <div class="document-progress-label">

                        <span>
                            PROGRESO DE VERIFICACIÓN
                        </span>

                        <span id="document-progress-percentage">
                            0%
                        </span>

                    </div>

                    <div class="document-progress-bar">

                        <div id="document-progress-fill"
                             class="document-progress-fill">
                        </div>

                    </div>

                </div>

                <div class="document-verification-actions">

                    <button id="close-document-verification-button">

                        VOLVER

                    </button>

                    <button id="complete-document-verification-button"
                            disabled>

                        FINALIZAR VERIFICACIÓN

                    </button>

                </div>

            </dialog>

        `;
    }

    // Open the document verification window.

    Open(product, onComplete) {

        this.modal = document.getElementById(
            "document-verification-modal"
        );

        if (!this.modal) {

            return;
        }

        this.onComplete = onComplete;

        if (this.controller.currentProduct !== product) {

            this.controller.StartVerification(product);
        }

        this.RenderDocuments();
        this.RenderAnswers();
        this.BindEvents();
        this.UpdateProgress();

        if (!this.modal.open) {

            this.modal.showModal();
        }
    }

    // Display declared and actual product information.

    RenderDocuments() {

        const fields =
            this.controller.GetComparisonFields();

        this.RenderDocumentFields(
            "declared-document-fields",
            fields,
            "declaredValue"
        );

        this.RenderDocumentFields(
            "actual-document-fields",
            fields,
            "actualValue"
        );
    }

    // Create individual document fields.

    RenderDocumentFields(containerId, fields, valueKey) {

        const container = document.getElementById(
            containerId
        );

        container.replaceChildren();

        fields.forEach(field => {

            const fieldContainer =
                document.createElement("div");

            fieldContainer.className =
                "document-paper-field";

            const label =
                document.createElement("span");

            label.className =
                "document-field-label";

            label.textContent = field.name;

            const value =
                document.createElement("span");

            value.className =
                "document-field-value";

            value.textContent =
                field[valueKey] ?? "No disponible";

            fieldContainer.append(label, value);

            container.appendChild(fieldContainer);
        });
    }

    // Display the available comparison answers.

    RenderAnswers() {

        const container = document.getElementById(
            "document-answer-fields"
        );

        const fields =
            this.controller.GetComparisonFields();

        container.innerHTML = fields.map(field => {

            const answer =
                this.controller.GetAnswer(field.id);

            return `

                <div class="document-answer-row">

                    <span class="document-answer-name">

                        ${field.name}

                    </span>

                    <button

                        class="document-answer-button ${
                            answer === "match"
                                ? "selected"
                                : ""
                        }"

                        data-field="${field.id}"
                        data-answer="match"

                        aria-pressed="${answer === "match"}">

                        ✓ COINCIDE

                    </button>

                    <button

                        class="document-answer-button ${
                            answer === "mismatch"
                                ? "selected"
                                : ""
                        }"

                        data-field="${field.id}"
                        data-answer="mismatch"

                        aria-pressed="${answer === "mismatch"}">

                        ✗ DISCREPANCIA

                    </button>

                </div>

            `;

        }).join("");

        container.querySelectorAll(
            ".document-answer-button"
        ).forEach(button => {

            button.addEventListener("click", () => {

                this.SelectAnswer(
                    button.dataset.field,
                    button.dataset.answer
                );
            });
        });
    }

    // Configure the verification action buttons.

    BindEvents() {

        document.getElementById(
            "close-document-verification-button"
        ).onclick = () => {

            this.Close();
        };

        document.getElementById(
            "complete-document-verification-button"
        ).onclick = () => {

            this.CompleteVerification();
        };
    }

    // Register the player's answer.

    SelectAnswer(fieldId, answer) {

        const accepted =
            this.controller.SelectAnswer(
                fieldId,
                answer
            );

        if (!accepted) {

            return;
        }

        this.RenderAnswers();
        this.UpdateProgress();
    }

    // Update the verification counter and progress bar.

    UpdateProgress() {

        const progress =
            this.controller.GetProgress();

        document.getElementById(
            "document-verification-counter"
        ).textContent =
            `${progress.checked} / ${progress.total} campos`;

        document.getElementById(
            "document-progress-percentage"
        ).textContent =
            `${progress.percentage}%`;

        document.getElementById(
            "document-progress-fill"
        ).style.width =
            `${progress.percentage}%`;

        document.getElementById(
            "complete-document-verification-button"
        ).disabled =
            !this.controller.IsCompleted();
    }

    // Complete the verification and return the results.

    CompleteVerification() {

        const result =
            this.controller.CompleteVerification();

        if (!result) {

            return;
        }

        this.Close();

        if (typeof this.onComplete === "function") {

            this.onComplete(result);
        }
    }

    // Close the window without losing progress.

    Close() {

        if (this.modal && this.modal.open) {

            this.modal.close();
        }
    }

}
