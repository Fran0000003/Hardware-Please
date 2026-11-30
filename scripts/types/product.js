
export default class Product {

    constructor(
        id,
        type,
        manufacturer,
        model,
        serialNumber,
        declaredManufacturer,
        declaredModel,
        declaredSerialNumber,
        condition,
        illegal,
        visualDescription,
        visualClue,
        price
    ) {

        // Product identification
        this.id = id;
        this.type = type;

        // Actual product information
        this.manufacturer = manufacturer;
        this.model = model;
        this.serialNumber = serialNumber;

        // Declared documentation information
        this.declaredManufacturer = declaredManufacturer;
        this.declaredModel = declaredModel;
        this.declaredSerialNumber = declaredSerialNumber;

        // Internal inspection information
        this.condition = condition;
        this.illegal = illegal;

        // Visual inspection information
        this.visualDescription = visualDescription;
        this.visualClue = visualClue;

        this.price = price;
    }

    GetInformation() {

        return {
            id: this.id,
            type: this.type,
            manufacturer: this.manufacturer,
            model: this.model,
            serialNumber: this.serialNumber,
            declaredManufacturer: this.declaredManufacturer,
            declaredModel: this.declaredModel,
            declaredSerialNumber: this.declaredSerialNumber,
            condition: this.condition,
            illegal: this.illegal,
            visualDescription: this.visualDescription,
            visualClue: this.visualClue,
            price: this.price
        };
    }

    IsDefective() {

        return this.condition === "defective";
    }

    IsIllegal() {

        return this.illegal;
    }

    HasDocumentDiscrepancies() {

        return (
            this.manufacturer !== this.declaredManufacturer ||
            this.model !== this.declaredModel ||
            this.serialNumber !== this.declaredSerialNumber
        );
    }

    GetVisualDescription() {

        return this.visualDescription;
    }

    GetVisualClue() {

        return this.visualClue;
    }

}
