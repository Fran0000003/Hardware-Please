
export default class ShiftController {

    constructor(products, player, inspectionController) {

        this.products = [...products];
        this.player = player;
        this.inspectionController = inspectionController;

        this.shiftLength = 8;
        this.currentIndex = 0;
        this.shiftProducts = [];
        this.isCompleted = false;

    }

    StartShift() {

        this.currentIndex = 0;
        this.isCompleted = false;

        this.shiftProducts = this.ShuffleProducts(this.products)
            .slice(0, this.shiftLength);

        return this.GetCurrentProduct();
    }

    GetCurrentProduct() {

        if (this.currentIndex >= this.shiftProducts.length) {
            return null;
        }

        return this.shiftProducts[this.currentIndex];
    }

    ProcessDecision(decision) {

        const product = this.GetCurrentProduct();

        if (!product || this.isCompleted) {
            return null;
        }

        const result = this.inspectionController.InspectProduct(
            product,
            decision
        );

        this.currentIndex++;

        if (this.currentIndex >= this.shiftProducts.length) {
            this.isCompleted = true;
        }

        return {
            product: product,
            result: result,
            completed: this.isCompleted
        };
    }

    ShuffleProducts(products) {

        const shuffled = [...products];

        for (let i = shuffled.length - 1; i > 0; i--) {

            const j = Math.floor(Math.random() * (i + 1));

            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];

        }

        return shuffled;
    }

    GetProgress() {

        return {
            current: this.currentIndex,
            total: this.shiftProducts.length,
            completed: this.isCompleted
        };
    }

    HasWon() {

        return this.isCompleted && !this.player.HasLost();
    }

    HasLost() {

        return this.player.HasLost();
    }

}
