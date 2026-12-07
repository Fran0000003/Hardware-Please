
import ProductImageController from "./productImageController.js";

export default class VisualInspectionController {

    constructor() {
        this.lastInspection = null;
        this.currentProduct = null;
        this.currentSide = "front";
        this.examinedZones = new Set();
        this.zones = [];
        this.currentConfiguration = null;

        this.imageController = new ProductImageController();

        // Inspection configurations for each product type.

        this.productConfigurations = {

            "Graphics Card": {
                imagePrefix: "gpu",
                zones: [
                    {
                        id: "fans",
                        name: "Ventiladores",
                        side: "front",
                        x: 35, y: 45,
                        observation: "Los ventiladores no presentan daños visibles.",
                        damagedObservation: "Se observan aspas deterioradas en el sistema de refrigeración."
                    },
                    {
                        id: "case",
                        name: "Carcasa",
                        side: "front",
                        x: 85, y: 18,
                        source: "description",
                        damagedObservation: "La carcasa presenta grietas y signos de deterioro."
                    },
                    {
                        id: "serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 59, y: 55,
                        source: "clue"
                    },
                    {
                        id: "connector",
                        name: "Conector PCIe",
                        side: "back",
                        x: 43, y: 86,
                        observation: "Los contactos metálicos presentan un aspecto normal.",
                        damagedObservation: "Algunos contactos presentan marcas de quemaduras y desgaste."
                    }
                ]
            },

            "USB Drive": {
                imagePrefix: "usb",
                zones: [
                    {
                        id: "usb-connector",
                        name: "Conector USB",
                        side: "front",
                        x: 18, y: 45,
                        observation: "El conector USB no presenta deformaciones visibles.",
                        damagedObservation: "El conector metálico presenta signos de deterioro."
                    },
                    {
                        id: "usb-case",
                        name: "Carcasa",
                        side: "front",
                        x: 82, y: 45,
                        source: "description",
                        damagedObservation: "Se observan grietas en la carcasa de plástico."
                    },
                    {
                        id: "usb-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 60, y: 48,
                        source: "clue"
                    },
                    {
                        id: "usb-joint",
                        name: "Unión del conector",
                        side: "back",
                        x: 29, y: 48,
                        observation: "La unión entre el conector y la carcasa parece estable.",
                        damagedObservation: "La unión entre el conector y la carcasa está deteriorada."
                    }
                ]
            },

            "Motherboard": {
                imagePrefix: "motherboard",
                zones: [
                    {
                        id: "cpu-socket",
                        name: "Socket del procesador",
                        side: "front",
                        x: 54, y: 38,
                        source: "description",
                        damagedObservation: "Se observan varios pines doblados en el socket del procesador."
                    },
                    {
                        id: "ram-slots",
                        name: "Ranuras de memoria RAM",
                        side: "front",
                        x: 80, y: 35,
                        observation: "Las ranuras de memoria RAM no presentan daños visibles."
                    },
                    {
                        id: "motherboard-soldering",
                        name: "Soldaduras y circuito impreso",
                        side: "back",
                        x: 40, y: 76,
                        source: "clue"
                    },
                    {
                        id: "motherboard-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 76, y: 63,
                        observation: "Localizas la etiqueta de identificación para su comprobación.",
                        damagedObservation: "La etiqueta presenta signos de desgaste."
                    }
                ]
            },

            "Router": {
                imagePrefix: "router",
                zones: [
                    {
                        id: "router-antennas",
                        name: "Antenas",
                        side: "front",
                        x: 22, y: 28,
                        observation: "Las antenas no presentan daños visibles.",
                        damagedObservation: "Una de las antenas presenta una fractura visible."
                    },
                    {
                        id: "router-case",
                        name: "Carcasa e indicadores LED",
                        side: "front",
                        x: 50, y: 76,
                        source: "description",
                        damagedObservation: "La carcasa presenta arañazos y signos de deterioro."
                    },
                    {
                        id: "router-ports",
                        name: "Puertos Ethernet",
                        side: "back",
                        x: 48, y: 83,
                        observation: "Los puertos WAN y LAN presentan un aspecto normal.",
                        damagedObservation: "Uno de los puertos Ethernet presenta daños físicos."
                    },
                    {
                        id: "router-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 76, y: 83,
                        source: "clue"
                    }
                ]
            }

        };
    }

