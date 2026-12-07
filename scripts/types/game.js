
import ProductController from "../controllers/productController.js";
import InspectionController from "../controllers/inspectionController.js";
import ShiftController from "../controllers/shiftController.js";
import DocumentController from "../controllers/documentController.js";
import DocumentViewController from "../controllers/documentViewController.js";
import ScannerController from "../controllers/scannerController.js";
import ScannerViewController from "../controllers/scannerViewController.js";
import VisualInspectionController from "../controllers/visualInspectionController.js";
import RuleBookController from "../controllers/ruleBookController.js";
import PauseController from "../controllers/pauseController.js";
import SoundController from "../controllers/soundController.js";
import TimerController from "../controllers/timerController.js";
import DeskViewController from "../controllers/deskViewController.js";
import RecordController from "../controllers/recordController.js";

import Player from "./player.js";

export default class Game {

    constructor() {

        // Main interface.

        this.mainMenu = this.GetElement("main-menu");
        this.instructionsScreen = this.GetElement("instructions-screen");
        this.inspectionScreen = this.GetElement("inspection-screen");
        this.inspectionContent = this.GetElement("inspection-content");

        this.startButton = this.GetElement("start-button");
        this.instructionsButton = this.GetElement("instructions-button");
        this.backButton = this.GetElement("back-button");

        // Main controllers.

        this.productController = new ProductController();
        this.ruleBookController = new RuleBookController();
        this.soundController = new SoundController();
        this.timerController = new TimerController(240);
        this.recordController = new RecordController();

        // Game state.

        this.player = null;
        this.shiftController = null;
        this.inspectionController = null;
        this.currentProduct = null;
        this.isRunning = false;
        this.lastDecisionResult = null;

        // Campaign state.

        this.currentDay = 1;
        this.totalDays = 2;
        this.products = [];

        this.dayProducts = {
            1: [1, 2, 3, 4, 6, 9, 10, 11],
            2: [5, 7, 8, 12, 13, 14, 15, 16]
        };

        this.totalGameplayTime = 0;
        this.dayStartStatistics = null;

        // Personal record state.

        this.recordRegistered = false;
        this.recordResult = null;

        // Timer and transition state.

        this.timerInterval = null;
        this.timeWarningPlayed = false;
        this.timeCriticalPlayed = false;

        this.pendingOutcome = null;
        this.transitionEndTime = null;
        this.transitionDuration = 1500;

        this.characterArrivalTime = 0;

        this.ResetMission();

        // Pause settings.

        this.pauseController = new PauseController(this);

        this.soundController.SetEnabled(
            this.pauseController.IsSoundEnabled()
        );

        this.InitializeTools();
        this.InitializePauseMenu();
        this.InitializeSoundEvents();

        this.ResetInspection();
        this.SetupMenu();
        this.UpdateRecordsDisplay();
    }

    // DOM utilities.

    GetElement(id) {
        return document.getElementById(id);
    }

