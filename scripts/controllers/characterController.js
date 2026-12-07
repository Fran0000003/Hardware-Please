
export default class CharacterController {

    constructor() {

        this.currentCharacter = null;
        this.previousCharacterId = null;
        this.impatienceLevel = 0;

        // Available characters and their dialogues.

        this.characters = [
            {
                id: "merchant",
                image: "merchant.png",

                greetings: [
                    "Buenos días, inspector. Aquí tiene la documentación.",
                    "Espero que tenga una buena jornada.",
                    "Traigo una pequeña entrega para la ciudad.",
                    "Todo está preparado para la inspección."
                ],

                impatient: [
                    "Disculpe, ¿falta mucho?",
                    "Tengo otras entregas pendientes.",
                    "Espero llegar a tiempo al almacén."
                ],

                angry: [
                    "Voy a perder toda la mañana aquí.",
                    "Mis clientes están esperando.",
                    "Nunca habían tardado tanto en revisarme."
                ],

                approved: [
                    "Muchas gracias. Que tenga un buen día.",
                    "Perfecto, continuaré con mi entrega."
                ],

                rejected: [
                    "Vaya, tendré que revisar la mercancía.",
                    "Entiendo. Volveré cuando esté solucionado."
                ]
            },
            {
                id: "smuggler",
                image: "smuggler.png",

                greetings: [
                    "Buenas. Aquí tiene los documentos.",
                    "¿Podemos terminar pronto?",
                    "Me han encargado transportar esta mercancía.",
                    "No tengo mucho tiempo, inspector."
                ],

                impatient: [
                    "¿Es necesario revisar tantas cosas?",
                    "Vamos, es una entrega normal.",
                    "¿No podemos acelerar el trámite?"
                ],

                angry: [
                    "¡Llevo demasiado tiempo esperando!",
                    "¿Qué problema tiene con mi mercancía?",
                    "Esto empieza a parecerme una pérdida de tiempo."
                ],

                approved: [
                    "Bien. Ya era hora.",
                    "Gracias por su tiempo."
                ],

                rejected: [
                    "Esto va a complicar mi entrega.",
                    "De acuerdo. Tendré que volver."
                ]
            },
            {
                id: "businessman",
                image: "businessman.png",

                greetings: [
                    "Tengo una entrega pendiente.",
                    "Espero que esto no se demore demasiado.",
                    "Mi empresa necesita recibir esta mercancía hoy.",
                    "Buenos días. El tiempo es dinero, inspector."
                ],

                impatient: [
                    "Cada minuto de retraso me cuesta dinero.",
                    "¿Podría trabajar un poco más rápido?",
                    "Tengo una reunión en unos minutos."
                ],

                angry: [
                    "¡Esto es completamente inaceptable!",
                    "Presentaré una queja si continúa así.",
                    "Mi empresa no puede permitirse estos retrasos."
                ],

                approved: [
                    "Excelente. Ha sido usted eficiente.",
                    "Perfecto. Mis clientes estarán satisfechos."
                ],

                rejected: [
                    "Esto supondrá pérdidas para mi empresa.",
                    "Tendré que hablar con mis proveedores."
                ]
            },
            {
                id: "informant",
                image: "informant.png",

                greetings: [
                    "Aquí tiene la mercancía y los documentos.",
                    "Hoy hay bastante movimiento en la frontera.",
                    "Buenas, inspector. Continúe con su trabajo.",
                    "Espero que todo esté en orden."
                ],

                impatient: [
                    "Será mejor que no tardemos demasiado.",
                    "Hay demasiada gente esperando.",
                    "¿Ha encontrado algún problema?"
                ],

                angry: [
                    "No me gusta permanecer tanto tiempo aquí.",
                    "Estamos llamando demasiado la atención.",
                    "Necesito continuar mi camino."
                ],

                approved: [
                    "Gracias. Nos volveremos a ver.",
                    "Que tenga una jornada tranquila."
                ],

                rejected: [
                    "Comprendo. Hasta otra ocasión.",
                    "De acuerdo. No insistiré."
                ]
            }
        ];

        // Special story dialogues.

        this.specialDialogues = {

            auroraContact:
                "Buenos días, inspector. ¿Ha visto alguna vez una aurora?",

            bribeOffer:
                "Le ofrezco 300 euros. Selle el documento y deje pasar mi mercancía.",

            bribeAccepted:
                "Sabía que podía confiar en usted.",

            bribeIgnored:
                "Una lástima. Podríamos haber llegado a un acuerdo.",

            bribeApproved:
                "Ha sido un placer hacer negocios con usted.",

            bribeRejected:
                "Esto no era parte de nuestro acuerdo."

        };
    }

    // Select a random array element.

    GetRandomItem(items) {

        if (!Array.isArray(items) || items.length === 0) {
            return null;
        }

        return items[Math.floor(Math.random() * items.length)];
    }

    // Find a character by identifier.

    GetCharacterById(id) {

        return this.characters.find(
            character => character.id === id
        ) || null;
    }

    // Select a character independently of the product.

    SelectCharacter(characterId = null) {

        let character = characterId
            ? this.GetCharacterById(characterId)
            : null;

        if (!character) {

            const availableCharacters =
                this.characters.filter(
                    item => item.id !== this.previousCharacterId
                );

            character = this.GetRandomItem(
                availableCharacters.length > 0
                    ? availableCharacters
                    : this.characters
            );
        }

        if (!character) return null;

        this.currentCharacter = {
            ...character,
            dialogue: this.GetRandomItem(character.greetings)
        };

        this.previousCharacterId = character.id;
        this.impatienceLevel = 0;

        return this.currentCharacter;
    }

    // Return the current character.

    GetCurrentCharacter() {

        return this.currentCharacter;
    }

    // Change the current dialogue.

    SetDialogue(message) {

        if (!this.currentCharacter) return;

        this.currentCharacter.dialogue =
            String(message ?? "");
    }

    // Calculate impatience according to the waiting time.

    GetImpatienceLevel(seconds) {

        if (!Number.isFinite(seconds)) return 0;

        if (seconds >= 30) return 2;
        if (seconds >= 15) return 1;

        return 0;
    }

    // Update impatience only when reaching a new level.

    UpdateImpatience(seconds) {

        if (!this.currentCharacter) return null;

        const level = this.GetImpatienceLevel(seconds);

        if (level <= this.impatienceLevel) {
            return null;
        }

        this.impatienceLevel = level;

        const dialogues = level === 2
            ? this.currentCharacter.angry
            : this.currentCharacter.impatient;

        const message = this.GetRandomItem(dialogues);

        if (!message) return null;

        this.SetDialogue(message);

        return {
            level,
            message,
            mood: level === 2 ? "angry" : "impatient"
        };
    }

    // Return a reaction to the player's decision.

    GetReaction(decision) {

        if (!this.currentCharacter) return "";

        if (decision === "approve") {

            return this.GetRandomItem(
                this.currentCharacter.approved
            ) || "";
        }

        if (decision === "reject") {

            return this.GetRandomItem(
                this.currentCharacter.rejected
            ) || "";
        }

        return "";
    }

    // Return a special story dialogue.

    GetSpecialDialogue(dialogueId) {

        return this.specialDialogues[dialogueId] || "";
    }

    // Reset the current character.

    Reset() {

        this.currentCharacter = null;
        this.impatienceLevel = 0;
    }

}
