
export default class Player {

    constructor(name = "Inspector") {

        // Basic player information.

        this.name = name;
        this.initialMoney = 300;
        this.money = this.initialMoney;
        this.errors = 0;
        this.maxErrors = 5;
        this.inspectedProducts = 0;

        // Decision statistics.

        this.correctDecisions = 0;
        this.incorrectDecisions = 0;
        this.approvedProducts = 0;
        this.rejectedProducts = 0;

        // Economic statistics.

        this.totalRewards = 0;
        this.totalPenalties = 0;

        // Streak statistics.

        this.currentStreak = 0;
        this.bestStreak = 0;
        this.streakTarget = 3;
        this.streakReward = 25;
        this.streakBonuses = 0;
        this.totalStreakRewards = 0;

        // Bribery statistics.

        this.acceptedBribes = 0;
        this.totalBribeMoney = 0;

        // Document verification statistics.

        this.correctDocumentAnswers = 0;
        this.totalDocumentAnswers = 0;
        this.reportedDiscrepancies = 0;
    }

    // Add money and register inspection rewards.

    AddMoney(amount) {

        if (!Number.isFinite(amount) || amount <= 0) return;

        this.money += amount;
        this.totalRewards += amount;
    }

    // Remove money and register penalties.

    RemoveMoney(amount) {

        if (!Number.isFinite(amount) || amount <= 0) return;

        const deductedAmount = Math.min(amount, this.money);

        this.money -= deductedAmount;
        this.totalPenalties += deductedAmount;
    }

    // Register a streak bonus.

    RegisterStreakBonus() {

        if (
            this.currentStreak === 0 ||
            this.currentStreak % this.streakTarget !== 0
        ) {
            return 0;
        }

        this.money += this.streakReward;
        this.totalStreakRewards += this.streakReward;
        this.streakBonuses++;

        return this.streakReward;
    }

    // Register an accepted bribe.

    RegisterBribe(amount) {

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            this.acceptedBribes >= 1
        ) {
            return false;
        }

        this.money += amount;
        this.acceptedBribes++;
        this.totalBribeMoney += amount;

        return true;
    }

    // Register an inspection error.

    AddError() {

        this.errors++;
    }

    // Register an inspected product.

    RegisterInspection() {

        this.inspectedProducts++;
    }

    // Register a decision and update the current streak.

    RegisterDecision(decision, correct) {

        if (decision === "approve") {

            this.approvedProducts++;

        } else if (decision === "reject") {

            this.rejectedProducts++;

        } else {

            return 0;
        }

        if (correct) {

            this.correctDecisions++;
            this.currentStreak++;

            this.bestStreak = Math.max(
                this.bestStreak,
                this.currentStreak
            );

            return this.RegisterStreakBonus();
        }

        this.incorrectDecisions++;
        this.currentStreak = 0;

        return 0;
    }

    // Register document verification results.

    RegisterDocumentVerification(result) {

        if (!result) return;

        this.correctDocumentAnswers += result.correctAnswers;
        this.totalDocumentAnswers += result.totalAnswers;
        this.reportedDiscrepancies += result.reportedDiscrepancies;
    }

    // Calculate decision accuracy.

    GetAccuracy() {

        const total =
            this.correctDecisions + this.incorrectDecisions;

        if (total === 0) return 0;

        return Math.round(
            this.correctDecisions / total * 1000
        ) / 10;
    }

    // Calculate document verification accuracy.

    GetDocumentAccuracy() {

        if (this.totalDocumentAnswers === 0) return 0;

        return Math.round(
            this.correctDocumentAnswers /
            this.totalDocumentAnswers * 1000
        ) / 10;
    }

    // Calculate the economic balance.

    GetProfit() {

        return this.money - this.initialMoney;
    }

    // Calculate the professional rank.

    GetRank() {

        const accuracy = this.GetAccuracy();

        if (this.inspectedProducts === 0) return "Sin evaluar";
        if (accuracy === 100) return "Inspector de élite";
        if (accuracy >= 90) return "Inspector experto";
        if (accuracy >= 75) return "Inspector competente";
        if (accuracy >= 60) return "Inspector en formación";

        return "Inspector deficiente";
    }

    // Check defeat conditions.

    HasLost() {

        return this.errors >= this.maxErrors ||
            this.money <= 0;
    }

    // Return all player statistics.

    GetStatistics() {

        return {

            name: this.name,

            initialMoney: this.initialMoney,
            money: this.money,

            errors: this.errors,
            maxErrors: this.maxErrors,
            inspectedProducts: this.inspectedProducts,

            correctDecisions: this.correctDecisions,
            incorrectDecisions: this.incorrectDecisions,
            approvedProducts: this.approvedProducts,
            rejectedProducts: this.rejectedProducts,

            totalRewards: this.totalRewards,
            totalPenalties: this.totalPenalties,

            currentStreak: this.currentStreak,
            bestStreak: this.bestStreak,
            streakTarget: this.streakTarget,
            streakReward: this.streakReward,
            streakBonuses: this.streakBonuses,
            totalStreakRewards: this.totalStreakRewards,

            acceptedBribes: this.acceptedBribes,
            totalBribeMoney: this.totalBribeMoney,

            correctDocumentAnswers: this.correctDocumentAnswers,
            totalDocumentAnswers: this.totalDocumentAnswers,
            reportedDiscrepancies: this.reportedDiscrepancies,

            accuracy: this.GetAccuracy(),
            documentAccuracy: this.GetDocumentAccuracy(),
            profit: this.GetProfit(),
            rank: this.GetRank()
        };
    }

}
