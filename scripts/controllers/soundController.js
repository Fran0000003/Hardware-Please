
export default class SoundController {

    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.enabled = true;
        this.volume = 0.35;
    }

    // Initialize the audio system.

    Initialize() {
        if (!this.audioContext) {
            const AudioContext =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContext) return false;

            this.audioContext = new AudioContext();

            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value =
                this.enabled ? this.volume : 0;

            this.masterGain.connect(
                this.audioContext.destination
            );
        }

        if (this.audioContext.state === "suspended") {
            this.audioContext.resume().catch(error => {
                console.warn("Audio initialization failed:", error);
            });
        }

        return true;
    }

    // Enable or disable sound effects.

    SetEnabled(enabled) {
        this.enabled = Boolean(enabled);

        if (this.masterGain) {
            this.masterGain.gain.value =
                this.enabled ? this.volume : 0;
        }
    }

    IsEnabled() {
        return this.enabled;
    }

    Toggle() {
        this.SetEnabled(!this.enabled);

        return this.enabled;
    }

    // Configure the global volume.

    SetVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));

        if (this.masterGain) {
            this.masterGain.gain.value =
                this.enabled ? this.volume : 0;
        }
    }

    GetVolume() {
        return this.volume;
    }

    // Generate an electronic tone.

    PlayTone(
        frequency,
        duration = 0.15,
        type = "sine",
        volume = 0.3,
        delay = 0,
        endFrequency = frequency
    ) {
        if (!this.enabled || !this.Initialize()) return;

        const context = this.audioContext;
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        const start = context.currentTime + delay;
        const end = start + duration;

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(
            frequency,
            start
        );

        oscillator.frequency.exponentialRampToValueAtTime(
            Math.max(1, endFrequency),
            end
        );

        gain.gain.setValueAtTime(0.001, start);

        gain.gain.linearRampToValueAtTime(
            volume,
            start + Math.min(0.01, duration / 4)
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            end
        );

        oscillator.connect(gain);
        gain.connect(this.masterGain);

        oscillator.start(start);
        oscillator.stop(end);

        oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
        };
    }

    // Generate mechanical noise.

    PlayNoise(
        duration = 0.1,
        volume = 0.2,
        frequency = 1500,
        delay = 0
    ) {
        if (!this.enabled || !this.Initialize()) return;

        const context = this.audioContext;

        const length = Math.max(
            1,
            Math.floor(context.sampleRate * duration)
        );

        const buffer = context.createBuffer(
            1,
            length,
            context.sampleRate
        );

        const data = buffer.getChannelData(0);

        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();

        source.buffer = buffer;

        filter.type = "lowpass";
        filter.frequency.value = frequency;

        const start = context.currentTime + delay;
        const end = start + duration;

        gain.gain.setValueAtTime(volume, start);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            end
        );

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        source.start(start);
        source.stop(end);

        source.onended = () => {
            source.disconnect();
            filter.disconnect();
            gain.disconnect();
        };
    }

    // Play a predefined sound effect.

    Play(sound) {
        if (!this.enabled) return;

        switch (sound) {

            case "click":
                this.PlayClick();
                break;

            case "paper":
                this.PlayPaper();
                break;

            case "scanner":
                this.PlayScanner();
                break;

            case "scanComplete":
                this.PlayScanComplete();
                break;

            case "rotate":
                this.PlayRotate();
                break;

            case "inspection":
                this.PlayInspection();
                break;

            case "approve":
                this.PlayApprove();
                break;

            case "reject":
                this.PlayReject();
                break;

            case "correct":
                this.PlayCorrect();
                break;

            case "incorrect":
                this.PlayIncorrect();
                break;

            case "investigation":
                this.PlayInvestigation();
                break;

            case "victory":
                this.PlayVictory();
                break;

            case "defeat":
                this.PlayDefeat();
                break;

            case "timeWarning":
                this.PlayTimeWarning();
                break;

            case "timeCritical":
                this.PlayTimeCritical();
                break;

            case "timeExpired":
                this.PlayTimeExpired();
                break;
        }
    }

    // Mechanical button click.

    PlayClick() {
        this.PlayNoise(0.035, 0.25, 1800);
        this.PlayTone(450, 0.035, "triangle", 0.12);
    }

    // Paper movement.

    PlayPaper() {
        this.PlayNoise(0.18, 0.30, 2500);
        this.PlayNoise(0.12, 0.18, 3500, 0.10);
    }

    // Electronic scanner activation.

    PlayScanner() {
        this.PlayTone(
            350, 0.45, "sine", 0.22, 100 / 1000, 850
        );

        this.PlayTone(
            700, 0.25, "triangle", 0.12, 0.45
        );
    }

    // Diagnostic completion.

    PlayScanComplete() {
        this.PlayTone(650, 0.12, "sine", 0.25);
        this.PlayTone(900, 0.18, "sine", 0.25, 0.13);
    }

    // Product rotation.

    PlayRotate() {
        this.PlayNoise(0.15, 0.20, 750);

        this.PlayTone(
            180, 0.15, "triangle", 0.15, 0, 90
        );
    }

    // Interactive inspection point.

    PlayInspection() {
        this.PlayTone(850, 0.06, "sine", 0.20);
        this.PlayTone(1100, 0.07, "sine", 0.12, 0.05);
    }

    // Approval stamp.

    PlayApprove() {
        this.PlayNoise(0.12, 0.45, 600);

        this.PlayTone(
            120, 0.18, "triangle", 0.35, 0, 65
        );
    }

    // Rejection stamp.

    PlayReject() {
        this.PlayNoise(0.15, 0.40, 450);

        this.PlayTone(
            95, 0.22, "triangle", 0.35, 0, 45
        );
    }

    // Correct decision.

    PlayCorrect() {
        this.PlayTone(523.25, 0.14, "sine", 0.30);
        this.PlayTone(659.25, 0.14, "sine", 0.30, 0.14);
        this.PlayTone(783.99, 0.25, "sine", 0.30, 0.28);
    }

    // Incorrect decision.

    PlayIncorrect() {
        this.PlayTone(220, 0.22, "triangle", 0.30);

        this.PlayTone(
            160, 0.35, "triangle", 0.30, 0.23, 100
        );
    }

    // Specialized investigation.

    PlayInvestigation() {
        for (let i = 0; i < 4; i++) {
            this.PlayTone(
                500 + i * 120,
                0.12,
                "sine",
                0.18,
                i * 0.20
            );
        }

        this.PlayNoise(0.25, 0.12, 1200, 0.80);
    }

    // Victory sequence.

    PlayVictory() {
        const notes = [
            523.25,
            659.25,
            783.99,
            1046.50
        ];

        notes.forEach((note, index) => {
            this.PlayTone(
                note,
                index === notes.length - 1 ? 0.65 : 0.20,
                "triangle",
                0.30,
                index * 0.22
            );
        });
    }

    // Defeat sequence.

    PlayDefeat() {
        const notes = [
            392.00,
            329.63,
            261.63,
            130.81
        ];

        notes.forEach((note, index) => {
            this.PlayTone(
                note,
                index === notes.length - 1 ? 0.70 : 0.30,
                "triangle",
                0.30,
                index * 0.32
            );
        });
    }

    // Warning when one minute remains.

    PlayTimeWarning() {
        this.PlayTone(
            650, 0.18, "triangle", 0.25
        );

        this.PlayTone(
            650, 0.18, "triangle", 0.25, 0.30
        );
    }

    // Critical warning when thirty seconds remain.

    PlayTimeCritical() {
        for (let i = 0; i < 3; i++) {
            this.PlayTone(
                950,
                0.14,
                "triangle",
                0.30,
                i * 0.22
            );
        }

        this.PlayTone(
            450,
            0.30,
            "sine",
            0.20,
            0.70,
            250
        );
    }

    // Alarm when the available time expires.

    PlayTimeExpired() {
        this.PlayTone(
            850,
            0.40,
            "triangle",
            0.30,
            0,
            500
        );

        this.PlayTone(
            500,
            0.45,
            "triangle",
            0.30,
            0.45,
            250
        );

        this.PlayTone(
            250,
            0.65,
            "triangle",
            0.30,
            0.95,
            100
        );

        this.PlayNoise(
            0.20,
            0.15,
            600,
            1.50
        );
    }

}
