import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import TenantAdministrationService from "../../../hooks/TenantAdministrationService";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import {User} from "../../Users/model/User";
import TenantAccessPanel from "./TenantAccessPanel";

jest.mock("../../../hooks/TenantAdministrationService", () => ({
    __esModule: true,
    default: {
        getAccess: jest.fn(),
        revokeSessions: jest.fn(),
    },
}));

jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = TenantAdministrationService as jest.Mocked<typeof TenantAdministrationService>;

const tenant = {
    tenantId: {value: 20},
    companyName: "Acme",
    status: "ACTIVE",
} as unknown as Tenant;

const user = (id: number, role: User["role"], deleted = false) => ({
    userId: {value: id},
    username: `user${id}`,
    firstName: `First${id}`,
    lastName: "Last",
    email: `user${id}@test.pl`,
    role,
    deleted,
} as unknown as User);

const users = [user(1, "USER"), user(2, "ADMIN"), user(3, "SUPERADMIN"), user(4, "ADMIN", true)];

describe("TenantAccessPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        service.getAccess.mockResolvedValue({tenantId: 20, activeSessions: 3});
        service.revokeSessions.mockResolvedValue(undefined);
    });

    test("shows active sessions and only active administrators", async () => {
        render(<TenantAccessPanel onChangeStatus={jest.fn()} tenant={tenant} users={users} />);

        await waitFor(() => expect(screen.getByTestId("tenant-active-sessions")).toHaveTextContent("3"));
        expect(screen.getByText("@user3")).toBeInTheDocument();
        expect(screen.getByText("@user2")).toBeInTheDocument();
        expect(screen.queryByText("@user1")).not.toBeInTheDocument();
        expect(screen.queryByText("@user4")).not.toBeInTheDocument();
    });

    test("revokes all sessions after confirmation", async () => {
        render(<TenantAccessPanel onChangeStatus={jest.fn()} tenant={tenant} users={users} />);
        await waitFor(() => expect(screen.getByTestId("tenant-active-sessions")).toHaveTextContent("3"));

        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.tenantAccess.revoke}));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", {name: pl.superAdmin.tenantAccess.confirm}));

        await waitFor(() => expect(service.revokeSessions).toHaveBeenCalledWith("20"));
        expect(await screen.findByText(pl.superAdmin.tenantAccess.revoked)).toBeInTheDocument();
        expect(service.getAccess).toHaveBeenCalledTimes(2);
    });

    test("blocks active tenant through status callback", async () => {
        const onChangeStatus = jest.fn().mockResolvedValue(undefined);
        render(<TenantAccessPanel onChangeStatus={onChangeStatus} tenant={tenant} users={users} />);

        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.tenantAccess.block}));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", {name: pl.superAdmin.tenantAccess.confirm}));

        await waitFor(() => expect(onChangeStatus).toHaveBeenCalledWith("INACTIVE"));
    });

    test("offers unblocking for blocked tenant", async () => {
        const onChangeStatus = jest.fn().mockResolvedValue(undefined);
        render(<TenantAccessPanel onChangeStatus={onChangeStatus} tenant={{...tenant, status: "INACTIVE"}} users={users} />);

        expect(screen.getByText(pl.superAdmin.tenantAccess.statusBlocked)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.tenantAccess.unblock}));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", {name: pl.superAdmin.tenantAccess.confirm}));

        await waitFor(() => expect(onChangeStatus).toHaveBeenCalledWith("ACTIVE"));
    });

    test("disables revoking when there are no sessions", async () => {
        service.getAccess.mockResolvedValue({tenantId: 20, activeSessions: 0});

        render(<TenantAccessPanel onChangeStatus={jest.fn()} tenant={tenant} users={users} />);

        await waitFor(() => expect(screen.getByTestId("tenant-active-sessions")).toHaveTextContent("0"));
        expect(screen.getByRole("button", {name: pl.superAdmin.tenantAccess.revoke})).toBeDisabled();
    });
});
