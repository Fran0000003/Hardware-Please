
import ProductImageController from "./productImageController.js";

export default class ScannerController {

    constructor() {
        this.currentProduct = null;
        this.lastScan = null;

        this.columns = 8;
        this.rows = 6;

        this.scannedCells = new Set();
        this.detectedItems = new Map();

        this.hiddenItems = [];

        this.imageController = new ProductImageController();
    }

    // Prepare a new product scan.

    StartScan(product) {
        this.Reset();

        this.currentProduct = product;

        this.hiddenItems = this.GetHiddenItems(product);
    }

    // Load hidden content from the product.

    GetHiddenItems(product) {
        if (!product) return [];

        const items =
            typeof product.GetHiddenItems === "function"
                ? product.GetHiddenItems()
                : product.hiddenItems;

        if (Array.isArray(items)) {

            return items.filter(item =>
                ["contraband", "note"].includes(item.type) &&
                Number.isFinite(item.x) &&
                Number.isFinite(item.y) &&
                item.x >= 0 && item.x <= 100 &&
                item.y >= 0 && item.y <= 100
            );
        }

        // Temporary compatibility with existing products.

        if (product.IsIllegal?.()) {

            return [
                {
                    id: "contraband-1",
                    type: "contraband",
                    name: "Material prohibido",
                    description: "Material tecnológico no autorizado.",
                    x: 65,
                    y: 45
                }
            ];
        }

        return [];
    }

    // Return the current product image.

    GetProductImage() {
        if (!this.currentProduct) return "";

        return this.imageController.GetImage(
            this.currentProduct,
            "front"
        );
    }

    // Load the product image with fallback support.

    LoadProductImage(element) {
        if (!this.currentProduct || !element) return;

        this.imageController.LoadImage(
            element,
            this.currentProduct,
            "front"
        );
    }

    // Convert a percentage position into a grid cell.

    GetCell(x, y) {
        const column = Math.min(
            this.columns - 1,
            Math.floor(x / 100 * this.columns)
        );

        const row = Math.min(
            this.rows - 1,
            Math.floor(y / 100 * this.rows)
        );

        return row * this.columns + column;
    }

    // Scan a position on the product surface.

    ScanPosition(x, y) {
        if (!this.currentProduct) return null;

        if (
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            x < 0 || x > 100 ||
            y < 0 || y > 100
        ) {
            return null;
        }

        const cell = this.GetCell(x, y);

        const isNewCell =
            !this.scannedCells.has(cell);

        this.scannedCells.add(cell);

        const newItems = [];

        // Reveal hidden content inside the scanned cell.

        this.hiddenItems.forEach((item, index) => {

            const itemId = item.id ?? `item-${index}`;

            if (this.detectedItems.has(itemId)) {
                return;
            }

            const itemCell =
                this.GetCell(item.x, item.y);

            if (cell === itemCell) {

                const detectedItem = {
                    ...item,
                    id: itemId
                };

                this.detectedItems.set(
                    itemId,
                    detectedItem
                );

                newItems.push(detectedItem);
            }

        });

        const completed = this.IsCompleted();

        if (completed) {
            this.CompleteScan();
        }

        return {
            cell,
            isNewCell,
            newItems,
            progress: this.GetProgress(),
            completed
        };
    }

    // Return the scanned surface.

    GetScannedCells() {
        return Array.from(this.scannedCells);
    }

    // Return all discovered hidden items.

    GetDetectedItems() {
        return Array.from(
            this.detectedItems.values()
        );
    }

    // Check whether prohibited material was discovered.

    HasDetectedContraband() {
        return this.GetDetectedItems().some(
            item => item.type === "contraband"
        );
    }

    // Check whether a secret note was discovered.

    HasDetectedNote() {
        return this.GetDetectedItems().some(
            item => item.type === "note"
        );
    }

    // Return the number of detected hidden items.

    GetAnomalies() {
        return this.detectedItems.size;
    }

    // Calculate scanned surface progress.

    GetProgress() {
        const completed = this.scannedCells.size;
        const total = this.columns * this.rows;

        return {
            completed,
            total,
            percentage: Math.round(
                completed / total * 100
            ),
            anomalies: this.GetAnomalies()
        };
    }

    // Check if the entire surface was scanned.

    IsCompleted() {
        return this.currentProduct !== null &&
            this.scannedCells.size ===
            this.columns * this.rows;
    }

    // Generate the scanner report.

    CompleteScan() {
        if (!this.IsCompleted()) return null;

        if (this.lastScan) return this.lastScan;

        const hasContraband =
            this.HasDetectedContraband();

        const hasNote =
            this.HasDetectedNote();

        const progress =
            this.GetProgress();

        let message = "No se ha detectado contenido oculto.";

        if (hasContraband && hasNote) {

            message =
                "Material prohibido y nota secreta detectados.";

        } else if (hasContraband) {

            message =
                "Se ha detectado material prohibido.";

        } else if (hasNote) {

            message =
                "Se ha encontrado una nota oculta.";
        }

        this.lastScan = {
            productId: this.currentProduct.id,

            completed: true,

            hasContraband,
            hasNote,

            detectedItems: this.GetDetectedItems(),

            scannedCells: this.GetScannedCells(),

            totalCells: progress.total,

            percentage: progress.percentage,

            anomalies: progress.anomalies,

            // Temporary compatibility with Game.

            completedTests: progress.completed,
            totalTests: progress.total,

            message
        };

        return this.lastScan;
    }

    // Return the last completed scanner report.

    GetLastScan() {
        return this.lastScan;
    }

    // Reset the scanner.

    Reset() {
        this.currentProduct = null;
        this.lastScan = null;

        this.hiddenItems = [];

        this.scannedCells.clear();
        this.detectedItems.clear();
    }

}
