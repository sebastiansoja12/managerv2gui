import {expect, test} from "@playwright/test";
import {LoginPage} from "../../fixtures/LoginPage";

test.describe("Login page", () => {

    test("renders login form", async ({page}) => {
        const loginPage = new LoginPage(page);
        await loginPage.open();

        await expect(page.getByLabel("Login")).toBeVisible();
        await expect(page.getByLabel("Hasło")).toBeVisible();
        await expect(page.getByRole("button", {name: "Zaloguj"})).toBeEnabled();
    });

    test("rejects invalid credentials", async ({page}) => {
        const loginPage = new LoginPage(page);
        await loginPage.open();

        const loginResponse = page.waitForResponse((response) => response.url().includes("/auth/login"));
        await loginPage.loginAs({username: "nobody@manager.local", password: "wrong-password"});

        expect((await loginResponse).status()).toBe(401);
        await expect(loginPage.errorAlert()).toBeVisible();
        await expect(page).toHaveURL(/\/login/);
    });

    test("redirects anonymous user from protected route to login", async ({page}) => {
        await page.goto("/shipments/list");

        await expect(page).toHaveURL(/\/login/);
    });
});
