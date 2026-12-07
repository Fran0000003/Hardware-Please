
import CharacterController from "./characterController.js";

export default class DeskViewController {

    constructor(
        visualInspectionController,
        scannerViewController,
        soundController = null,
        canInteract = () => true
    ) {

        this.visualController = visualInspectionController;
        this.scannerViewController = scannerViewController;
        this.soundController = soundController;
        this.canInteract = canInteract;

        this.characterController = new CharacterController();

        this.currentProduct = null;
        this.currentCharacter = null;
        this.onComplete = null;

        this.observations = new Map();
        this.openPanels = new Set();

        this.reportCompleted = false;
        this.stampApplied = false;

        this.bribeAmount = 0;
        this.bribeCollected = false;
        this.onBribeCollected = null;

        this.objectPath = "resources/images/objects/";
        this.characterPath = "resources/images/characters/";
    }

    // Prepare the desk for a new product.

    Start(product, onComplete = null, characterId = null) {

        this.currentProduct = product;
        this.onComplete = onComplete;

        this.observations.clear();
        this.openPanels.clear();

        this.reportCompleted = false;
        this.stampApplied = false;

        this.bribeAmount = 0;
        this.bribeCollected = false;
        this.onBribeCollected = null;

        this.SelectCharacter(characterId);
        this.visualController.StartInspection(product);
    }

    // DOM and text utilities.

    GetElement(id) {
        return document.getElementById(id);
    }

    BindButton(id, callback) {
        const button = this.GetElement(id);
        if (button) button.onclick = callback;
    }