    SetText(id, value) {

        const element = this.GetElement(id);

        if (element) element.textContent = value;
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

    // Initialize inspection tools.

    InitializeTools() {

        this.documentController = new DocumentController();

        this.documentViewController =
            new DocumentViewController(this.documentController);

        this.scannerController = new ScannerController();

        this.scannerViewController = new ScannerViewController(
            this.scannerController,
            this.soundController,
            () => this.CanInteract(),
            () => this.pauseController.IsPaused()
        );

        this.visualInspectionController =
            new VisualInspectionController();

        this.deskViewController = new DeskViewController(
            this.visualInspectionController,
            this.scannerViewController,
            this.soundController,
            () => this.CanInteract()
        );
    }

    InitializePauseMenu() {

        if (this.GetElement("pause-menu")) return;

        this.inspectionScreen.insertAdjacentHTML(
            "beforeend",
            this.pauseController.Render()
        );

        this.pauseController.BindEvents();
    }

    // Configure centralized sound effects.

    InitializeSoundEvents() {

        document.addEventListener("click", event => {

            const button = event.target.closest("button");

            if (!button || button.disabled) return;

            const excludedButtons = [
                "resume-button",
                "toggle-sound-button",
                "pause-rule-book-button",
                "restart-shift-button",
                "exit-shift-button",
                "approve-button",
                "reject-button",
                "desk-rotate-button",
                "desk-money-button"
            ];

            if (excludedButtons.includes(button.id)) return;
            if (button.classList.contains("desk-zone")) return;

            const sounds = {
                "open-rule-book-button": "paper",
                "desk-document-button": "paper",
                "document-button": "paper",
                "regulation-details-button": "paper"
            };

            this.soundController.Play(
                sounds[button.id] || "click"
            );

        }, true);
    }

    // Reset inspection state.

    ResetInspection() {

        this.documentVerified = false;
        this.scannerCompleted = false;
        this.visualInspectionCompleted = false;
        this.decisionProcessed = false;

        this.documentVerificationResult = null;
        this.scannerResult = null;
        this.visualInspectionResult = null;

        this.pendingOutcome = null;
        this.transitionEndTime = null;

        this.characterArrivalTime =
            this.timerController.GetElapsedTime();
    }

    ResetMission() {

        this.secretNoteDiscovered = false;
        this.bribeOffered = false;
        this.bribeAccepted = false;
        this.bribeAmount = 0;
        this.bribeDecision = null;
    }

    // Configure main menu controls.

    SetupMenu() {

        this.startButton.onclick = () => this.Start();

        this.instructionsButton.onclick =
            () => this.ShowInstructions();

        this.backButton.onclick =
            () => this.ShowMainMenu();

        this.BindButton(
            "reset-records-button",
            () => this.ResetPersonalRecords()
        );
    }

    // Display persistent personal records.

    UpdateRecordsDisplay() {

        const records = this.recordController.GetRecords();

        const values = {

            "record-best-money":
                this.FormatMoney(records.bestMoney),

            "record-best-correct":
                `${records.bestCorrectDecisions} / 16`,

            "record-best-streak":
                `×${records.bestStreak}`,

            "record-best-accuracy":
                this.FormatPercentage(records.bestAccuracy),

            "record-games-played":
                records.gamesPlayed,

            "record-games-won":
                records.gamesWon,

            "record-games-lost":
                records.gamesLost,

            "record-win-rate":
                this.FormatPercentage(records.winRate),

            "record-total-inspections":
                records.totalInspections,

            "record-global-accuracy":
                this.FormatPercentage(records.globalAccuracy),

            "record-best-rank":
                records.bestRank
        };

        Object.entries(values).forEach(([id, value]) => {

            this.SetText(id, value);
        });

        const resetButton =
            this.GetElement("reset-records-button");

        if (resetButton) {

            resetButton.disabled =
                records.gamesPlayed === 0;
        }
    }

    // Reset persistent statistics after confirmation.

    ResetPersonalRecords() {

        if (this.isRunning) return;

        const confirmed = window.confirm(
            "¿Quieres eliminar todos tus récords y estadísticas? " +
            "Esta acción no se puede deshacer."
        );

        if (!confirmed) return;

        const saved = this.recordController.ResetRecords();

        this.UpdateRecordsDisplay();

        this.SetText(
            "records-storage-status",
            saved
                ? "Las estadísticas se han reiniciado correctamente."
                : "No se ha podido guardar el reinicio en el navegador."
        );
    }

    // Register the final campaign result only once.

    RegisterCampaignResult(stats, won) {

        if (this.recordRegistered) {
            return this.recordResult;
        }

        this.recordResult =
            this.recordController.RegisterGame(stats, won);

        if (!this.recordResult) return null;

        this.recordRegistered = true;

        this.UpdateRecordsDisplay();

        this.SetText(
            "records-storage-status",
            this.recordResult.saved
                ? "Los resultados se almacenan localmente en este navegador."
                : "No se han podido guardar los resultados de forma permanente."
        );

        return this.recordResult;
    }

    // Render personal record achievements.

    RenderRecordSummary() {

        const result = this.recordResult;

        if (!result) return "";

        const records = result.records;

        return `
            <div class="summary-section record-summary">

                ${result.newRecord ? `

                    <div class="new-record-header">

                        <span class="new-record-emblem">★</span>

                        <h3>¡NUEVO RÉCORD PERSONAL!</h3>

                        <p>
                            Has superado tus mejores resultados.
                        </p>

                    </div>

                    <div class="record-improvements">

                        ${result.improvements.map(item => `

                            <div class="record-improvement">

                                <span>
                                    ${this.EscapeHTML(item.label)}
                                </span>

                                <div class="record-comparison">

                                    <strong class="record-previous">

                                        ${this.EscapeHTML(
                                            this.recordController
                                                .FormatRecordValue(
                                                    item.key,
                                                    item.previousValue
                                                )
                                        )}

                                    </strong>

                                    <span>→</span>

                                    <strong class="record-new">

                                        ${this.EscapeHTML(
                                            this.recordController
                                                .FormatRecordValue(
                                                    item.key,
                                                    item.newValue
                                                )
                                        )}

                                    </strong>

                                </div>

                            </div>

                        `).join("")}

                    </div>

                ` : `

                    <h3>EXPEDIENTE DEL INSPECTOR</h3>

                    <p>
                        No has superado ningún récord en esta partida.
                        Sigue mejorando tus resultados.
                    </p>

                `}

                <div class="record-career-summary">

                    ${this.RenderSummaryRow(
                        "Partidas jugadas",
                        records.gamesPlayed
                    )}

                    ${this.RenderSummaryRow(
                        "Partidas superadas",
                        records.gamesWon
                    )}

                    ${this.RenderSummaryRow(
                        "Porcentaje de victorias",
                        this.FormatPercentage(records.winRate)
                    )}

                    ${this.RenderSummaryRow(
                        "Mejor racha personal",
                        `×${records.bestStreak}`
                    )}

                </div>

                <p class="record-save-status
                    ${result.saved ? "saved" : "unsaved"}">

                    ${result.saved
                        ? "✓ ESTADÍSTICAS GUARDADAS"
                        : "NO SE HAN PODIDO GUARDAR LAS ESTADÍSTICAS"}

                </p>

            </div>
        `;
    }

    // Start a new campaign.

    async Start() {

        if (this.startButton.disabled || this.isRunning) return;

        this.startButton.disabled = true;

        try {

            this.products =
                await this.productController.LoadProducts();

            if (this.products.length < 16) {

                throw new Error("Not enough products.");
            }

            for (let day = 1; day <= this.totalDays; day++) {

                if (this.GetDayProducts(day).length !== 8) {

                    throw new Error("Invalid product assignment.");
                }
            }

            this.StopTimerLoop();

            this.player = new Player();
            this.currentDay = 1;
            this.totalGameplayTime = 0;

            this.recordRegistered = false;
            this.recordResult = null;

            this.ResetMission();
            this.ResetInspection();

            this.inspectionController =
                new InspectionController(this.player);

            this.InitializeTools();

            this.mainMenu.classList.add("hidden");
            this.instructionsScreen.classList.add("hidden");
            this.inspectionScreen.classList.remove("hidden");

            this.StartDay(1);

        } catch (error) {

            console.error("Error starting game:", error);

            this.ShowMainMenu();

            alert(
                "No se ha podido iniciar la partida. " +
                "Comprueba los archivos del videojuego."
            );

        } finally {

            this.startButton.disabled = false;
        }
    }

    GetDayProducts(day) {

        return (this.dayProducts[day] || [])
            .map(id => this.products.find(
                product => product.id === id
            ))
            .filter(Boolean);
    }

    // Start a working day.

    StartDay(day) {

        if (
            !this.player ||
            this.isRunning ||
            day < 1 ||
            day > this.totalDays
        ) return;

        const products = this.GetDayProducts(day);

        if (products.length !== 8) {

            throw new Error("Invalid daily product assignment.");
        }

        this.StopTimerLoop();
        this.CloseInspectionWindows();

        this.currentDay = day;
        this.currentProduct = null;
        this.lastDecisionResult = null;

        // Synchronize active regulations.

        this.inspectionController.SetDay(day);
        this.ruleBookController.SetDay(day);

        this.timeWarningPlayed = false;
        this.timeCriticalPlayed = false;

        this.ResetInspection();

        this.dayStartStatistics =
            this.player.GetStatistics();

        this.shiftController = new ShiftController(
            products,
            this.player,
            this.inspectionController,
            8
        );

        this.shiftController.StartShift();

        this.isRunning = true;

        this.timerController.Start();

        this.ShowCurrentProduct();
        this.StartTimerLoop();
    }

    // Display the regulation update before day two.

    ShowRegulationNotice() {

        if (
            !this.player ||
            this.isRunning ||
            this.currentDay !== 1 ||
            !this.shiftController?.HasWon()
        ) return;

        this.StopTimerLoop();

        const stats = this.player.GetStatistics();

        this.soundController.Play("paper");

        this.inspectionContent.innerHTML = `

            <section class="regulation-notice">

                <div class="regulation-notice-header">

                    <span class="regulation-classification">
                        COMUNICADO OFICIAL — 002
                    </span>

                    <h2>NUEVA NORMATIVA</h2>

                    <p>
                        AGENCIA INTERNACIONAL
                        DE CONTROL TECNOLÓGICO
                    </p>

                    <span class="regulation-date">
                        EN VIGOR DESDE EL DÍA 02
                    </span>

                </div>

                <div class="regulation-message">

                    <h3>RESTRICCIÓN DE ALMACENAMIENTO USB</h3>

                    <p>
                        Por motivos de seguridad informática,
                        queda prohibida la importación de
                        memorias USB con capacidad superior
                        a <strong>128 GB</strong>.
                    </p>

                    <p>
                        Esta medida será aplicable a partir
                        de la segunda jornada.
                    </p>

                </div>

                <div class="regulation-examples">

                    <div class="regulation-example allowed">

                        <strong>128 GB</strong>

                        <span class="regulation-symbol">✓</span>

                        <span>CAPACIDAD AUTORIZADA</span>

                    </div>

                    <div class="regulation-example forbidden">

                        <strong>256 GB</strong>

                        <span class="regulation-symbol">✕</span>

                        <span>CAPACIDAD PROHIBIDA</span>

                    </div>

                </div>

                <p class="regulation-reminder">

                    Las memorias de 128 GB o menos deberán
                    cumplir igualmente el resto del reglamento.
                    Consulta la norma 13 durante la jornada.

                </p>

                <div class="regulation-player-status">

                    ${this.RenderSummaryCard(
                        "SALDO DISPONIBLE",
                        this.FormatMoney(stats.money)
                    )}

                    ${this.RenderSummaryCard(
                        "ERRORES",
                        `${stats.errors} / ${stats.maxErrors}`
                    )}

                    ${this.RenderSummaryCard(
                        "RACHA ACTUAL",
                        `×${stats.currentStreak}`
                    )}

                </div>

                <div class="regulation-actions">

                    <button id="start-second-day-button"
                            class="btn-primary">

                        INICIAR JORNADA 02

                    </button>

                    <p>
                        El cronómetro comenzará al iniciar
                        la jornada.
                    </p>

                </div>

            </section>
        `;

        this.BindButton(
            "start-second-day-button",
            () => this.StartDay(2)
        );

        this.inspectionScreen.scrollIntoView({
            behavior: "instant",
            block: "start"
        });
    }

    // Countdown management.

    StartTimerLoop() {

        this.StopTimerLoop();

        if (!this.isRunning) return;

        this.timerInterval = window.setInterval(
            () => this.UpdateTimer(),
            100
        );

        this.UpdateTimer();
    }

    StopTimerLoop() {

        if (this.timerInterval !== null) {

            window.clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    GetTimerStatusMessage(status) {

        if (this.pauseController.IsPaused()) return "PAUSA";

        const messages = {
            normal: "TIEMPO RESTANTE",
            warning: "TIEMPO REDUCIDO",
            critical: "TIEMPO CRÍTICO",
            expired: "TIEMPO AGOTADO"
        };

        return messages[status] || messages.normal;
    }

    // Render the game HUD.

    RenderHUD() {

        const stats = this.player.GetStatistics();
        const progress = this.shiftController.GetProgress();
        const timer = this.timerController.GetStatistics();

        return `
            <div class="inspection-header game-hud">

                <div class="hud-item">

                    <span>
                        DÍA ${String(this.currentDay).padStart(2, "0")}
                    </span>

                    <strong id="player-inspections">
                        ${Math.min(progress.current + 1, progress.total)}
                        / ${progress.total}
                    </strong>

                </div>

                <div id="shift-timer"
                     class="hud-item hud-timer ${timer.timeStatus}">

                    <span id="timer-status">
                        ${this.GetTimerStatusMessage(timer.timeStatus)}
                    </span>

                    <strong id="timer-value" class="timer-value">
                        ${timer.formattedRemainingTime}
                    </strong>

                </div>

                <div class="hud-item">

                    <span>SALDO</span>

                    <strong id="player-money">
                        ${this.FormatMoney(stats.money)}
                    </strong>

                </div>

                <div class="hud-item">

                    <span>ERRORES</span>

                    <strong id="player-errors">
                        ${stats.errors} / ${stats.maxErrors}
                    </strong>

                </div>

                ${this.RenderStreakHUD(stats)}

            </div>
        `;
    }

    RenderStreakHUD(stats) {

        return `
            <div id="streak-hud"
                 class="hud-item hud-streak
                 ${stats.currentStreak > 0 ? "active" : ""}">

                <span>RACHA</span>

                <strong id="player-streak">
                    ×${stats.currentStreak}
                </strong>

                <div id="streak-progress"
                     class="streak-progress">

                    ${this.RenderStreakSegments(stats)}

                </div>

            </div>
        `;
    }

    RenderStreakSegments(stats) {

        const progress =
            stats.currentStreak % stats.streakTarget;

        return Array.from(
            { length: stats.streakTarget },
            (_, index) => `
                <span class="streak-segment
                    ${index < progress ? "filled" : ""}">
                </span>
            `
        ).join("");
    }

    // Render the active regulation reminder.

    RenderRegulationReminder() {

        if (!this.ruleBookController.HasNewRegulations()) {
            return "";
        }

        return `
            <div class="active-regulation">

                <span>
                    NORMATIVA 5.1 — USB: MÁXIMO 128 GB
                </span>

                <button id="regulation-details-button"
                        type="button">

                    CONSULTAR

                </button>

            </div>
        `;
    }

    // Update the countdown interface.

    UpdateTimer() {

        if (!this.isRunning) return;

        const timer = this.timerController.GetStatistics();
        const container = this.GetElement("shift-timer");

        if (container) {

            container.classList.remove(
                "normal", "warning", "critical", "expired"
            );

            container.classList.add(timer.timeStatus);

            container.classList.toggle(
                "paused",
                this.pauseController.IsPaused()
            );
        }

        this.SetText("timer-value", timer.formattedRemainingTime);

        this.SetText(
            "timer-status",
            this.GetTimerStatusMessage(timer.timeStatus)
        );

        if (this.pauseController.IsPaused()) {

            this.scannerViewController.StopScanning();
            this.UpdateDecisionButtons();

            return;
        }

        if (this.pendingOutcome) {

            if (!this.pendingOutcome.completed && timer.expired) {

                this.HandleTimeout();
                return;
            }

            this.UpdateTransition();

            return;
        }

        if (timer.expired) {

            this.HandleTimeout();
            return;
        }

        this.PlayTimerWarnings(timer.remainingSeconds);
        this.UpdateCharacterImpatience();
        this.UpdateDecisionButtons();
    }

    // Update character waiting time.

    UpdateCharacterImpatience() {

        if (!this.CanInteract()) return;

        const elapsedTime =
            this.timerController.GetElapsedTime();

        const waitingSeconds = Math.max(
            0,
            (elapsedTime - this.characterArrivalTime) / 1000
        );

        this.deskViewController.UpdateCharacterImpatience(
            waitingSeconds
        );
    }

    // Play countdown warnings.

    PlayTimerWarnings(seconds) {

        if (
            seconds <= 30 &&
            seconds > 0 &&
            !this.timeCriticalPlayed
        ) {

            this.timeCriticalPlayed = true;
            this.timeWarningPlayed = true;

            this.soundController.Play("timeCritical");

        } else if (
            seconds <= 60 &&
            seconds > 30 &&
            !this.timeWarningPlayed
        ) {

            this.timeWarningPlayed = true;

            this.soundController.Play("timeWarning");
        }
    }

    HandleTimeout() {

        if (!this.isRunning) return;

        if (this.pendingOutcome?.completed) {

            this.ShowShiftSummary();
            return;
        }

        if (!this.shiftController.EndByTimeout()) return;

        this.decisionProcessed = true;
        this.pendingOutcome = null;
        this.transitionEndTime = null;

        this.ShowShiftSummary();
    }

    // Validate player interaction.

    CanInteract() {

        return this.isRunning &&
            this.currentProduct !== null &&
            !this.decisionProcessed &&
            !this.pauseController.IsPaused() &&
            !this.timerController.HasExpired();
    }

    CreateInspectionCallback(callback) {

        const player = this.player;
        const product = this.currentProduct;

        return result => {

            if (
                !this.CanInteract() ||
                this.player !== player ||
                this.currentProduct !== product
            ) return;

            callback(result);
        };
    }

    // Check special story encounters.

    IsSpecialEncounter(product) {

        return this.currentDay === 2 &&
            product?.id === 8 &&
            !this.bribeOffered;
    }

    // Display the next product.

    ShowCurrentProduct() {

        if (!this.isRunning) return;
        if (this.pauseController.IsPaused()) return;

        if (this.timerController.HasExpired()) {

            this.HandleTimeout();
            return;
        }

        const product =
            this.shiftController.GetCurrentProduct();

        if (!product) {

            this.ShowShiftSummary();
            return;
        }

        this.currentProduct = product;

        this.ResetInspection();

        this.documentController.StartVerification(product);

        this.scannerViewController.Start(
            product,
            this.CreateInspectionCallback(
                result => this.CompleteScannerInspection(result)
            )
        );

        const characterId =
            this.IsSpecialEncounter(product)
                ? "informant"
                : null;

        this.deskViewController.Start(
            product,
            this.CreateInspectionCallback(
                result => this.CompleteVisualInspection(result)
            ),
            characterId
        );

        this.inspectionContent.innerHTML = `

            ${this.RenderHUD()}

            ${this.RenderRegulationReminder()}

            <div id="decision-feedback">

                ${this.RenderDecisionNotification()}

            </div>

            ${this.deskViewController.Render()}

            <p class="pause-footer">
                ESC — PAUSAR JORNADA
            </p>

            ${this.ruleBookController.Render()}
            ${this.documentViewController.Render()}

        `;

        this.BindInspectionEvents();
        this.deskViewController.BindEvents();

        // Open document verification directly.

        this.BindButton("desk-document-button", () => {

            if (!this.CanInteract()) return;

            this.scannerViewController.StopScanning();
            this.deskViewController.CloseAllPanels();

            if (this.documentVerified) {

                this.documentViewController.Open(
                    this.currentProduct
                );

            } else {

                this.VerifyCurrentDocuments();
            }
        });

        this.CheckStoryEvent();
        this.UpdateDecisionButtons();
    }

    // Activate the special bribery encounter.

    CheckStoryEvent() {

        if (!this.IsSpecialEncounter(this.currentProduct)) return;

        const offered = this.deskViewController.OfferBribe(
            300,
            this.CreateInspectionCallback(
                amount => this.AcceptBribe(amount)
            )
        );

        if (!offered) return;

        this.bribeOffered = true;

        const dialogue = this.secretNoteDiscovered
            ? "Aurora, inspector. Tal como prometimos. " +
              "Estos 300 euros son suyos si deja pasar mi mercancía."
            : "Podríamos llegar a un acuerdo. " +
              "Le ofrezco 300 euros si deja pasar mi mercancía.";

        this.deskViewController.SetDialogue(dialogue);
    }

    AcceptBribe(amount) {

        if (!this.CanInteract() || this.bribeAccepted) return;

        if (
            !this.bribeOffered ||
            !Number.isFinite(amount) ||
            amount !== 300
        ) return;

        if (!this.player.RegisterBribe(amount)) return;

        this.bribeAccepted = true;
        this.bribeAmount = amount;

        this.UpdatePlayerStatistics();

        console.log("Bribe accepted:", amount);
    }

    // Render decision feedback and streak rewards.

    RenderDecisionNotification(animate = false) {

        const result = this.lastDecisionResult;

        if (!result) return "";

        const status =
            result.correct ? "correct" : "incorrect";

        const streakBonus = result.streakBonus || 0;

        const balance =
            result.reward + streakBonus - result.penalty;

        return `
            <div class="decision-notification ${status}
                ${streakBonus > 0 ? "streak-notification" : ""}
                ${animate ? "notification-enter" : ""}"
                role="status">

                <div class="notification-header">

                    <strong>
                        ${result.correct
                            ? "✓ DECISIÓN CORRECTA"
                            : "✕ DECISIÓN INCORRECTA"}
                    </strong>

                    <strong class="notification-amount">
                        ${this.FormatMoney(balance, true)}
                    </strong>

                </div>

                <p>${this.EscapeHTML(result.message)}</p>

                ${streakBonus > 0 ? `

                    <div class="streak-bonus-banner">

                        <strong>
                            ¡RACHA DE ${result.currentStreak} ACIERTOS!
                        </strong>

                        <span>+${streakBonus} € EXTRA</span>

                    </div>

                ` : ""}

            </div>
        `;
    }

    UpdateDecisionNotification() {

        const container = this.GetElement("decision-feedback");

        if (container) {

            container.innerHTML =
                this.RenderDecisionNotification(true);
        }
    }

    // Open the active regulation book.

    OpenRuleBook() {

        if (!this.CanInteract()) return;

        this.scannerViewController.StopScanning();
        this.ruleBookController.Open();
    }

    // Configure inspection controls.

    BindInspectionEvents() {

        this.BindButton(
            "open-rule-book-button",
            () => this.OpenRuleBook()
        );

        this.BindButton(
            "regulation-details-button",
            () => this.OpenRuleBook()
        );

        this.BindRuleBookEvents();

        this.BindButton(
            "document-button",
            () => this.VerifyCurrentDocuments()
        );

        this.BindButton(
            "approve-button",
            () => this.ProcessDecision("approve")
        );

        this.BindButton(
            "reject-button",
            () => this.ProcessDecision("reject")
        );
    }

    BindRuleBookEvents() {

        this.BindButton(
            "close-rule-book-button",
            () => this.ruleBookController.Close()
        );
    }

    // Update the player HUD.

    UpdatePlayerStatistics() {

        if (!this.player || !this.shiftController) return;

        const stats = this.player.GetStatistics();
        const progress = this.shiftController.GetProgress();

        this.SetText(
            "player-money",
            this.FormatMoney(stats.money)
        );

        this.SetText(
            "player-errors",
            `${stats.errors} / ${stats.maxErrors}`
        );

        const position = this.decisionProcessed
            ? progress.current
            : progress.current + 1;

        this.SetText(
            "player-inspections",
            `${Math.min(position, progress.total)} / ${progress.total}`
        );

        this.UpdateStreakHUD(stats);
    }

    UpdateStreakHUD(stats) {

        this.SetText(
            "player-streak",
            `×${stats.currentStreak}`
        );

        const hud = this.GetElement("streak-hud");

        if (hud) {

            hud.classList.toggle(
                "active",
                stats.currentStreak > 0
            );
        }

        const progress = this.GetElement("streak-progress");

        if (progress) {

            progress.innerHTML =
                this.RenderStreakSegments(stats);
        }
    }

    // Open document verification.

    VerifyCurrentDocuments() {

        if (!this.CanInteract() || this.documentVerified) return;

        this.scannerViewController.StopScanning();

        this.documentViewController.Open(
            this.currentProduct,
            this.CreateInspectionCallback(
                result => this.CompleteDocumentVerification(result)
            )
        );
    }

    // Display a tool report.

    ShowToolResult(id, title, content) {

        const container = this.GetElement(id);

        if (!container) return;

        container.innerHTML = `
            <h4>${this.EscapeHTML(title)}</h4>
            ${content}
        `;

        container.classList.remove("hidden");
    }

    // Register document verification.

    CompleteDocumentVerification(result) {

        if (
            !result ||
            !this.CanInteract() ||
            this.documentVerified
        ) return;

        this.documentVerified = true;
        this.documentVerificationResult = result;

        this.player.RegisterDocumentVerification(result);
        this.soundController.Play("paper");

        const fields = {
            manufacturer: "Fabricante",
            model: "Modelo",
            serialNumber: "Número de serie"
        };

        const report = Object.entries(fields)
            .map(([key, label]) => `
                <p>
                    <strong>${label}:</strong>
                    ${result.playerAnswers[key] === "match"
                        ? "COINCIDE"
                        : "DISCREPANCIA"}
                </p>
            `).join("");

        this.ShowToolResult(
            "document-result",
            "DOCUMENTACIÓN REVISADA",
            `
                ${report}
                <p>
                    Discrepancias registradas:
                    ${result.reportedDiscrepancies}
                </p>
            `
        );

        const button = this.GetElement("document-button");

        if (button) {

            button.textContent = "DOCUMENTACIÓN VERIFICADA";
            button.disabled = true;
        }

        this.deskViewController.SetDocumentVerified();
        this.UpdateDecisionButtons();
    }

    // Register the secret note.

    RegisterSecretNote() {

        if (!this.scannerController.HasDetectedNote()) return;
        if (this.secretNoteDiscovered) return;

        this.secretNoteDiscovered = true;

        console.log("Operation Aurora: secret note discovered.");
    }

    // Register completed manual scanning.

    CompleteScannerInspection(result) {

        if (
            !result ||
            !this.CanInteract() ||
            this.scannerCompleted
        ) return;

        this.scannerCompleted = true;
        this.scannerResult = result;

        this.soundController.Play("scanComplete");

        this.RegisterSecretNote();

        const detectedItems = result.detectedItems || [];

        this.ShowToolResult(
            "scanner-result",
            "INFORME DE ESCANEO",
            `
                <p>
                    Superficie escaneada:
                    <strong>${result.percentage}%</strong>
                </p>

                <p>
                    Material prohibido:
                    <strong>
                        ${result.hasContraband
                            ? "Detectado"
                            : "No detectado"}
                    </strong>
                </p>

                <p>
                    Nota secreta:
                    <strong>
                        ${result.hasNote
                            ? "Detectada"
                            : "No detectada"}
                    </strong>
                </p>

                <p>
                    Objetos encontrados:
                    <strong>${detectedItems.length}</strong>
                </p>
            `
        );

        this.UpdateDecisionButtons();
    }

    // Register completed visual inspection.

    CompleteVisualInspection(result) {

        if (
            !result ||
            !this.CanInteract() ||
            this.visualInspectionCompleted
        ) return;

        this.visualInspectionCompleted = true;
        this.visualInspectionResult = result;

        this.soundController.Play("scanComplete");

        this.ShowToolResult(
            "visual-result",
            "EXAMEN VISUAL COMPLETADO",
            `
                <p>${this.EscapeHTML(result.description)}</p>
                <p>${this.EscapeHTML(result.clue)}</p>
            `
        );

        this.UpdateDecisionButtons();
    }

    // Validate decision availability.

    CanDecide() {

        return this.CanInteract() &&
            !document.querySelector("dialog[open]");
    }

    GetCompletedTools() {

        return Number(this.documentVerified) +
            Number(this.scannerCompleted) +
            Number(this.visualInspectionCompleted);
    }

    UpdateDecisionButtons() {

        const canDecide = this.CanDecide();

        ["approve-button", "reject-button"].forEach(id => {

            const button = this.GetElement(id);

            if (button) button.disabled = !canDecide;
        });
    }

    // Process a decision.

    ProcessDecision(decision) {

        if (!this.isRunning) return;

        if (!this.CanDecide()) {

            if (this.timerController.HasExpired()) {
                this.HandleTimeout();
            }

            return;
        }

        if (!["approve", "reject"].includes(decision)) return;

        this.scannerViewController.StopScanning();
        this.RegisterSecretNote();

        const outcome =
            this.shiftController.ProcessDecision(decision);

        if (!outcome) return;

        this.decisionProcessed = true;
        this.lastDecisionResult = outcome.result;

        if (this.deskViewController.HasOfferedBribe()) {

            this.bribeDecision = decision;
        }

        this.deskViewController.CloseAllPanels();

        const reaction =
            this.deskViewController.GetDecisionReaction(decision);

        if (reaction) {

            this.deskViewController.SetDialogue(reaction);
        }

        this.deskViewController.PlayStampAnimation(decision);

        this.soundController.Play(decision);

        this.soundController.Play(
            outcome.result.correct
                ? "correct"
                : "incorrect"
        );

        this.UpdatePlayerStatistics();
        this.UpdateDecisionNotification();
        this.UpdateDecisionButtons();

        if (outcome.result.streakBonus > 0) {

            this.GetElement("streak-hud")
                ?.classList.add("streak-achieved");
        }

        document.querySelectorAll("#customs-workspace button")
            .forEach(button => button.disabled = true);

        const regulationButton =
            this.GetElement("regulation-details-button");

        if (regulationButton) {
            regulationButton.disabled = true;
        }

        this.pendingOutcome = outcome;

        this.transitionEndTime =
            this.timerController.GetElapsedTime() +
            this.transitionDuration;
    }

    // Advance to the next character.

    UpdateTransition() {

        if (!this.pendingOutcome || !this.isRunning) return;
        if (this.pauseController.IsPaused()) return;

        if (
            this.timerController.GetElapsedTime() <
            this.transitionEndTime
        ) return;

        const outcome = this.pendingOutcome;

        this.pendingOutcome = null;
        this.transitionEndTime = null;

        if (this.player.HasLost() || outcome.completed) {

            this.ShowShiftSummary();
            return;
        }

        this.CloseInspectionWindows();
        this.ShowCurrentProduct();
    }

    // Formatting utilities.

    FormatMoney(amount, signed = false) {

        const prefix = signed && amount > 0 ? "+" : "";

        return `${prefix}${Number(amount).toLocaleString("es-ES")} €`;
    }

    FormatPercentage(value) {

        return `${Number(value).toLocaleString("es-ES", {
            maximumFractionDigits: 1
        })} %`;
    }

    FormatDuration(milliseconds) {

        const seconds = Math.floor(milliseconds / 1000);

        return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:` +
            `${String(seconds % 60).padStart(2, "0")}`;
    }

    // Summary interface utilities.

    RenderSummaryRow(label, value, className = "") {

        return `
            <div class="summary-row">

                <span>${label}</span>

                <strong class="${className}">
                    ${value}
                </strong>

            </div>
        `;
    }

    RenderSummaryCard(label, value, className = "") {

        return `
            <div class="summary-stat-card ${className}">

                <span>${label}</span>
                <strong>${value}</strong>

            </div>
        `;
    }

    GetRankClass(rank) {

        const ranks = {
            "Inspector de élite": "elite",
            "Inspector experto": "expert",
            "Inspector competente": "competent",
            "Inspector en formación": "training",
            "Inspector deficiente": "deficient"
        };

        return ranks[rank] || "";
    }

    GetRankDescription(rank) {

        const descriptions = {
            "Inspector de élite":
                "Todas tus decisiones han sido correctas.",

            "Inspector experto":
                "Excelente capacidad de inspección.",

            "Inspector competente":
                "Buen rendimiento general.",

            "Inspector en formación":
                "Debes prestar más atención al reglamento.",

            "Inspector deficiente":
                "Necesitas mejorar tus procedimientos."
        };

        return descriptions[rank] ||
            "No hay suficientes inspecciones para evaluar tu rendimiento.";
    }

    // Render streak statistics.

    RenderStreakSummary(stats) {

        return `
            <div class="summary-section streak-summary">

                <h3>RACHAS DE ACIERTOS</h3>

                ${this.RenderSummaryRow(
                    "Mejor racha acumulada",
                    `${stats.bestStreak} aciertos`
                )}

                ${this.RenderSummaryRow(
                    "Racha actual",
                    `${stats.currentStreak} aciertos`
                )}

                ${this.RenderSummaryRow(
                    "Bonificaciones obtenidas",
                    stats.streakBonuses
                )}

                ${this.RenderSummaryRow(
                    "Ingresos por rachas",
                    this.FormatMoney(stats.totalStreakRewards, true),
                    "summary-positive"
                )}

            </div>
        `;
    }

    // Render the secondary mission report.

    RenderMissionSummary() {

        if (!this.secretNoteDiscovered && !this.bribeOffered) {
            return "";
        }

        const stats = this.player.GetStatistics();

        const missionStatus = this.bribeOffered
            ? this.bribeAccepted
                ? "Soborno aceptado"
                : "Soborno ignorado"
            : "Contacto no localizado";

        const decisionNames = {
            approve: "Mercancía aprobada",
            reject: "Mercancía rechazada"
        };

        return `
            <div class="summary-section">

                <h3>OPERACIÓN AURORA</h3>

                ${this.RenderSummaryRow(
                    "Nota secreta",
                    this.secretNoteDiscovered
                        ? "Encontrada"
                        : "No encontrada"
                )}

                ${this.RenderSummaryRow(
                    "Encuentro especial",
                    missionStatus
                )}

                ${this.RenderSummaryRow(
                    "Dinero recibido",
                    this.FormatMoney(stats.totalBribeMoney, true)
                )}

                ${this.RenderSummaryRow(
                    "Decisión final",
                    decisionNames[this.bribeDecision] || "Sin decisión"
                )}

            </div>
        `;
    }

    // Display the daily or final campaign report.

    ShowShiftSummary() {

        if (!this.isRunning) return;

        this.RegisterSecretNote();

        this.isRunning = false;
        this.decisionProcessed = true;
        this.pendingOutcome = null;
        this.transitionEndTime = null;

        this.StopTimerLoop();
        this.timerController.Stop();

        const timer = this.timerController.GetStatistics();

        this.totalGameplayTime += timer.elapsedMilliseconds;

        this.CloseInspectionWindows();

        this.inspectionScreen.querySelectorAll("dialog[open]")
            .forEach(dialog => dialog.close());

        this.currentProduct = null;

        const stats = this.player.GetStatistics();
        const progress = this.shiftController.GetProgress();

        const won = this.shiftController.HasWon();
        const endReason = this.shiftController.GetEndReason();

        const campaignCompleted =
            won && this.currentDay === this.totalDays;

        const canContinue =
            won && this.currentDay < this.totalDays;

        const finalReport = !canContinue;

        // Register records only when the campaign ends.

        if (finalReport) {

            this.RegisterCampaignResult(
                stats,
                campaignCompleted
            );
        }

        const profitClass = stats.profit >= 0
            ? "summary-positive"
            : "summary-negative";

        this.soundController.Play(
            endReason === "timeout"
                ? "timeExpired"
                : won ? "victory" : "defeat"
        );

        const dailyCorrect =
            stats.correctDecisions -
            this.dayStartStatistics.correctDecisions;

        const dailyIncorrect =
            stats.incorrectDecisions -
            this.dayStartStatistics.incorrectDecisions;

        const title = finalReport
            ? "INFORME FINAL DE PARTIDA"
            : `INFORME DE JORNADA — DÍA ${this.currentDay}`;

        const status = campaignCompleted
            ? "PARTIDA SUPERADA"
            : won
                ? "JORNADA SUPERADA"
                : "PARTIDA NO SUPERADA";

        this.inspectionContent.innerHTML = `

            <div class="shift-summary">

                <div class="summary-header">

                    <span>CONTROL TECNOLÓGICO</span>

                    <h2>${title}</h2>

                    <div class="summary-status ${won
                        ? "victory"
                        : "defeat"}">

                        ${status}

                    </div>

                    <p>
                        ${this.EscapeHTML(
                            this.shiftController.GetEndReasonMessage()
                        )}
                    </p>

                    ${canContinue ? `
                        <p>
                            Tu saldo, tus errores y tu racha de
                            aciertos se conservarán durante
                            la siguiente jornada.
                        </p>

                        <div class="summary-regulation-alert">

                            NUEVO COMUNICADO OFICIAL DISPONIBLE

                        </div>
                    ` : ""}

                </div>

                <div class="summary-statistics">

                    ${this.RenderSummaryCard(
                        "SALDO ACTUAL",
                        this.FormatMoney(stats.money)
                    )}

                    ${this.RenderSummaryCard(
                        "MERCANCÍAS",
                        finalReport
                            ? `${stats.inspectedProducts} / 16`
                            : `${progress.processed} / ${progress.total}`
                    )}

                    ${this.RenderSummaryCard(
                        "ACIERTOS",
                        finalReport
                            ? stats.correctDecisions
                            : dailyCorrect,
                        "correct"
                    )}

                    ${this.RenderSummaryCard(
                        "ERRORES",
                        finalReport
                            ? stats.incorrectDecisions
                            : dailyIncorrect,
                        "incorrect"
                    )}

                </div>

                ${finalReport ? this.RenderRecordSummary() : ""}

                <div class="summary-section">

                    <h3>PRECISIÓN DEL INSPECTOR</h3>

                    <div class="summary-accuracy-header">

                        <span>PORCENTAJE DE ACIERTOS ACUMULADO</span>

                        <strong>
                            ${this.FormatPercentage(stats.accuracy)}
                        </strong>

                    </div>

                    <div class="summary-accuracy-bar">

                        <div class="summary-accuracy-fill"
                             style="width: ${stats.accuracy}%">
                        </div>

                    </div>

                </div>

                <div class="summary-section">

                    <h3>BALANCE ECONÓMICO</h3>

                    ${this.RenderSummaryRow(
                        "Saldo inicial",
                        this.FormatMoney(stats.initialMoney)
                    )}

                    ${this.RenderSummaryRow(
                        "Recompensas por inspección",
                        this.FormatMoney(stats.totalRewards, true),
                        "summary-positive"
                    )}

                    ${this.RenderSummaryRow(
                        "Bonificaciones por rachas",
                        this.FormatMoney(stats.totalStreakRewards, true),
                        "summary-positive"
                    )}

                    ${this.RenderSummaryRow(
                        "Penalizaciones",
                        this.FormatMoney(-stats.totalPenalties),
                        "summary-negative"
                    )}

                    ${stats.acceptedBribes > 0
                        ? this.RenderSummaryRow(
                            "Sobornos",
                            this.FormatMoney(stats.totalBribeMoney, true),
                            "summary-positive"
                        )
                        : ""}

                    ${this.RenderSummaryRow(
                        "Beneficio neto",
                        this.FormatMoney(stats.profit, true),
                        profitClass
                    )}

                </div>

                ${this.RenderStreakSummary(stats)}

                <div class="summary-section">

                    <h3>RENDIMIENTO PROFESIONAL</h3>

                    ${this.RenderSummaryRow(
                        "Mercancías aprobadas",
                        stats.approvedProducts
                    )}

                    ${this.RenderSummaryRow(
                        "Mercancías rechazadas",
                        stats.rejectedProducts
                    )}

                    ${this.RenderSummaryRow(
                        "Mercancías pendientes",
                        finalReport
                            ? 16 - stats.inspectedProducts
                            : progress.pending
                    )}

                    ${this.RenderSummaryRow(
                        "Precisión documental",
                        stats.totalDocumentAnswers > 0
                            ? this.FormatPercentage(stats.documentAccuracy)
                            : "Sin comprobar"
                    )}

                    ${this.RenderSummaryRow(
                        "Errores acumulados",
                        `${stats.errors} / ${stats.maxErrors}`
                    )}

                    ${this.RenderSummaryRow(
                        "Normativa aplicada",
                        this.ruleBookController.GetVersion()
                    )}

                    ${this.RenderSummaryRow(
                        "Tiempo restante de la jornada",
                        timer.formattedRemainingTime
                    )}

                    <div class="summary-duration">

                        <span>TIEMPO TOTAL DE PARTIDA</span>

                        <strong>
                            ${this.FormatDuration(this.totalGameplayTime)}
                        </strong>

                    </div>

                </div>

                ${finalReport ? this.RenderMissionSummary() : ""}

                <div class="summary-rank ${this.GetRankClass(stats.rank)}">

                    <span class="summary-rank-label">
                        CALIFICACIÓN PROFESIONAL
                    </span>

                    <h3>${this.EscapeHTML(stats.rank)}</h3>

                    <p>${this.GetRankDescription(stats.rank)}</p>

                </div>

                ${this.RenderDecisionNotification()}

                <div class="summary-actions">

                    <button id="new-shift-button"
                            class="btn-primary">

                        ${canContinue
                            ? "LEER COMUNICADO OFICIAL"
                            : "NUEVA PARTIDA"}

                    </button>

                    <button id="menu-button"
                            class="btn-secondary">

                        VOLVER AL MENÚ

                    </button>

                </div>

            </div>
        `;

        this.BindButton("new-shift-button", () => {

            if (canContinue) {

                this.ShowRegulationNotice();

            } else {

                this.ShowMainMenu();
                this.Start();
            }
        });

        this.BindButton(
            "menu-button",
            () => this.ShowMainMenu()
        );

        console.log("Campaign statistics:", stats);

        console.log(
            "Total gameplay time:",
            this.FormatDuration(this.totalGameplayTime)
        );

        console.log(
            "Minimum gameplay duration reached:",
            this.totalGameplayTime >= 180000
        );

        console.log(
            "Secret note discovered:",
            this.secretNoteDiscovered
        );

        console.log("Accepted bribes:", stats.acceptedBribes);
        console.log("Best streak:", stats.bestStreak);
        console.log("Streak rewards:", stats.totalStreakRewards);

        if (finalReport) {

            console.log(
                "Personal records:",
                this.recordController.GetRecords()
            );
        }

        this.inspectionScreen.scrollIntoView({
            behavior: "instant",
            block: "start"
        });
    }

    // Translate product types.

    GetProductTypeName(type) {

        const types = {
            "Graphics Card": "Tarjeta gráfica",
            "Motherboard": "Placa base",
            "USB Drive": "Memoria USB",
            "Router": "Router"
        };

        return types[type] || type;
    }

    // Main menu and window management.

    ShowInstructions() {

        this.mainMenu.classList.add("hidden");
        this.instructionsScreen.classList.remove("hidden");
        this.inspectionScreen.classList.add("hidden");

        this.instructionsScreen.scrollIntoView({
            behavior: "instant",
            block: "start"
        });
    }

    CloseInspectionWindows() {

        this.scannerViewController?.Close();
        this.deskViewController?.Reset();
        this.documentViewController?.Close();
        this.ruleBookController.Close();
        this.pauseController.Resume();
    }

    ShowMainMenu() {

        this.isRunning = false;

        this.StopTimerLoop();

        if (this.timerController.isRunning) {

            this.timerController.Stop();
        }

        this.CloseInspectionWindows();

        this.currentProduct = null;
        this.lastDecisionResult = null;

        this.timeWarningPlayed = false;
        this.timeCriticalPlayed = false;

        this.currentDay = 1;
        this.totalGameplayTime = 0;

        this.ruleBookController.SetDay(1);
        this.inspectionController?.SetDay(1);

        this.ResetMission();
        this.ResetInspection();

        this.instructionsScreen.classList.add("hidden");
        this.inspectionScreen.classList.add("hidden");
        this.mainMenu.classList.remove("hidden");

        this.UpdateRecordsDisplay();

        this.mainMenu.scrollIntoView({
            behavior: "instant",
            block: "start"
        });
    }

}
