
export default class ShiftController {

    constructor(products, player, inspectionController, shiftSize = 8) {

        this.products = products;
        this.player = player;
        this.inspectionController = inspectionController;

        this.shiftSize = shiftSize;

        this.shiftProducts = [];
        this.currentIndex = 0;

        this.isStarted = false;
        this.isCompleted = false;

        this.endReason = null;
    }

    // Configure the number of products per shift.

    SetShiftSize(size) {

        if (
            this.isStarted ||
            !Number.isInteger(size) ||
            size <= 0 ||
            size > this.products.length
        ) {
            return;
        }

        this.shiftSize = size;
    }

    // Shuffle the available products.

    ShuffleProducts(products) {

        const shuffled = [...products];

        for (let i = shuffled.length - 1; i > 0; i--) {

            const j = Math.floor(
                Math.random() * (i + 1)
            );

            [shuffled[i], shuffled[j]] =
                [shuffled[j], shuffled[i]];
        }

        return shuffled;
    }

    // Start a new inspection shift.

    StartShift() {

        if (this.products.length < this.shiftSize) {

            throw new Error(
                "Not enough products to start the shift."
            );
        }

        this.shiftProducts = this.ShuffleProducts(
            this.products
        ).slice(0, this.shiftSize);

        this.currentIndex = 0;

        this.isStarted = true;
        this.isCompleted = false;

        this.endReason = null;
    }

    // Return the current product.

    GetCurrentProduct() {

        if (!this.isStarted || this.isCompleted) {
            return null;
        }

        return this.shiftProducts[this.currentIndex] || null;
    }

    // Return the number of products processed.

    GetProcessedProducts() {
        return this.currentIndex;
    }

    // Return the number of pending products.

    GetPendingProducts() {

        return Math.max(
            0,
            this.shiftProducts.length - this.currentIndex
        );
    }

    // Return the current shift progress.

    GetProgress() {

        const total = this.shiftProducts.length;
        const processed = this.GetProcessedProducts();
        const pending = this.GetPendingProducts();

        return {

            current: this.currentIndex,

            total: total,

            processed: processed,

            pending: pending,

            percentage: total > 0
                ? Math.round((processed / total) * 100)
                : 0,

            completed: this.isCompleted,

            endReason: this.endReason
        };
    }

    // Finish the current shift.

    EndShift(reason) {

        if (!this.isStarted || this.isCompleted) {
            return;
        }

        this.isCompleted = true;

        this.endReason = reason;
    }

    // Finish the shift when the time expires.

    EndByTimeout() {

        if (!this.isStarted || this.isCompleted) {
            return false;
        }

        this.EndShift("timeout");

        return true;
    }

    // Process the player's decision.

    ProcessDecision(decision) {

        if (!this.isStarted || this.isCompleted) {
            return null;
        }

        if (decision !== "approve" && decision !== "reject") {
            return null;
        }

        const product = this.GetCurrentProduct();

        if (!product) {
            return null;
        }

        const result =
            this.inspectionController.InspectProduct(
                product,
                decision
            );

        if (!result) {
            return null;
        }

        this.currentIndex++;

        const statistics = this.player.GetStatistics();

        // Check defeat conditions first.

        if (statistics.money <= 0) {

            this.EndShift("noMoney");

        } else if (statistics.errors >= statistics.maxErrors) {

            this.EndShift("maxErrors");

        } else if (
            this.currentIndex >= this.shiftProducts.length
        ) {

            this.EndShift("victory");
        }

        return {

            result: result,

            completed: this.isCompleted,

            won: this.HasWon(),

            lost: this.HasLost(),

            endReason: this.endReason,

            progress: this.GetProgress()
        };
    }

    // Check whether the player has won.

    HasWon() {

        return this.isCompleted &&
            this.endReason === "victory";
    }

    // Check whether the player has lost.

    HasLost() {

        return this.isCompleted &&
            this.endReason !== "victory";
    }

    // Check whether the shift has finished.

    IsCompleted() {
        return this.isCompleted;
    }

    // Return the reason why the shift ended.

    GetEndReason() {
        return this.endReason;
    }

    // Return the end reason in Spanish.

    GetEndReasonMessage() {

        const messages = {

            victory:
                "Has procesado todas las mercancías y cumplido las condiciones de la jornada.",

            timeout:
                "Se ha agotado el tiempo disponible y todavía quedan mercancías pendientes.",

            noMoney:
                "Has agotado todos los fondos disponibles.",

            maxErrors:
                "Has alcanzado el número máximo de errores permitidos."
        };

        return messages[this.endReason] ||
            "La jornada todavía está en curso.";
    }

    // Return the final shift statistics.

    GetStatistics() {

        return {

            totalProducts:
                this.shiftProducts.length,

            processedProducts:
                this.GetProcessedProducts(),

            pendingProducts:
                this.GetPendingProducts(),

            completed:
                this.isCompleted,

            won:
                this.HasWon(),

            lost:
                this.HasLost(),

            endReason:
                this.endReason,

            endReasonMessage:
                this.GetEndReasonMessage()
        };
    }

}
