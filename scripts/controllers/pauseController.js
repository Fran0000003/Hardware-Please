
export default class PauseController {

    constructor(game) {
        this.game = game;
        this.isPaused = false;
        this.soundEnabled = this.LoadSoundSettings();

        this.BindKeyboard();
    }

    // Load the saved sound settings.

    LoadSoundSettings() {
        try {
            return localStorage.getItem("hardwarePleaseSound") !== "false";
        } catch {
            return true;
        }
    }

    // Save the current sound settings.

    SaveSoundSettings() {
        try {
            localStorage.setItem(
                "hardwarePleaseSound",
                String(this.soundEnabled)
            );
        } catch (error) {
            console.warn("Sound settings could not be saved:", error);
        }
    }

    // Configure the pause keyboard shortcut.

    BindKeyboard() {
        document.addEventListener("keydown", event => {

            if (event.key !== "Escape" || event.repeat) {
                return;
            }

            if (!this.game.isRunning) return;

            const openDialogs =
                document.querySelectorAll("dialog[open]");

            const hasOtherDialog = Array.from(openDialogs).some(
                dialog => dialog.id !== "pause-menu"
            );

            if (hasOtherDialog) return;

            event.preventDefault();

            this.Toggle();
        });
    }

    // Generate the pause menu interface.

    Render() {
        return `
            <dialog id="pause-menu" class="pause-menu">

                <div class="pause-header">

                    <span>
                        AGENCIA INTERNACIONAL DE CONTROL TECNOLÓGICO
                    </span>

                    <h2>HARDWARE, PLEASE</h2>

                    <p>JORNADA EN PAUSA</p>

                </div>

                <div class="pause-actions">

                    <button id="resume-button"
                            class="btn-primary">
                        REANUDAR PARTIDA
                    </button>

                    <button id="toggle-sound-button">
                        SONIDO: ${this.soundEnabled
                            ? "ACTIVADO"
                            : "DESACTIVADO"}
                    </button>

                    <button id="pause-rule-book-button">
                        REGLAMENTO DE INSPECCIÓN
                    </button>

                    <button id="restart-shift-button">
                        REINICIAR JORNADA
                    </button>

                    <button id="exit-shift-button">
                        VOLVER AL MENÚ PRINCIPAL
                    </button>

                </div>

                <p class="pause-footer">
                    PULSA ESC PARA REANUDAR LA JORNADA
                </p>

            </dialog>
        `;
    }

    // Configure pause menu buttons.

    BindEvents() {
        const modal =
            document.getElementById("pause-menu");

        if (!modal) return;

        document.getElementById("resume-button").onclick =
            () => this.Resume();

        document.getElementById("toggle-sound-button").onclick =
            () => this.ToggleSound();

        document.getElementById("pause-rule-book-button").onclick =
            () => this.OpenRuleBook();

        document.getElementById("restart-shift-button").onclick =
            () => this.Restart();

        document.getElementById("exit-shift-button").onclick =
            () => this.Exit();

        modal.oncancel = event => {
            event.preventDefault();
            this.Resume();
        };

        this.UpdateSoundButton();
    }

    // Check whether the game can be paused.

    CanPause() {
        return this.game.isRunning &&
            !document.querySelector("dialog[open]");
    }

    // Open the pause menu and pause the timer.

    Pause() {
        if (this.isPaused || !this.CanPause()) return;

        const modal =
            document.getElementById("pause-menu");

        if (!modal) return;

        this.BindEvents();

        modal.showModal();

        this.isPaused = true;

        this.game.timerController?.Pause();

        this.game.soundController?.Play("click");
    }

    // Resume the current shift and its timer.

    Resume() {
        const modal =
            document.getElementById("pause-menu");

        const wasPaused = this.isPaused;

        if (modal?.open) {
            modal.close();
        }

        this.isPaused = false;

        if (wasPaused) {
            this.game.timerController?.Resume();

            this.game.soundController?.Play("click");
        }
    }

    // Toggle the pause state.

    Toggle() {
        if (this.isPaused) {
            this.Resume();
        } else {
            this.Pause();
        }
    }

    // Toggle the sound setting.

    ToggleSound() {
        this.soundEnabled = !this.soundEnabled;

        this.game.soundController?.SetEnabled(
            this.soundEnabled
        );

        this.SaveSoundSettings();

        this.UpdateSoundButton();

        if (this.soundEnabled) {
            this.game.soundController?.Play("click");
        }
    }

    // Update the sound button text.

    UpdateSoundButton() {
        const button =
            document.getElementById("toggle-sound-button");

        if (!button) return;

        button.textContent = this.soundEnabled
            ? "SONIDO: ACTIVADO"
            : "SONIDO: DESACTIVADO";
    }

    // Return the sound state.

    IsSoundEnabled() {
        return this.soundEnabled;
    }

    // Return the pause state.

    IsPaused() {
        return this.isPaused;
    }

    // Open the rule book from the pause menu.

    OpenRuleBook() {
        const ruleBook =
            document.getElementById("rule-book");

        if (!ruleBook) return;

        this.game.soundController?.Play("paper");

        this.game.ruleBookController.Open();
    }

    // Restart the current shift.

    Restart() {
        const confirmed = confirm(
            "¿Quieres reiniciar la jornada? " +
            "Perderás todo el progreso actual."
        );

        if (!confirmed) return;

        this.game.timerController?.Stop();

        this.Resume();

        this.game.ShowMainMenu();
        this.game.Start();
    }

    // Exit the current shift.

    Exit() {
        const confirmed = confirm(
            "¿Quieres volver al menú principal? " +
            "Perderás todo el progreso actual."
        );

        if (!confirmed) return;

        this.game.timerController?.Stop();

        this.Resume();

        this.game.ShowMainMenu();
    }

}
