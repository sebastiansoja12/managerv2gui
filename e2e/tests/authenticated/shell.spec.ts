import {expect, test} from "@playwright/test";

test.describe("Application shell", () => {

    test("shows navigation and allows logout", async ({page}) => {
        await page.goto("/");

        await expect(page).not.toHaveURL(/\/login/);
        await page.getByRole("button", {name: "Wyloguj"}).or(page.getByRole("menuitem", {name: "Wyloguj"})).first().click();

        await expect(page).toHaveURL(/\/login/);
    });
});
