
import Product from "../types/product.js";

export default class ProductController {

    constructor() {

        this.products = [];
    }

    async LoadProducts() {

        try {

            const response = await fetch("./data/products.json");

            if (!response.ok) {
                throw new Error("Unable to load products.json");
            }

            const data = await response.json();

            this.products = data.map(product => {

                return new Product(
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
                    product.price
                );

            });

            console.log("Products loaded:", this.products.length);

            return this.products;

        } catch (error) {

            console.error("Error loading products:", error);

            return [];

        }
    }

    GetAllProducts() {

        return this.products;
    }

    GetProductById(id) {

        return this.products.find(product => product.id === id);
    }

}
