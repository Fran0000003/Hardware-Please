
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
        price,
        physicalDamage = condition === "defective",
        electronicFault = false,
        connectionFault = false,
        cosmeticWear = false,
        hiddenItems = null,
        capacityGB = null
    ) {

        // Product identification.

        this.id = id;
        this.type = type;

        // Actual product information.

        this.manufacturer = manufacturer;
        this.model = model;
        this.serialNumber = serialNumber;
        this.capacityGB = capacityGB;

        // Declared documentation.

        this.declaredManufacturer = declaredManufacturer;
        this.declaredModel = declaredModel;
        this.declaredSerialNumber = declaredSerialNumber;

        // Product condition.

        this.condition = condition;
        this.physicalDamage = physicalDamage;
        this.cosmeticWear = cosmeticWear;

        // Legacy compatibility.

        this.electronicFault = electronicFault;
        this.connectionFault = connectionFault;

        // Visual inspection information.

        this.visualDescription = visualDescription;
        this.visualClue = visualClue;
        this.price = price;

        // Hidden product content.

        this.hiddenItems = Array.isArray(hiddenItems)
            ? hiddenItems
            : illegal
                ? [{
                    id: "contraband-1",
                    type: "contraband",
                    name: "Material prohibido",
                    description: "Material tecnológico no autorizado.",
                    x: 65,
                    y: 45
                }]
                : [];

        this.illegal = this.HasContraband();
    }

    // Return all product information.

    GetInformation() {

        return {

            id: this.id,
            type: this.type,

            manufacturer: this.manufacturer,
            model: this.model,
            serialNumber: this.serialNumber,
            capacityGB: this.capacityGB,

            declaredManufacturer: this.declaredManufacturer,
            declaredModel: this.declaredModel,
            declaredSerialNumber: this.declaredSerialNumber,

            condition: this.condition,
            physicalDamage: this.physicalDamage,
            cosmeticWear: this.cosmeticWear,

            electronicFault: this.electronicFault,
            connectionFault: this.connectionFault,

            illegal: this.IsIllegal(),
            hiddenItems: this.GetHiddenItems(),

            visualDescription: this.visualDescription,
            visualClue: this.visualClue,

            price: this.price
        };
    }

    // Check physical product condition.

    HasPhysicalDamage() {
        return this.physicalDamage;
    }

    HasCosmeticWear() {
        return this.cosmeticWear;
    }

    IsDefective() {
        return this.HasPhysicalDamage();
    }

    // Legacy compatibility methods.

    HasElectronicFault() {
        return this.electronicFault;
    }

    HasConnectionFault() {
        return this.connectionFault;
    }

    // Check whether the product is a USB drive.

    IsUSBDrive() {
        return this.type === "USB Drive";
    }

    // Return the storage capacity.

    GetCapacity() {
        return this.capacityGB;
    }

    // Check storage restrictions for the current day.

    HasCapacityRestriction(day = 1) {

        return day >= 2 &&
            this.IsUSBDrive() &&
            Number.isFinite(this.capacityGB) &&
            this.capacityGB > 128;
    }

    // Return hidden product content.

    GetHiddenItems() {

        return this.hiddenItems.map(item => ({
            ...item
        }));
    }

    // Check for prohibited material.

    HasContraband() {

        return this.hiddenItems.some(
            item => item.type === "contraband"
        );
    }

    // Check for a secret note.

    HasSecretNote() {

        return this.hiddenItems.some(
            item => item.type === "note"
        );
    }

    // Check for hidden illegal content.

    IsIllegal() {
        return this.HasContraband();
    }

    // Check documentation discrepancies.

    HasDocumentDiscrepancies() {

        return (
            this.manufacturer !== this.declaredManufacturer ||
            this.model !== this.declaredModel ||
            this.serialNumber !== this.declaredSerialNumber
        );
    }

    // Check whether the product must be rejected.

    MustBeRejected(day = 1) {

        return (
            this.HasPhysicalDamage() ||
            this.HasDocumentDiscrepancies() ||
            this.HasContraband() ||
            this.HasCapacityRestriction(day)
        );
    }

    // Return visual inspection information.

    GetVisualDescription() {
        return this.visualDescription;
    }

    GetVisualClue() {
        return this.visualClue;
    }

}
