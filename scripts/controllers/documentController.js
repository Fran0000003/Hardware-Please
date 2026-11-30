
export default class DocumentController {

    constructor() {

        this.lastVerification = null;
        this.currentProduct = null;
        this.selectedAnswers = {};

        // Document fields available for comparison.

        this.fields = [

            {
                id: "manufacturer",
                name: "Fabricante",
                actual: "manufacturer",
                declared: "declaredManufacturer"
            },

            {
                id: "model",
                name: "Modelo",
                actual: "model",
                declared: "declaredModel"
            },

            {
                id: "serialNumber",
                name: "Número de serie",
                actual: "serialNumber",
                declared: "declaredSerialNumber"
            }

        ];
    }

    // Initialize the document inspection.

    StartVerification(product) {

        this.currentProduct = product;
        this.selectedAnswers = {};
        this.lastVerification = null;
    }

    // Return the actual and declared information.

    GetComparisonFields() {

        if (!this.currentProduct) {

            return [];
        }

        return this.fields.map(field => ({

            id: field.id,
            name: field.name,

            declaredValue:
                this.currentProduct[field.declared],

            actualValue:
                this.currentProduct[field.actual]

        }));
    }

    // Register a player's comparison.

    SelectAnswer(fieldId, answer) {

        const field = this.fields.find(
            field => field.id === fieldId
        );

        if (
            !this.currentProduct ||
            !field ||
            !["match", "mismatch"].includes(answer)
        ) {

            return false;
        }

        this.selectedAnswers[fieldId] = answer;

        return true;
    }

    // Return the selected answer for a field.

    GetAnswer(fieldId) {

        return this.selectedAnswers[fieldId] || null;
    }

    // Calculate the verification progress.

    GetProgress() {

        const total = this.fields.length;

        const checked = Object.keys(
            this.selectedAnswers
        ).length;

        return {

            checked: checked,
            total: total,

            percentage: Math.round(
                checked / total * 100
            )

        };
    }

    // Check if every document field has been reviewed.

    IsCompleted() {

        return this.currentProduct !== null &&
            this.fields.every(
                field => this.GetAnswer(field.id) !== null
            );
    }

    // Count the discrepancies reported by the player.

    GetReportedDiscrepancies() {

        return this.fields.filter(
            field =>
                this.selectedAnswers[field.id] === "mismatch"
        ).length;
    }

    // Complete the interactive document verification.

    CompleteVerification() {

        if (!this.IsCompleted()) {

            return null;
        }

        const actualVerification = this.VerifyDocuments(
            this.currentProduct
        );

        const playerResults = {};

        let correctAnswers = 0;

        this.fields.forEach(field => {

            const actualMatch =
                this.currentProduct[field.actual] ===
                this.currentProduct[field.declared];

            const playerMatch =
                this.selectedAnswers[field.id] === "match";

            const correct = actualMatch === playerMatch;

            playerResults[field.id] = {

                answer: this.selectedAnswers[field.id],
                correct: correct

            };

            if (correct) {

                correctAnswers++;
            }
        });

        this.lastVerification = {

            ...actualVerification,

            completed: true,

            playerAnswers: {
                ...this.selectedAnswers
            },

            playerResults: playerResults,

            correctAnswers: correctAnswers,

            totalAnswers: this.fields.length,

            reportedDiscrepancies:
                this.GetReportedDiscrepancies()

        };

        return this.lastVerification;
    }

    // Compare the real and declared information internally.

    VerifyDocuments(product) {

        const results = {

            manufacturerMatches:
                product.manufacturer ===
                product.declaredManufacturer,

            modelMatches:
                product.model ===
                product.declaredModel,

            serialNumberMatches:
                product.serialNumber ===
                product.declaredSerialNumber

        };

        const isValid =
            results.manufacturerMatches &&
            results.modelMatches &&
            results.serialNumberMatches;

        this.lastVerification = {

            isValid: isValid,
            results: results

        };

        return this.lastVerification;
    }

    // Return the last verification result.

    GetLastVerification() {

        return this.lastVerification;
    }

}
