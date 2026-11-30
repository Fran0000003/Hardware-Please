export default class RuleBookController {

    constructor() {

        this.rules = [
            {
                title: "01. Fabricante",
                description: "El fabricante del producto debe coincidir con el indicado en la documentación."
            },
            {
                title: "02. Modelo",
                description: "El modelo real del producto debe coincidir con el modelo declarado."
            },
            {
                title: "03. Número de serie",
                description: "El número de serie debe coincidir exactamente con el documento de importación."
            },
            {
                title: "04. Funcionamiento",
                description: "No se permite la entrada de componentes defectuosos."
            },
            {
                title: "05. Legalidad",
                description: "Está prohibida la entrada de productos identificados como ilegales."
            }
        ];
    }

    GetRules() {

        return this.rules;
    }

    Open() {

        const ruleBook = document.getElementById("rule-book");

        ruleBook.showModal();
    }

    Close() {

        const ruleBook = document.getElementById("rule-book");

        ruleBook.close();
    }

    Render() {

        return `
            <dialog id="rule-book" class="rule-book">

                <div class="rule-book-header">
                    <span>DOCUMENTO OFICIAL</span>
                    <h2>Reglamento de inspección</h2>
                    <p>International Technology Control Agency</p>
                </div>

                <div class="rule-book-content">

                    ${this.rules.map(rule => `
                        <article class="rule-item">
                            <h3>${rule.title}</h3>
                            <p>${rule.description}</p>
                        </article>
                    `).join("")}

                    <div class="rule-book-warning">
                        <strong>IMPORTANTE</strong>
                        <p>
                            Si un producto incumple cualquiera de estas
                            normas, deberá ser rechazado.
                        </p>
                        <p>
                            Utiliza la inspección visual para identificar
                            posibles irregularidades.
                        </p>
                    </div>

                </div>

                <button id="close-rule-book-button"
                        class="btn-primary">
                    CERRAR REGLAMENTO
                </button>

            </dialog>
        `;
    }

}