    EscapeHTML(value) {

        return String(value ?? "").replace(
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

    GetProductTypeName() {

        const types = {
            "Graphics Card": "Tarjeta gráfica",
            "Motherboard": "Placa base",
            "USB Drive": "Memoria USB",
            "Router": "Router"
        };

        return types[this.currentProduct?.type] ||
            this.currentProduct?.type ||
            "Mercancía desconocida";
    }

    GetSideName() {

        return this.visualController.GetCurrentSide() === "front"
            ? "VISTA DELANTERA"
            : "VISTA TRASERA";
    }

    // Character management.

    SelectCharacter(characterId = null) {

        this.currentCharacter =
            this.characterController.SelectCharacter(characterId);
    }

    GetCurrentCharacter() {
        return this.currentCharacter;
    }

    RenderCharacter() {

        if (!this.currentCharacter) return "";

        return `
            <section class="customs-window">

                <div class="customs-window-background">

                    <div class="customs-window-bars"></div>

                    <img id="npc-image"
                         class="npc-image"
                         src="${this.characterPath}${this.currentCharacter.image}"
                         alt="Transportista"
                         draggable="false">

                </div>

                <div class="npc-dialogue">

                    <p id="npc-dialogue-text"
                       aria-live="polite">
                        ${this.EscapeHTML(this.currentCharacter.dialogue)}
                    </p>

                </div>

                <div class="customs-window-counter"></div>

            </section>
        `;
    }

    SetDialogue(message) {

        this.characterController.SetDialogue(message);

        const dialogue = this.GetElement("npc-dialogue-text");

        if (dialogue) dialogue.textContent = message;
    }

    // Update character impatience.

    UpdateCharacterImpatience(seconds) {

        if (
            !this.currentCharacter ||
            !this.canInteract() ||
            this.HasOfferedBribe() ||
            this.stampApplied
        ) return;

        const result =
            this.characterController.UpdateImpatience(seconds);

        if (!result) return;

        this.SetDialogue(result.message);

        const dialogue =
            document.querySelector(".npc-dialogue");

        if (dialogue) {

            dialogue.classList.remove("impatient", "angry");
            dialogue.classList.add(result.mood);
        }
    }

    SetSpecialDialogue(dialogueId) {

        const message =
            this.characterController.GetSpecialDialogue(dialogueId);

        if (message) this.SetDialogue(message);
    }

    GetDecisionReaction(decision) {

        if (!this.currentCharacter) return "";

        if (this.bribeCollected) {

            return this.characterController.GetSpecialDialogue(
                decision === "approve"
                    ? "bribeApproved"
                    : "bribeRejected"
            );
        }

        if (this.bribeAmount > 0) {

            return this.characterController.GetSpecialDialogue(
                "bribeIgnored"
            );
        }

        return this.characterController.GetReaction(decision);
    }

    // Render interactive objects.

    RenderObject(
        id,
        image,
        label,
        className = "",
        expandable = false
    ) {

        return `
            <button id="${id}"
                    type="button"
                    class="desk-object ${className}"
                    title="${label}"
                    aria-label="${label}"
                    ${expandable ? 'aria-expanded="false"' : ""}>

                <img src="${this.objectPath}${image}"
                     alt=""
                     draggable="false">

                <span class="desk-object-label">
                    ${label}
                </span>

            </button>
        `;
    }

    RenderProductObject() {

        const name = this.EscapeHTML(this.GetProductTypeName());

        return `
            <button id="desk-product-button"
                    type="button"
                    class="desk-object desk-merchandise"
                    title="Examinar mercancía"
                    aria-label="Examinar mercancía"
                    aria-expanded="false">

                <img id="desk-product-thumbnail"
                     alt="${name}"
                     draggable="false">

                <span class="desk-object-label">
                    ${name}
                </span>

            </button>
        `;
    }

    // Render the stamp animation layer.

    RenderStampLayer() {

        return `
            <div id="desk-stamp-layer"
                 class="desk-stamp-layer"
                 aria-hidden="true">

                <img id="animated-stamp-image"
                     class="animated-stamp-image hidden"
                     alt=""
                     draggable="false">

                <div id="document-decision-stamp"
                     class="document-decision-stamp hidden">
                </div>

            </div>
        `;
    }

    RenderWorkSurface() {

        return `
            <section class="customs-desk">

                <div class="desk-document-area">

                    ${this.RenderObject(
                        "desk-document-button",
                        "document.svg",
                        "Documento",
                        "desk-document-object",
                        true
                    )}

                    ${this.RenderStampLayer()}

                </div>

                <div class="desk-merchandise-area">

                    ${this.RenderProductObject()}

                </div>

                <div class="desk-tools-area">

                    ${this.RenderObject(
                        "desk-scanner-button",
                        "scanner.svg",
                        "Escáner",
                        "desk-small-object",
                        true
                    )}

                    ${this.RenderObject(
                        "open-rule-book-button",
                        "rulebook.svg",
                        "Reglamento",
                        "desk-small-object"
                    )}

                </div>

                <div id="desk-bribe-area"
                     class="desk-bribe-area hidden">

                    ${this.RenderObject(
                        "desk-money-button",
                        "money.svg",
                        "Recoger dinero",
                        "desk-money-object"
                    )}

                </div>

                <div class="desk-stamps-area">

                    ${this.RenderObject(
                        "approve-button",
                        "approve.svg",
                        "Aprobar",
                        "desk-stamp-object"
                    )}

                    ${this.RenderObject(
                        "reject-button",
                        "reject.svg",
                        "Rechazar",
                        "desk-stamp-object"
                    )}

                </div>

            </section>
        `;
    }

    // Apply the visual decision stamp.

    PlayStampAnimation(decision) {

        if (!this.currentProduct || this.stampApplied) return false;

        if (!["approve", "reject"].includes(decision)) return false;

        const image = this.GetElement("animated-stamp-image");
        const mark = this.GetElement("document-decision-stamp");
        const button = this.GetElement("desk-document-button");
        const layer = this.GetElement("desk-stamp-layer");

        if (!image || !mark || !button || !layer) return false;

        this.stampApplied = true;

        const approved = decision === "approve";

        image.src = this.objectPath +
            (approved ? "approve.svg" : "reject.svg");

        image.className = "animated-stamp-image stamp-strike";

        mark.className = "document-decision-stamp " +
            (approved ? "approved" : "rejected");

        mark.textContent = approved ? "APROBADO" : "RECHAZADO";

        button.classList.add("document-impact");
        layer.classList.add("stamp-active");

        return true;
    }

    // Render expandable inspection panels.

    RenderPanel(id, title, content, className = "") {

        return `
            <section id="${id}"
                     class="desk-popup ${className} hidden"
                     aria-label="${this.EscapeHTML(title)}">

                <div class="desk-popup-header">

                    <h3>${this.EscapeHTML(title)}</h3>

                    <button type="button"
                            class="desk-popup-close"
                            data-close-panel="${id}"
                            aria-label="Cerrar">
                        ×
                    </button>

                </div>

                <div class="desk-popup-content">
                    ${content}
                </div>

            </section>
        `;
    }

    RenderZones() {

        return this.visualController.GetVisibleZones()
            .map((zone, index) => {

                const examined =
                    this.visualController.IsZoneExamined(zone.id);

                return `
                    <button type="button"
                            class="desk-zone ${examined ? "examined" : ""}"
                            data-zone-id="${zone.id}"
                            style="left: ${zone.x}%; top: ${zone.y}%;"
                            title="${this.EscapeHTML(zone.name)}"
                            aria-label="${this.EscapeHTML(zone.name)}"
                            aria-pressed="${examined}">

                        ${examined ? "✓" : index + 1}

                    </button>
                `;

            }).join("");
    }

    RenderObservations() {

        if (this.observations.size === 0) {

            return `
                <p class="desk-observation-empty">
                    Selecciona una zona para examinarla.
                </p>
            `;
        }

        return Array.from(this.observations.values())
            .map(observation => `
                <div class="desk-observation-item">

                    <strong>
                        ${this.EscapeHTML(observation.name)}
                    </strong>

                    <p>
                        ${this.EscapeHTML(observation.observation)}
                    </p>

                </div>
            `).join("");
    }

    RenderProgress() {

        const progress = this.visualController.GetProgress();

        return `
            <div class="desk-progress-header">

                <span>ZONAS EXAMINADAS</span>

                <strong id="desk-progress-value">
                    ${progress.examined} / ${progress.total}
                </strong>

            </div>
        `;
    }

    RenderProductPanel() {

        const content = `

            <div class="desk-product-stage">

                <div id="desk-image-wrapper"
                     class="desk-image-wrapper">

                    <img id="desk-product-image"
                         class="desk-product-image"
                         alt="${this.EscapeHTML(this.GetProductTypeName())}"
                         draggable="false">

                    <div id="desk-zone-layer"
                         class="desk-zone-layer">

                        ${this.RenderZones()}

                    </div>

                </div>

                <div id="desk-side-label"
                     class="desk-side-label">

                    ${this.GetSideName()}

                </div>

            </div>

            <div class="desk-product-actions">

                <button id="desk-rotate-button"
                        type="button"
                        class="desk-tool-button">

                    GIRAR COMPONENTE

                </button>

            </div>

            <div class="desk-inspection-progress">

                ${this.RenderProgress()}

            </div>

            <div class="desk-observation-panel">

                <div id="desk-observations">

                    ${this.RenderObservations()}

                </div>

            </div>

            <span id="desk-product-indicator"
                  class="hidden">
                RECIBIDA
            </span>

            <div id="visual-result"
                 class="tool-result hidden">
            </div>
        `;

        return this.RenderPanel(
            "desk-product-popup",
            this.GetProductTypeName(),
            content,
            "desk-product-popup"
        );
    }

    // Retain document panel compatibility.

    RenderDocumentPanel(product) {

        const fields = [
            ["FABRICANTE", product.declaredManufacturer],
            ["MODELO", product.declaredModel],
            ["NÚMERO DE SERIE", product.declaredSerialNumber],
            [
                "VALOR DECLARADO",
                Number(product.price).toLocaleString("es-ES") + " €"
            ]
        ];

        const content = `
            <div class="desk-document-panel">

                <div class="desk-document-header">

                    <span>
                        AGENCIA INTERNACIONAL
                        DE CONTROL TECNOLÓGICO
                    </span>

                    <h3>DOCUMENTO DE IMPORTACIÓN</h3>

                    <span class="desk-document-code">
                        FORMULARIO A-01
                    </span>

                </div>

                <div class="desk-document-fields">

                    ${fields.map(([label, value]) => `

                        <div class="desk-document-field">

                            <span>${label}</span>

                            <strong>
                                ${this.EscapeHTML(value)}
                            </strong>

                        </div>

                    `).join("")}

                </div>

                <div id="desk-document-stamp"
                     class="desk-document-stamp">

                    PENDIENTE DE VALIDACIÓN

                </div>

                <button id="document-button"
                        type="button"
                        class="btn-primary">

                    VERIFICAR DOCUMENTACIÓN

                </button>

                <div id="document-result"
                     class="tool-result hidden">
                </div>

            </div>
        `;

        return this.RenderPanel(
            "desk-document-popup",
            "DOCUMENTACIÓN",
            content,
            "desk-document-popup"
        );
    }

    RenderScannerPanel() {

        return this.RenderPanel(
            "desk-scanner-popup",
            "ESCÁNER",
            this.scannerViewController.Render(),
            "desk-scanner-popup"
        );
    }

    Render() {

        if (!this.currentProduct) return "";

        return `
            <div id="customs-workspace"
                 class="customs-workspace">

                ${this.RenderCharacter()}
                ${this.RenderWorkSurface()}

                <div class="desk-popup-layer">

                    ${this.RenderProductPanel()}
                    ${this.RenderDocumentPanel(this.currentProduct)}
                    ${this.RenderScannerPanel()}

                </div>

            </div>
        `;
    }

    // Load the product images.

    LoadProductImage() {

        const ids = [
            "desk-product-image",
            "desk-product-thumbnail"
        ];

        ids.forEach(id => {

            const image = this.GetElement(id);

            if (image) {
                this.visualController.LoadCurrentImage(image);
            }
        });
    }

    // Manage expandable panels.

    GetPanelButton(panelId) {

        const buttons = {
            "desk-document-popup": "desk-document-button",
            "desk-product-popup": "desk-product-button",
            "desk-scanner-popup": "desk-scanner-button"
        };

        return this.GetElement(buttons[panelId]);
    }

    OpenPanel(panelId) {

        if (!this.canInteract()) return;

        const panel = this.GetElement(panelId);

        if (!panel) return;

        this.CloseAllPanels();

        panel.classList.remove("hidden");
        this.openPanels.add(panelId);

        const button = this.GetPanelButton(panelId);

        if (button) {

            button.classList.add("active");
            button.setAttribute("aria-expanded", "true");
        }
    }

    ClosePanel(panelId) {

        const panel = this.GetElement(panelId);

        if (!panel) return;

        if (panelId === "desk-scanner-popup") {
            this.scannerViewController.StopScanning();
        }

        panel.classList.add("hidden");
        this.openPanels.delete(panelId);

        const button = this.GetPanelButton(panelId);

        if (button) {

            button.classList.remove("active");
            button.setAttribute("aria-expanded", "false");
        }
    }

    TogglePanel(panelId) {

        if (!this.canInteract()) return;

        if (this.openPanels.has(panelId)) {
            this.ClosePanel(panelId);
        } else {
            this.OpenPanel(panelId);
        }
    }

    CloseAllPanels() {

        Array.from(this.openPanels).forEach(
            panelId => this.ClosePanel(panelId)
        );
    }

    // Configure desk interactions.

    BindEvents() {

        const panelButtons = {
            "desk-document-button": "desk-document-popup",
            "desk-product-button": "desk-product-popup",
            "desk-scanner-button": "desk-scanner-popup"
        };

        Object.entries(panelButtons).forEach(([id, panelId]) => {

            this.BindButton(
                id,
                () => this.TogglePanel(panelId)
            );
        });

        this.BindButton(
            "desk-rotate-button",
            () => this.RotateProduct()
        );

        this.BindButton(
            "desk-money-button",
            () => this.CollectBribe()
        );

        document.querySelectorAll("[data-close-panel]")
            .forEach(button => {

                button.onclick = () => {

                    if (!this.canInteract()) return;

                    this.ClosePanel(button.dataset.closePanel);
                };
            });

        this.LoadProductImage();
        this.BindZoneEvents();
        this.scannerViewController.BindEvents();
    }

    BindZoneEvents() {

        const layer = this.GetElement("desk-zone-layer");

        if (!layer) return;

        layer.querySelectorAll(".desk-zone")
            .forEach(button => {

                button.onclick = () =>
                    this.ExamineZone(button.dataset.zoneId);
            });
    }

    // Rotate and inspect the component.

    RotateProduct() {

        if (!this.currentProduct || !this.canInteract()) return;

        this.visualController.RotateProduct();
        this.soundController?.Play("rotate");

        this.LoadProductImage();

        const label = this.GetElement("desk-side-label");

        if (label) label.textContent = this.GetSideName();

        this.UpdateZones();
    }

    ExamineZone(zoneId) {

        if (!this.currentProduct || !this.canInteract()) return;

        const result = this.visualController.ExamineZone(zoneId);

        if (!result) return;

        this.soundController?.Play("inspection");

        this.observations.set(result.id, result);

        this.UpdateObservations();
        this.UpdateZones();
        this.UpdateProgress();

        if (result.completed) this.CompleteInspection();
    }

    UpdateZones() {

        const layer = this.GetElement("desk-zone-layer");

        if (!layer) return;

        layer.innerHTML = this.RenderZones();
        this.BindZoneEvents();
    }

    UpdateObservations() {

        const container = this.GetElement("desk-observations");

        if (!container) return;

        container.innerHTML = this.RenderObservations();
        container.scrollTop = container.scrollHeight;
    }

    UpdateProgress() {

        const progress = this.visualController.GetProgress();

        const value = this.GetElement("desk-progress-value");

        if (value) {

            value.textContent =
                `${progress.examined} / ${progress.total}`;
        }
    }

    SetDocumentVerified() {

        const stamp = this.GetElement("desk-document-stamp");
        const button = this.GetElement("desk-document-button");

        if (stamp) {

            stamp.textContent = "DOCUMENTACIÓN REVISADA";
            stamp.classList.add("verified");
        }

        if (button) button.classList.add("document-verified");
    }

    CompleteInspection() {

        if (this.reportCompleted || !this.canInteract()) return;

        const result = this.visualController.CompleteInspection();

        if (!result) return;

        this.reportCompleted = true;

        const indicator = this.GetElement("desk-product-indicator");

        if (indicator) indicator.textContent = "EXAMINADA";

        if (typeof this.onComplete === "function") {
            this.onComplete(result);
        }
    }

    // Handle the physical bribe.

    OfferBribe(amount, onCollected = null) {

        if (!this.currentProduct || !this.canInteract()) {
            return false;
        }

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            this.bribeAmount > 0 ||
            this.bribeCollected ||
            typeof onCollected !== "function"
        ) return false;

        const area = this.GetElement("desk-bribe-area");
        const button = this.GetElement("desk-money-button");

        if (!area || !button) return false;

        this.bribeAmount = amount;
        this.onBribeCollected = onCollected;

        area.classList.remove("hidden");

        button.title = `Recoger ${amount} €`;
        button.setAttribute("aria-label", `Recoger ${amount} €`);

        const label = button.querySelector(".desk-object-label");

        if (label) label.textContent = `${amount} €`;

        this.SetDialogue(
            `Le ofrezco ${amount} euros. Deje pasar mi mercancía.`
        );

        return true;
    }

    CollectBribe() {

        if (!this.canInteract()) return;

        if (
            this.bribeCollected ||
            this.bribeAmount <= 0 ||
            typeof this.onBribeCollected !== "function"
        ) return;

        this.bribeCollected = true;

        const amount = this.bribeAmount;
        const area = this.GetElement("desk-bribe-area");

        if (area) area.classList.add("hidden");

        this.soundController?.Play("paper");
        this.SetSpecialDialogue("bribeAccepted");

        const callback = this.onBribeCollected;

        this.onBribeCollected = null;

        callback(amount);
    }

    HasCollectedBribe() {
        return this.bribeCollected;
    }

    HasOfferedBribe() {
        return this.bribeAmount > 0;
    }

    // Reset the desk.

    Reset() {

        this.CloseAllPanels();

        this.currentProduct = null;
        this.currentCharacter = null;
        this.onComplete = null;

        this.characterController.Reset();

        this.observations.clear();
        this.openPanels.clear();

        this.reportCompleted = false;
        this.stampApplied = false;

        this.bribeAmount = 0;
        this.bribeCollected = false;
        this.onBribeCollected = null;
    }

}
