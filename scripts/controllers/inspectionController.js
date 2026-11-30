
export default class InspectionController {

    constructor(player) {

        this.player = player;

        this.correctReward = 50;
        this.incorrectPenalty = 100;
    }

    InspectProduct(product, decision) {

        const shouldReject =
            product.IsDefective() ||
            product.IsIllegal() ||
            product.HasDocumentDiscrepancies();

        const correctDecision =
            (shouldReject && decision === "reject") ||
            (!shouldReject && decision === "approve");

        this.player.RegisterInspection();

        if (correctDecision) {

            this.player.AddMoney(this.correctReward);

            return {
                correct: true,
                message: "¡Decisión correcta! Has recibido 50 €.",
                reward: this.correctReward,
                penalty: 0
            };

        }

        this.player.AddError();
        this.player.RemoveMoney(this.incorrectPenalty);

        return {
            correct: false,
            message: "¡Decisión incorrecta! Has perdido 100 € y cometido un error.",
            reward: 0,
            penalty: this.incorrectPenalty
        };
    }

}
