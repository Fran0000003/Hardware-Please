
export default class RuleBookController {

    constructor() {

        this.currentDay = 1;

        // Official inspection rules.

        this.rules = [
            {
                id: 1,
                title: "Verificación documental",
                description: "El fabricante, el modelo y el número de serie deben coincidir con los datos declarados. Cualquier discrepancia será motivo de rechazo."
            },
            {
                id: 2,
                title: "Estado físico",
                description: "No se permite la entrada de mercancías con roturas, deformaciones, quemaduras u otros daños físicos graves."
            },
            {
                id: 3,
                title: "Desgaste superficial",
                description: "Se permiten pequeños arañazos y marcas de uso siempre que no comprometan la integridad del componente."
            },
            {
                id: 4,
                title: "Material prohibido",
                description: "Está prohibida la importación de microchips de uso militar restringido. Cualquier mercancía que contenga este material deberá ser rechazada."
            },
            {
                id: 5,
                title: "Escáner de contrabando",
                description: "Desplaza el ratón sobre la superficie de la mercancía para detectar objetos ocultos. El progreso se conservará al cerrar el escáner."
            },
            {
                id: 6,
                title: "Libertad de inspección",
                description: "No es obligatorio completar todas las comprobaciones antes de tomar una decisión. El inspector podrá utilizar las herramientas que considere necesarias."
            },
            {
                id: 7,
                title: "Responsabilidad económica",
                description: "El inspector comienza con 300 €. Cada decisión correcta proporciona 50 €. Cada decisión incorrecta supone una penalización de hasta 100 € y un error."
            },
            {
                id: 8,
                title: "Rachas de aciertos",
                description: "Cada tres decisiones correctas consecutivas se obtiene una bonificación adicional de 25 €. Una decisión incorrecta reinicia la racha."
            },
            {
                id: 9,
                title: "Jornadas de trabajo",
                description: "La partida consta de dos jornadas de ocho mercancías cada una. Dispones de cuatro minutos por jornada. El saldo, los errores y la racha de aciertos se conservan entre jornadas."
            },
            {
                id: 10,
                title: "Condiciones de victoria",
                description: "Para superar la partida deberás procesar las 16 mercancías dentro del tiempo establecido, mantener un saldo positivo y acumular menos de cinco errores."
            },
            {
                id: 11,
                title: "Condiciones de derrota",
                description: "La partida terminará si agotas el tiempo de una jornada, pierdes todo tu dinero o acumulas cinco errores."
            },
            {
                id: 12,
                title: "Pausa y gestión del tiempo",
                description: "Pulsa ESC desde la mesa para detener temporalmente la jornada. Se emitirán avisos cuando queden 60 y 30 segundos. Las inspecciones y la consulta del reglamento consumen tiempo si la partida no está pausada."
            }
        ];

        // Additional rules introduced on day two.

        this.additionalRules = [
            {
                id: 13,
                title: "Restricción de almacenamiento USB",
                description: "Queda prohibida la importación de memorias USB con capacidad superior a 128 GB. Las memorias de 128 GB o menos están permitidas siempre que cumplan el resto del reglamento.",
                effectiveDay: 2
            }
        ];
    }

    // Configure the current working day.

    SetDay(day) {

        if (!Number.isInteger(day) || day < 1) {
            return false;
        }

        this.currentDay = day;

        return true;
    }

    // Return the current working day.

    GetDay() {

        return this.currentDay;
    }

    // Return all active inspection rules.

    GetRules() {

        const activeRules = this.additionalRules.filter(
            rule => this.currentDay >= rule.effectiveDay
        );

        return [
            ...this.rules,
            ...activeRules
        ];
    }

    // Check whether new regulations are active.

    HasNewRegulations() {

        return this.currentDay >= 2;
    }

    // Return the current regulation version.

    GetVersion() {

        return this.HasNewRegulations()
            ? "5.1"
            : "5.0";
    }

    // Open the rule book.

    Open() {

        const modal =
            document.getElementById("rule-book");

        if (modal && !modal.open) {

            modal.showModal();
        }
    }

    // Close the rule book.

    Close() {

        const modal =
            document.getElementById("rule-book");

        if (modal?.open) {

            modal.close();
        }
    }

    // Render the official regulation update.

    RenderRegulationNotice() {

        if (!this.HasNewRegulations()) return "";

        return `
            <div class="rule-book-warning regulation-update">

                <strong>
                    AVISO OFICIAL — NUEVA NORMATIVA
                </strong>

                <p>
                    A partir de la segunda jornada queda
                    prohibida la importación de memorias USB
                    con capacidad superior a 128 GB.
                </p>

                <p>
                    Consulta la norma 13 antes de tomar
                    cualquier decisión.
                </p>

                <strong class="regulation-effective">
                    EN VIGOR DESDE EL DÍA 02
                </strong>

            </div>
        `;
    }

    // Render an individual inspection rule.

    RenderRule(rule) {

        const isNew = Boolean(rule.effectiveDay);

        return `
            <div class="rule-item ${isNew ? "new-rule" : ""}">

                ${isNew ? `
                    <span class="new-rule-label">
                        NUEVA NORMATIVA
                    </span>
                ` : ""}

                <h3>
                    ${rule.id}. ${rule.title}
                </h3>

                <p>${rule.description}</p>

            </div>
        `;
    }

    // Render general inspector responsibilities.

    RenderWarning() {

        return `
            <div class="rule-book-warning">

                <strong>
                    RESPONSABILIDAD DEL INSPECTOR
                </strong>

                <p>
                    Rechaza cualquier mercancía que incumpla
                    alguna de las normas establecidas.
                </p>

                <p>
                    Una mercancía aparentemente correcta
                    puede contener material prohibido.
                </p>

                <p>
                    Los pequeños desperfectos superficiales
                    no son motivo de rechazo.
                </p>

                <p>
                    Utiliza las herramientas de forma inteligente.
                    Cada segundo cuenta.
                </p>

                <p>
                    Las normas deben aplicarse independientemente
                    de las peticiones del transportista.
                </p>

                <p>
                    Consulta siempre la normativa vigente.
                    La decisión final será responsabilidad
                    del inspector.
                </p>

            </div>
        `;
    }

    // Generate the rule book interface.

    Render() {

        return `
            <dialog id="rule-book" class="rule-book">

                <div class="rule-book-header">

                    <span>DOCUMENTO OFICIAL</span>

                    <h2>REGLAMENTO DE INSPECCIÓN</h2>

                    <p>
                        AGENCIA INTERNACIONAL
                        DE CONTROL TECNOLÓGICO
                    </p>

                    <p>
                        NORMATIVA OPERATIVA —
                        REVISIÓN ${this.GetVersion()}
                    </p>

                    <p class="rule-book-day">

                        JORNADA ${String(this.currentDay)
                            .padStart(2, "0")}

                    </p>

                </div>

                <div class="rule-book-content">

                    ${this.RenderRegulationNotice()}

                    ${this.GetRules()
                        .map(rule => this.RenderRule(rule))
                        .join("")}

                    ${this.RenderWarning()}

                </div>

                <button
                    id="close-rule-book-button"
                    type="button"
                    class="btn-primary">

                    CERRAR REGLAMENTO

                </button>

            </dialog>
        `;
    }

}
