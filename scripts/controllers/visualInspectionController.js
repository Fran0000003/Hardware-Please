
export default class VisualInspectionController {

    constructor() {

        this.lastInspection = null;
        this.currentProduct = null;
        this.currentSide = "front";
        this.examinedZones = new Set();
        this.zones = [];
        this.currentConfiguration = null;

        // Inspection configurations for each product type.

        this.productConfigurations = {

            "Graphics Card": {

                imagePrefix: "gpu",

                zones: [

                    {
                        id: "fans",
                        name: "Ventiladores",
                        side: "front",
                        x: 35,
                        y: 45,
                        observation: "Compruebas el sistema de refrigeración."
                    },

                    {
                        id: "case",
                        name: "Carcasa",
                        side: "front",
                        x: 85,
                        y: 18,
                        source: "description"
                    },

                    {
                        id: "serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 59,
                        y: 55,
                        source: "clue"
                    },

                    {
                        id: "connector",
                        name: "Conector PCIe",
                        side: "back",
                        x: 43,
                        y: 86,
                        observation: "Examinas los contactos y las conexiones del componente."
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
                        x: 18,
                        y: 45,
                        observation: "Examinas los contactos metálicos del conector USB."
                    },

                    {
                        id: "usb-case",
                        name: "Carcasa",
                        side: "front",
                        x: 82,
                        y: 45,
                        source: "description"
                    },

                    {
                        id: "usb-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 60,
                        y: 48,
                        source: "clue"
                    },

                    {
                        id: "usb-joint",
                        name: "Unión del conector",
                        side: "back",
                        x: 29,
                        y: 48,
                        observation: "Compruebas la unión entre el conector y la carcasa en busca de manipulaciones."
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
                        x: 54,
                        y: 38,
                        source: "description"
                    },

                    {
                        id: "ram-slots",
                        name: "Ranuras de memoria RAM",
                        side: "front",
                        x: 80,
                        y: 35,
                        observation: "Examinas las ranuras de memoria RAM y sus contactos."
                    },

                    {
                        id: "motherboard-soldering",
                        name: "Soldaduras y circuito impreso",
                        side: "back",
                        x: 40,
                        y: 76,
                        source: "clue"
                    },

                    {
                        id: "motherboard-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 76,
                        y: 63,
                        observation: "Localizas la etiqueta de identificación para su comprobación."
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
                        x: 22,
                        y: 28,
                        observation: "Examinas las antenas y sus puntos de sujeción."
                    },

                    {
                        id: "router-case",
                        name: "Carcasa e indicadores LED",
                        side: "front",
                        x: 50,
                        y: 76,
                        source: "description"
                    },

                    {
                        id: "router-ports",
                        name: "Puertos Ethernet",
                        side: "back",
                        x: 48,
                        y: 83,
                        observation: "Compruebas los puertos WAN y LAN en busca de daños o modificaciones."
                    },

                    {
                        id: "router-serial",
                        name: "Etiqueta de identificación",
                        side: "back",
                        x: 76,
                        y: 83,
                        source: "clue"
                    }

                ]
            }

        };
    }

    // Check if a product supports interactive inspection.

    SupportsProduct(product) {

        return Boolean(
            product &&
            Object.hasOwn(
                this.productConfigurations,
                product.type
            )
        );
    }

    // Initialize the inspection for a new product.

    StartInspection(product) {

        this.currentProduct = product;
        this.currentSide = "front";
        this.examinedZones.clear();
        this.lastInspection = null;

        this.currentConfiguration =
            this.productConfigurations[product.type] || null;

        this.zones = this.currentConfiguration
            ? this.currentConfiguration.zones
            : [];
    }

    // Change the visible side of the product.

    RotateProduct() {

        this.currentSide =
            this.currentSide === "front"
                ? "back"
                : "front";

        return this.currentSide;
    }

    GetCurrentSide() {

        return this.currentSide;
    }

    // Return the correct image for the current product.

    GetCurrentImage() {

        if (!this.currentConfiguration) {

            return "";
        }

        const prefix =
            this.currentConfiguration.imagePrefix;

        return `resources/images/products/${prefix}-${this.currentSide}.png`;
    }

    // Return the zones located on the visible side.

    GetVisibleZones() {

        return this.zones.filter(
            zone => zone.side === this.currentSide
        );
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

        let observation = zone.observation || "";

        if (zone.source === "description") {

            observation =
                this.currentProduct.GetVisualDescription();

        } else if (zone.source === "clue") {

            observation =
                this.currentProduct.GetVisualClue();
        }

        return {

            id: zone.id,
            name: zone.name,
            observation: observation,
            completed: this.IsCompleted()

        };
    }

    // Check if a zone has already been examined.

    IsZoneExamined(zoneId) {

        return this.examinedZones.has(zoneId);
    }

    // Calculate the current inspection progress.

    GetProgress() {

        const total = this.zones.length;
        const examined = this.examinedZones.size;

        return {

            examined: examined,
            total: total,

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

    // Generate the final inspection result.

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
