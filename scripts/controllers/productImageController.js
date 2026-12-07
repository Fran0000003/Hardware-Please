
export default class ProductImageController {

    constructor() {
        this.basePath = "resources/images/products/";

        this.productImages = {
            "Graphics Card": "gpu",
            "USB Drive": "usb",
            "Motherboard": "motherboard",
            "Router": "router"
        };
    }

    // Return the product image prefix.

    GetImagePrefix(product) {
        return this.productImages[product.type] || null;
    }

    // Return the original product image.

    GetDefaultImage(product, side = "front") {
        const prefix = this.GetImagePrefix(product);

        if (!prefix) return "";

        return `${this.basePath}${prefix}-${side}.png`;
    }

    // Select the image according to physical damage.

    GetImage(product, side = "front") {
        const prefix = this.GetImagePrefix(product);

        if (!prefix) return "";

        const variant = product.HasPhysicalDamage()
            ? "damaged-"
            : "";

        return `${this.basePath}${prefix}-${variant}${side}.png`;
    }

    // Load the image with fallback support.

    LoadImage(element, product, side = "front") {
        const imagePath = this.GetImage(product, side);
        const defaultPath = this.GetDefaultImage(product, side);

        element.onerror = () => {
            element.onerror = null;

            if (imagePath !== defaultPath) {
                element.src = defaultPath;
            }
        };

        if (imagePath) {
            element.src = imagePath;
        } else {
            element.removeAttribute("src");
        }
    }

}
