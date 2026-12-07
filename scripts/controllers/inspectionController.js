
export default class InspectionController {

    constructor(player) {

        this.player = player;
        this.correctReward = 50;
        this.incorrectPenalty = 100;
        this.currentDay = 1;
    }

    // Configure the current working day.

    SetDay(day) {

        if (!Number.isInteger(day) || day < 1) {
            return false;
        }

        this.currentDay = day;

        return true;
    }

    // Return the current working day.

    GetDay() {

        return this.currentDay;
    }

    // Identify all reasons for rejecting a product.

    GetRejectionReasons(product) {

        const reasons = [];

        if (product.HasPhysicalDamage()) {

            reasons.push("Presenta daños físicos graves");
        }

        if (product.HasContraband()) {

            reasons.push("Contiene material prohibido");
        }

        if (product.manufacturer !== product.declaredManufacturer) {

            reasons.push("El fabricante no coincide con el declarado");
        }

        if (product.model !== product.declaredModel) {

            reasons.push("El modelo no coincide con el declarado");
        }

        if (product.serialNumber !== product.declaredSerialNumber) {

            reasons.push("El número de serie no coincide con el declarado");
        }

        // Apply the new storage restriction from day two.

        if (product.HasCapacityRestriction(this.currentDay)) {

            reasons.push(
                `La memoria USB tiene ${product.GetCapacity()} GB ` +
                "y supera el límite autorizado de 128 GB"
            );
        }

        return reasons;
    }

    // Generate feedback according to the inspection result.

    GetFeedbackMessage(
        product,
        correct,
        reasons,
        penalty,
        streakBonus = 0
    ) {

        const explanation = reasons.length > 0
            ? reasons.join(". ") + "."
            : product.HasCosmeticWear()
                ? "El desgaste superficial está permitido."
                : "La mercancía cumple el reglamento.";

        if (correct) {

            let message =
                `¡Decisión correcta! ${explanation} ` +
                `Has recibido ${this.correctReward} €.`;

            if (streakBonus > 0) {

                message +=
                    ` ¡Racha de ${this.player.currentStreak} aciertos!` +
                    ` Bonificación de ${streakBonus} €.`;
            }

            return message;
        }

        return `¡Decisión incorrecta! ${explanation} ` +
            `Has perdido ${penalty} € y cometido un error.`;
    }

    // Evaluate the player's decision.

    InspectProduct(product, decision) {

        if (!product) return null;

        if (!["approve", "reject"].includes(decision)) {
            return null;
        }

        const reasons = this.GetRejectionReasons(product);

        const shouldReject = reasons.length > 0;

        const expectedDecision =
            shouldReject ? "reject" : "approve";

        const correct = decision === expectedDecision;

        const reward = correct
            ? this.correctReward
            : 0;

        const penalty = correct
            ? 0
            : Math.min(this.incorrectPenalty, this.player.money);

        // Register inspection and streak statistics.

        this.player.RegisterInspection();

        const streakBonus =
            this.player.RegisterDecision(decision, correct);

        // Apply the economic result.

        if (correct) {

            this.player.AddMoney(reward);

        } else {

            this.player.AddError();
            this.player.RemoveMoney(penalty);
        }

        // Calculate the complete economic result.

        const totalReward = reward + streakBonus;
        const balance = totalReward - penalty;

        // Return the inspection result.

        return {

            productId: product.id,
            day: this.currentDay,

            correct,
            decision,
            expectedDecision,
            shouldReject,
            reasons,

            reward,
            penalty,
            streakBonus,
            totalReward,
            balance,

            currentStreak: this.player.currentStreak,
            bestStreak: this.player.bestStreak,

            message: this.GetFeedbackMessage(
                product,
                correct,
                reasons,
                penalty,
                streakBonus
            )
        };
    }

}
