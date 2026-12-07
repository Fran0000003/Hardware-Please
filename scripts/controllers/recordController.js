
export default class RecordController {

    constructor() {

        this.storageKey = "hardwarePleaseRecords";
        this.records = this.LoadRecords();
    }

    // Generate the default record structure.

    GetDefaultRecords() {

        return {
            gamesPlayed: 0,
            gamesWon: 0,
            gamesLost: 0,

            bestMoney: 0,
            bestCorrectDecisions: 0,
            bestStreak: 0,
            bestAccuracy: 0,

            bestRank: "Sin evaluar",

            totalInspections: 0,
            totalCorrectDecisions: 0,

            lastPlayed: null
        };
    }

    // Load persistent records.

    LoadRecords() {

        const defaults = this.GetDefaultRecords();

        try {

            const savedData =
                localStorage.getItem(this.storageKey);

            if (!savedData) return defaults;

            const data = JSON.parse(savedData);

            if (
                !data ||
                typeof data !== "object" ||
                Array.isArray(data)
            ) {
                return defaults;
            }

            // Validate numeric statistics.

            Object.keys(defaults).forEach(key => {

                if (typeof defaults[key] === "number") {

                    if (
                        Number.isFinite(data[key]) &&
                        data[key] >= 0
                    ) {
                        defaults[key] = data[key];
                    }
                }
            });

            if (this.GetRankValue(data.bestRank) > 0) {

                defaults.bestRank = data.bestRank;
            }

            if (typeof data.lastPlayed === "string") {

                defaults.lastPlayed = data.lastPlayed;
            }

            return defaults;

        } catch (error) {

            console.warn("Unable to load records:", error);

            return defaults;
        }
    }

    // Save records in local storage.

    SaveRecords() {

        try {

            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.records)
            );

            return true;

        } catch (error) {

            console.warn("Unable to save records:", error);

            return false;
        }
    }

    // Return the numerical value of a professional rank.

    GetRankValue(rank) {

        const ranks = {
            "Sin evaluar": 0,
            "Inspector deficiente": 1,
            "Inspector en formación": 2,
            "Inspector competente": 3,
            "Inspector experto": 4,
            "Inspector de élite": 5
        };

        return ranks[rank] ?? 0;
    }

    // Compare and update a numerical record.

    UpdateRecord(key, value, label, improvements) {

        if (!Number.isFinite(value) || value < 0) {
            return;
        }

        if (value <= this.records[key]) return;

        improvements.push({
            key,
            label,
            previousValue: this.records[key],
            newValue: value
        });

        this.records[key] = value;
    }

    // Register the result of a finished campaign.

    RegisterGame(stats, won) {

        if (!stats || typeof won !== "boolean") {
            return null;
        }

        const improvements = [];

        this.records.gamesPlayed++;

        if (won) {

            this.records.gamesWon++;

        } else {

            this.records.gamesLost++;
        }

        this.records.totalInspections +=
            stats.inspectedProducts || 0;

        this.records.totalCorrectDecisions +=
            stats.correctDecisions || 0;

        // Update records available in every finished game.

        this.UpdateRecord(
            "bestCorrectDecisions",
            stats.correctDecisions,
            "Máximo número de aciertos",
            improvements
        );

        this.UpdateRecord(
            "bestStreak",
            stats.bestStreak,
            "Mejor racha de aciertos",
            improvements
        );

        // Compare complete successful campaigns only.

        if (won) {

            this.UpdateRecord(
                "bestMoney",
                stats.money,
                "Mejor saldo final",
                improvements
            );

            this.UpdateRecord(
                "bestAccuracy",
                stats.accuracy,
                "Mejor precisión",
                improvements
            );

            const previousRank =
                this.GetRankValue(this.records.bestRank);

            const currentRank =
                this.GetRankValue(stats.rank);

            if (currentRank > previousRank) {

                improvements.push({
                    key: "bestRank",
                    label: "Mejor calificación",
                    previousValue: this.records.bestRank,
                    newValue: stats.rank
                });

                this.records.bestRank = stats.rank;
            }
        }

        this.records.lastPlayed =
            new Date().toISOString();

        const saved = this.SaveRecords();

        return {
            newRecord: improvements.length > 0,
            improvements,
            saved,
            records: this.GetRecords()
        };
    }

    // Calculate the campaign victory percentage.

    GetWinRate() {

        if (this.records.gamesPlayed === 0) {
            return 0;
        }

        return Math.round(
            this.records.gamesWon /
            this.records.gamesPlayed * 1000
        ) / 10;
    }

    // Calculate overall inspection accuracy.

    GetGlobalAccuracy() {

        if (this.records.totalInspections === 0) {
            return 0;
        }

        return Math.round(
            this.records.totalCorrectDecisions /
            this.records.totalInspections * 1000
        ) / 10;
    }

    // Return all persistent records.

    GetRecords() {

        return {
            ...this.records,

            winRate: this.GetWinRate(),
            globalAccuracy: this.GetGlobalAccuracy()
        };
    }

    // Format record values for the interface.

    FormatRecordValue(key, value) {

        switch (key) {

            case "bestMoney":

                return Number(value)
                    .toLocaleString("es-ES") + " €";

            case "bestAccuracy":

                return Number(value)
                    .toLocaleString("es-ES") + " %";

            case "bestStreak":

                return `×${value}`;

            case "bestCorrectDecisions":

                return `${value} / 16`;

            default:

                return String(value);
        }
    }

    // Reset persistent records.

    ResetRecords() {

        this.records = this.GetDefaultRecords();

        return this.SaveRecords();
    }

}
