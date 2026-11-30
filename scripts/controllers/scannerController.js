
export default class ScannerController {

    constructor() {

        this.lastScan = null;
        this.currentProduct = null;
        this.completedTests = new Map();

        // Available diagnostic tests.

        this.tests = [

            {
                id: "electronic",
                name: "Diagnóstico electrónico",
                description: "Comprobación del funcionamiento del componente.",
                duration: 2500
            },

            {
                id: "connections",
                name: "Análisis de conexiones",
                description: "Análisis de la estructura y las conexiones del componente.",
                duration: 2000
            },

            {
                id: "authorization",
                name: "Control de autorización",
                description: "Consulta del registro de mercancías autorizadas.",
                duration: 1500
            }

        ];

        // Product images used by the scanner.

        this.productImages = {

            "Graphics Card": "gpu-front.png",
            "USB Drive": "usb-front.png",
            "Motherboard": "motherboard-front.png",
            "Router": "router-front.png"

        };
    }

    // Initialize the scanner for a new product.

    StartScan(product) {

        this.currentProduct = product;
        this.completedTests.clear();
        this.lastScan = null;
    }

    // Return the image of the current component.

    GetProductImage() {

        if (!this.currentProduct) {

            return "";
        }

        const image =
            this.productImages[this.currentProduct.type];

        return image
            ? `resources/images/products/${image}`
            : "";
    }

    // Return all available diagnostic tests.

    GetTests() {

        return this.tests;
    }

    // Return a specific diagnostic test.

    GetTest(testId) {

        return this.tests.find(
            test => test.id === testId
        ) || null;
    }

    // Check if a test has already been completed.

    IsTestCompleted(testId) {

        return this.completedTests.has(testId);
    }

    // Execute a diagnostic test.

    RunTest(testId) {

        if (!this.currentProduct) {

            return null;
        }

        const test = this.GetTest(testId);

        if (!test) {

            return null;
        }

        if (this.IsTestCompleted(testId)) {

            return this.GetTestResult(testId);
        }

        let result = null;

        switch (testId) {

            case "electronic":

                result = this.RunElectronicTest();

                break;

            case "connections":

                result = this.RunConnectionsTest();

                break;

            case "authorization":

                result = this.RunAuthorizationTest();

                break;
        }

        if (!result) {

            return null;
        }

        const testResult = {

            id: test.id,
            name: test.name,
            status: result.status,
            message: result.message,
            completed: true

        };

        this.completedTests.set(
            testId,
            testResult
        );

        return testResult;
    }

    // Check the electronic condition of the product.

    RunElectronicTest() {

        const isDefective =
            this.currentProduct.IsDefective();

        return {

            status: isDefective
                ? "warning"
                : "normal",

            message: isDefective

                ? "Se han detectado irregularidades en la respuesta electrónica."

                : "Respuesta electrónica dentro de los parámetros normales."

        };
    }

    // Examine the general condition of the component.

    RunConnectionsTest() {

        const isDefective =
            this.currentProduct.IsDefective();

        return {

            status: isDefective
                ? "warning"
                : "normal",

            message: isDefective

                ? "Se han detectado anomalías. Se recomienda revisar el estado físico del componente."

                : "No se han detectado anomalías durante el análisis."

        };
    }

    // Check the product authorization status.

    RunAuthorizationTest() {

        const isIllegal =
            this.currentProduct.IsIllegal();

        return {

            status: isIllegal
                ? "warning"
                : "normal",

            message: isIllegal

                ? "El identificador del componente presenta restricciones en el registro de mercancías."

                : "El identificador del componente figura en el registro de mercancías autorizadas."

        };
    }

    // Return the result of a completed test.

    GetTestResult(testId) {

        return this.completedTests.get(testId) || null;
    }

    // Return every completed diagnostic result.

    GetCompletedTests() {

        return Array.from(
            this.completedTests.values()
        );
    }

    // Calculate the overall diagnostic progress.

    GetProgress() {

        const completed =
            this.completedTests.size;

        const total =
            this.tests.length;

        return {

            completed: completed,

            total: total,

            percentage: Math.round(
                completed / total * 100
            )

        };
    }

    // Check if all diagnostic tests are completed.

    IsCompleted() {

        return this.currentProduct !== null &&
            this.tests.every(
                test => this.IsTestCompleted(test.id)
            );
    }

    // Generate the final interactive diagnostic report.

    CompleteScan() {

        if (!this.IsCompleted()) {

            return null;
        }

        const originalResult =
            this.ScanProduct(
                this.currentProduct
            );

        this.lastScan = {

            ...originalResult,

            completed: true,

            tests: this.GetCompletedTests(),

            totalTests: this.tests.length,

            completedTests: this.completedTests.size,

            anomalies: this.GetCompletedTests().filter(
                test => test.status === "warning"
            ).length

        };

        return this.lastScan;
    }

    // Original scanner method for compatibility.

    ScanProduct(product) {

        const isFunctional =
            !product.IsDefective();

        const isAuthorized =
            !product.IsIllegal();

        const result = {

            productId: product.id,

            isFunctional: isFunctional,

            hasDamage: !isFunctional,

            isAuthorized: isAuthorized,

            message: isFunctional

                ? "No se han detectado defectos físicos."

                : "Se han detectado anomalías en el componente.",

            authorizationMessage: isAuthorized

                ? "El componente está autorizado."

                : "Se ha detectado un componente no autorizado."

        };

        this.lastScan = result;

        return result;
    }

    // Return the last diagnostic report.

    GetLastScan() {

        return this.lastScan;
    }

}
