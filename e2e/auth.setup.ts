import {expect, test as setup} from "@playwright/test";
import {LoginPage} from "./fixtures/LoginPage";
import {tenantAAdmin} from "./fixtures/users";

setup("log in as tenant A admin", async ({page}) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.loginAs(tenantAAdmin);

    await expect(page).not.toHaveURL(/\/login/);
    await page.context().storageState({path: tenantAAdmin.storageState});
});