    // Check if the product supports interactive inspection.

    SupportsProduct(product) {
        return Boolean(
            product &&
            Object.hasOwn(this.productConfigurations, product.type)
        );
    }

    // Initialize a new inspection.

    StartInspection(product) {
        this.currentProduct = product;
        this.currentSide = "front";
        this.examinedZones.clear();
        this.lastInspection = null;

        this.currentConfiguration =
            this.productConfigurations[product.type] || null;

        this.zones = this.currentConfiguration?.zones || [];
    }

    // Change the visible side of the product.

    RotateProduct() {
        this.currentSide =
            this.currentSide === "front" ? "back" : "front";

        return this.currentSide;
    }

    GetCurrentSide() {
        return this.currentSide;
    }

    // Return the image according to the product condition.

    GetCurrentImage() {
        if (!this.currentProduct) return "";

        return this.imageController.GetImage(
            this.currentProduct,
            this.currentSide
        );
    }

    // Return the original image as a fallback.

    GetDefaultImage() {
        if (!this.currentProduct) return "";

        return this.imageController.GetDefaultImage(
            this.currentProduct,
            this.currentSide
        );
    }

    // Load the current image with fallback support.

    LoadCurrentImage(element) {
        if (!this.currentProduct || !element) return;

        this.imageController.LoadImage(
            element,
            this.currentProduct,
            this.currentSide
        );
    }

    // Return the zones on the visible side.

    GetVisibleZones() {
        return this.zones.filter(
            zone => zone.side === this.currentSide
        );
    }

    // Determine the observation according to physical damage.

    GetZoneObservation(zone) {
        const product = this.currentProduct;

        if (product.HasPhysicalDamage() && zone.damagedObservation) {
            return zone.damagedObservation;
        }

        switch (zone.source) {
            case "description":
                return product.GetVisualDescription();

            case "clue":
                return product.GetVisualClue();

            default:
                return zone.observation || "";
        }
    }

    // Examine an interactive zone.

    ExamineZone(zoneId) {
        const zone = this.zones.find(
            zone => zone.id === zoneId
        );

        if (!zone || zone.side !== this.currentSide) {
            return null;
        }

        this.examinedZones.add(zoneId);

        return {
            id: zone.id,
            name: zone.name,
            observation: this.GetZoneObservation(zone),
            completed: this.IsCompleted()
        };
    }

    // Check if a zone has already been examined.

    IsZoneExamined(zoneId) {
        return this.examinedZones.has(zoneId);
    }

    // Calculate inspection progress.

    GetProgress() {
        const total = this.zones.length;
        const examined = this.examinedZones.size;

        return {
            examined,
            total,
            percentage: total > 0
                ? Math.round(examined / total * 100)
                : 0
        };
    }

    // Check if every inspection zone has been examined.

    IsCompleted() {
        return this.zones.length > 0 &&
            this.examinedZones.size === this.zones.length;
    }

    // Complete the interactive inspection.

    CompleteInspection() {
        if (!this.currentProduct || !this.IsCompleted()) {
            return null;
        }

        return this.ExamineProduct(this.currentProduct);
    }

    // Generate the final inspection report.

    ExamineProduct(product) {
        const result = {
            productId: product.id,
            description: product.GetVisualDescription(),
            clue: product.GetVisualClue(),
            completed: true
        };

        this.lastInspection = result;

        return result;
    }

    GetLastInspection() {
        return this.lastInspection;
    }

}
