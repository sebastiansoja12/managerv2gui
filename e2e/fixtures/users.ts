export type E2EUser = {
    username: string;
    password: string;
    storageState: string;
};

const seededPassword = process.env.E2E_PASSWORD ?? "E2e-Mcp-Password-1";

export const operatorAAdmin: E2EUser = {
    username: process.env.E2E_ADMIN_USERNAME ?? "e2e.a.admin@manager.local",
    password: process.env.E2E_ADMIN_PASSWORD ?? seededPassword,
    storageState: ".auth/operator-a-admin.json",
};
