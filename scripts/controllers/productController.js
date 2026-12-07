
import Product from "../types/product.js";

export default class ProductController {

    constructor() {

        this.products = [];
    }

    // Load products from the JSON file.

    async LoadProducts() {

        try {

            const response = await fetch("./data/products.json");

            if (!response.ok) {
                throw new Error("Unable to load products.json");
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Invalid product data");
            }

            // Validate USB storage capacity.

            const invalidProduct = data.find(product =>
                product.type === "USB Drive" &&
                (
                    !Number.isFinite(product.capacityGB) ||
                    product.capacityGB <= 0
                )
            );

            if (invalidProduct) {

                throw new Error(
                    `Invalid USB capacity: product ${invalidProduct.id}`
                );
            }

            // Create product instances.

            this.products = data.map(product => new Product(
                product.id,
                product.type,
                product.manufacturer,
                product.model,
                product.serialNumber,
                product.declaredManufacturer,
                product.declaredModel,
                product.declaredSerialNumber,
                product.condition,
                product.illegal,
                product.visualDescription,
                product.visualClue,
                product.price,
                product.physicalDamage,
                product.electronicFault ?? false,
                product.connectionFault ?? false,
                product.cosmeticWear ?? false,
                product.hiddenItems ?? null,
                product.capacityGB ?? null
            ));

            console.log("Products loaded:", this.products.length);

            return this.products;

        } catch (error) {

            console.error("Error loading products:", error);

            this.products = [];

            return [];
        }
    }

    // Return all available products.

    GetAllProducts() {
        return this.products;
    }

    // Find a product by its identifier.

    GetProductById(id) {

        return this.products.find(
            product => product.id === id
        );
    }

}
