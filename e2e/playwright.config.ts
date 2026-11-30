import {defineConfig, devices} from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
    testDir: ".",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["html", {open: "never"}], ["junit", {outputFile: "test-results/junit.xml"}]] : "list",
    use: {
        baseURL,
        locale: "pl-PL",
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [
        {
            name: "public",
            testMatch: "tests/public/**/*.spec.ts",
            use: {...devices["Desktop Chrome"]},
        },
        {
            name: "setup",
            testMatch: "auth.setup.ts",
        },
        {
            name: "authenticated",
            testMatch: "tests/authenticated/**/*.spec.ts",
            dependencies: ["setup"],
            use: {...devices["Desktop Chrome"], storageState: ".auth/operator-a-admin.json"},
        },
    ],
});
