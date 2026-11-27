import {expect, Page} from "@playwright/test";
import {E2EUser} from "./users";

export class LoginPage {

    constructor(private readonly page: Page) {
    }

    async open() {
        await this.page.goto("/login");
        await expect(this.page.getByRole("heading", {name: "Logowanie"})).toBeVisible();
    }

    async loginAs(user: Pick<E2EUser, "username" | "password">) {
        await this.page.getByLabel("Login").fill(user.username);
        await this.page.getByLabel("Hasło").fill(user.password);
        await this.page.getByRole("button", {name: "Zaloguj"}).click();
    }

    errorAlert() {
        return this.page.getByRole("alert").filter({hasText: "Nie udało się zalogować"});
    }
}
