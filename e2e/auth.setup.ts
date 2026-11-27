import {expect, test as setup} from "@playwright/test";
import {LoginPage} from "./fixtures/LoginPage";
import {operatorAAdmin} from "./fixtures/users";

setup("log in as operator A admin", async ({page}) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.loginAs(operatorAAdmin);

    await expect(page).not.toHaveURL(/\/login/);
    await page.context().storageState({path: operatorAAdmin.storageState});
});
