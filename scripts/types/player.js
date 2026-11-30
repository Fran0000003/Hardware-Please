
export default class Player {

    constructor(name = "Inspector") {

        this.name = name;
        this.money = 1000;
        this.errors = 0;
        this.maxErrors = 5;
        this.inspectedProducts = 0;
    }

    AddMoney(amount) {

        this.money += amount;
    }

    RemoveMoney(amount) {

        this.money -= amount;

        if (this.money < 0) {
            this.money = 0;
        }
    }

    AddError() {

        this.errors++;
    }

    RegisterInspection() {

        this.inspectedProducts++;
    }

    HasLost() {

        return this.errors >= this.maxErrors || this.money <= 0;
    }

    GetStatistics() {

        return {
            name: this.name,
            money: this.money,
            errors: this.errors,
            maxErrors: this.maxErrors,
            inspectedProducts: this.inspectedProducts
        };
    }

}
