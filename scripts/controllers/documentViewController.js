
export default class DocumentViewController {

    constructor(documentController) {

        this.controller = documentController;
        this.modal = null;
        this.onComplete = null;

        this.currentProduct = null;
        this.readOnly = false;
    }

    // Escape dynamic text.

    EscapeHTML(value) {

        return String(value ?? "No disponible").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );
    }

    // Generate the compact document interface.

    Render() {

        return `

            <dialog
                id="document-verification-modal"
                class="document-verification-modal compact-document">

                <div class="document-verification-header">

                    <h2>VERIFICACIÓN DOCUMENTAL</h2>

                    <span
                        id="document-verification-counter"
                        class="document-verification-counter">

                        0 / 3

                    </span>

                </div>

                <div class="compact-document-information">

                    <span>FORMULARIO A-01</span>

                    <span id="document-declared-price"></span>

                </div>

                <p class="document-verification-instructions">

                    Compara los datos y registra las
                    coincidencias o discrepancias.

                </p>

                <div class="compact-document-table">

                    <div class="compact-document-heading">

                        <span>DOCUMENTO OFICIAL</span>

                        <span>DATOS DEL PRODUCTO</span>

                    </div>

                    <div id="document-answer-fields"></div>

                </div>

                <div
                    id="document-verification-status"
                    class="compact-document-status"
                    aria-live="polite">

                    Selecciona una respuesta por campo.

                </div>

                <div class="document-verification-actions">

                    <button
                        id="close-document-verification-button"
                        type="button">

                        VOLVER A LA MESA

                    </button>

                    <button
                        id="complete-document-verification-button"
                        type="button"
                        disabled>

                        FINALIZAR VERIFICACIÓN

                    </button>

                </div>

            </dialog>

        `;
    }

    // Open the document verification directly.

    Open(product, onComplete = null) {

        this.modal = document.getElementById(
            "document-verification-modal"
        );

        if (!this.modal || !product) {
            return;
        }

        this.currentProduct = product;
        this.onComplete = onComplete;

        this.readOnly =
            typeof onComplete !== "function";

        if (this.controller.currentProduct !== product) {

            this.controller.StartVerification(product);
        }

        const price = document.getElementById(
            "document-declared-price"
        );

        if (price) {

            price.textContent =
                "VALOR DECLARADO: " +
                Number(product.price).toLocaleString("es-ES") +
                " €";
        }

        this.RenderAnswers();
        this.BindEvents();
        this.UpdateProgress();

        if (!this.modal.open) {

            this.modal.showModal();
        }
    }

    // Render each comparison field and its answers.

    RenderAnswers() {

        const container = document.getElementById(
            "document-answer-fields"
        );

        if (!container) return;

        const fields =
            this.controller.GetComparisonFields();

        container.innerHTML = fields.map(field => {

            const answer =
                this.controller.GetAnswer(field.id);

            const matched =
                answer === "match";

            const mismatched =
                answer === "mismatch";

            return `

                <div class="compact-document-field">

                    <span class="compact-field-name">

                        ${this.EscapeHTML(field.name)}

                    </span>

                    <div class="compact-document-values">

                        <div class="compact-declared-value">

                            ${this.EscapeHTML(field.declaredValue)}

                        </div>

                        <div class="compact-actual-value">

                            ${this.EscapeHTML(field.actualValue)}

                        </div>

                    </div>

                    <div class="compact-document-answers">

                        <button
                            type="button"

                            class="document-answer-button ${
                                matched ? "selected" : ""
                            }"

                            data-field="${this.EscapeHTML(field.id)}"
                            data-answer="match"

                            aria-pressed="${matched}"

                            ${this.readOnly ? "disabled" : ""}>

                            ✓ COINCIDE

                        </button>

                        <button
                            type="button"

                            class="document-answer-button ${
                                mismatched ? "selected" : ""
                            }"

                            data-field="${this.EscapeHTML(field.id)}"
                            data-answer="mismatch"

                            aria-pressed="${mismatched}"

                            ${this.readOnly ? "disabled" : ""}>

                            ✗ DISCREPANCIA

                        </button>

                    </div>

                </div>

            `;

        }).join("");

        container.querySelectorAll(
            ".document-answer-button"
        ).forEach(button => {

            button.onclick = () => {

                this.SelectAnswer(
                    button.dataset.field,
                    button.dataset.answer
                );
            };
        });
    }

    // Configure the action buttons.

    BindEvents() {

        const closeButton = document.getElementById(
            "close-document-verification-button"
        );

        const completeButton = document.getElementById(
            "complete-document-verification-button"
        );

        if (closeButton) {

            closeButton.onclick = () => {

                this.Close();
            };
        }

        if (completeButton) {

            completeButton.onclick = () => {

                this.CompleteVerification();
            };
        }
    }

    // Register the selected answer.

    SelectAnswer(fieldId, answer) {

        if (this.readOnly) return;

        const accepted =
            this.controller.SelectAnswer(
                fieldId,
                answer
            );

        if (!accepted) return;

        this.RenderAnswers();
        this.UpdateProgress();
    }

    // Update the verification counter.

    UpdateProgress() {

        const progress =
            this.controller.GetProgress();

        const counter = document.getElementById(
            "document-verification-counter"
        );

        const status = document.getElementById(
            "document-verification-status"
        );

        const completeButton = document.getElementById(
            "complete-document-verification-button"
        );

        const completed =
            this.controller.IsCompleted();

        if (counter) {

            counter.textContent =
                `${progress.checked} / ${progress.total}`;
        }

        if (status) {

            status.classList.toggle(
                "completed",
                completed || this.readOnly
            );

            if (this.readOnly) {

                status.textContent =
                    "DOCUMENTACIÓN VERIFICADA";

            } else if (completed) {

                status.textContent =
                    "TODOS LOS CAMPOS COMPROBADOS";

            } else {

                status.textContent =
                    "Selecciona una respuesta por campo.";
            }
        }

        if (completeButton) {

            completeButton.disabled =
                !completed || this.readOnly;

            completeButton.classList.toggle(
                "hidden",
                this.readOnly
            );
        }
    }

    // Complete the verification.

    CompleteVerification() {

        if (
            this.readOnly ||
            !this.controller.IsCompleted()
        ) {
            return;
        }

        const result =
            this.controller.CompleteVerification();

        if (!result) return;

        const callback = this.onComplete;

        this.onComplete = null;
        this.readOnly = true;

        this.Close();

        if (typeof callback === "function") {

            callback(result);
        }
    }

    // Close the document without losing progress.

    Close() {

        if (this.modal && this.modal.open) {

            this.modal.close();
        }
    }

}
