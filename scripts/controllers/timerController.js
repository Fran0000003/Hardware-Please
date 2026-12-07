
export default class TimerController {

    constructor(duration = 240) {

        this.duration = duration;

        this.startTime = null;
        this.pauseTime = null;
        this.totalPausedTime = 0;
        this.endTime = null;

        this.isRunning = false;
        this.isPaused = false;
    }

    // Configure the maximum shift duration in seconds.

    SetDuration(duration) {

        if (
            this.isRunning ||
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            return;
        }

        this.duration = duration;
    }

    // Return the maximum shift duration.

    GetDuration() {
        return this.duration;
    }

    // Start the timer.

    Start() {

        this.Reset();

        this.startTime = performance.now();

        this.isRunning = true;
    }

    // Pause the timer.

    Pause() {

        if (!this.isRunning || this.isPaused) {
            return;
        }

        this.pauseTime = performance.now();

        this.isPaused = true;
    }

    // Resume the timer.

    Resume() {

        if (!this.isRunning || !this.isPaused) {
            return;
        }

        this.totalPausedTime +=
            performance.now() - this.pauseTime;

        this.pauseTime = null;

        this.isPaused = false;
    }

    // Stop the timer.

    Stop() {

        if (!this.isRunning) {
            return;
        }

        this.endTime = this.isPaused
            ? this.pauseTime
            : performance.now();

        this.pauseTime = null;

        this.isRunning = false;
        this.isPaused = false;
    }

    // Reset the timer.

    Reset() {

        this.startTime = null;
        this.pauseTime = null;
        this.totalPausedTime = 0;
        this.endTime = null;

        this.isRunning = false;
        this.isPaused = false;
    }

    // Return the elapsed time in milliseconds.

    GetElapsedTime() {

        if (this.startTime === null) {
            return 0;
        }

        let currentTime;

        if (this.endTime !== null) {

            currentTime = this.endTime;

        } else if (this.isPaused) {

            currentTime = this.pauseTime;

        } else {

            currentTime = performance.now();
        }

        return Math.max(
            0,
            currentTime -
            this.startTime -
            this.totalPausedTime
        );
    }

    // Return the elapsed time in seconds.

    GetElapsedSeconds() {

        return Math.floor(
            this.GetElapsedTime() / 1000
        );
    }

    // Return the remaining time in milliseconds.

    GetRemainingTime() {

        const durationMilliseconds =
            this.duration * 1000;

        return Math.max(
            0,
            durationMilliseconds - this.GetElapsedTime()
        );
    }

    // Return the remaining time in seconds.

    GetRemainingSeconds() {

        return Math.ceil(
            this.GetRemainingTime() / 1000
        );
    }

    // Return the remaining time percentage.

    GetRemainingPercentage() {

        const durationMilliseconds =
            this.duration * 1000;

        return Math.max(
            0,
            Math.min(
                100,
                this.GetRemainingTime() /
                durationMilliseconds * 100
            )
        );
    }

    // Check whether the available time has expired.

    HasExpired() {

        return this.startTime !== null &&
            this.GetRemainingTime() <= 0;
    }

    // Return the current time status.

    GetTimeStatus() {

        const remainingSeconds =
            this.GetRemainingSeconds();

        if (remainingSeconds <= 0) {
            return "expired";
        }

        if (remainingSeconds <= 30) {
            return "critical";
        }

        if (remainingSeconds <= 60) {
            return "warning";
        }

        return "normal";
    }

    // Format a time value as MM:SS or H:MM:SS.

    FormatTime(totalSeconds) {

        const hours =
            Math.floor(totalSeconds / 3600);

        const minutes =
            Math.floor((totalSeconds % 3600) / 60);

        const seconds =
            totalSeconds % 60;

        const formattedMinutes =
            String(minutes).padStart(2, "0");

        const formattedSeconds =
            String(seconds).padStart(2, "0");

        if (hours > 0) {

            return `${hours}:${formattedMinutes}:${formattedSeconds}`;
        }

        return `${formattedMinutes}:${formattedSeconds}`;
    }

    // Return the formatted elapsed time.

    GetFormattedTime() {

        return this.FormatTime(
            this.GetElapsedSeconds()
        );
    }

    // Return the formatted remaining time.

    GetFormattedRemainingTime() {

        return this.FormatTime(
            this.GetRemainingSeconds()
        );
    }

    // Check the minimum gameplay duration.

    HasReachedMinimumDuration(minimumSeconds = 180) {

        return this.GetElapsedSeconds() >=
            minimumSeconds;
    }

    // Return all timer statistics.

    GetStatistics() {

        return {

            duration: this.duration,

            elapsedMilliseconds:
                this.GetElapsedTime(),

            elapsedSeconds:
                this.GetElapsedSeconds(),

            formattedTime:
                this.GetFormattedTime(),

            remainingMilliseconds:
                this.GetRemainingTime(),

            remainingSeconds:
                this.GetRemainingSeconds(),

            formattedRemainingTime:
                this.GetFormattedRemainingTime(),

            remainingPercentage:
                this.GetRemainingPercentage(),

            timeStatus:
                this.GetTimeStatus(),

            expired:
                this.HasExpired(),

            minimumDurationReached:
                this.HasReachedMinimumDuration(),

            isRunning:
                this.isRunning,

            isPaused:
                this.isPaused
        };
    }

}
