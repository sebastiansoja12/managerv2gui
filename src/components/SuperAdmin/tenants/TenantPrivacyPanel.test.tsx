import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import TenantOperationsService from "../../../hooks/TenantOperationsService";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import TenantPrivacyPanel from "./TenantPrivacyPanel";

jest.mock("../../../hooks/TenantOperationsService", () => ({
    __esModule: true,
    default: {
        downloadExport: jest.fn(),
        getLastErasure: jest.fn(),
        eraseData: jest.fn(),
    },
}));

jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = TenantOperationsService as jest.Mocked<typeof TenantOperationsService>;
const texts = pl.superAdmin.privacy;

const tenant = (status: string) => ({tenantId: {value: 20}, companyName: "Acme", status} as unknown as Tenant);

describe("TenantPrivacyPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        service.getLastErasure.mockResolvedValue(null);
        service.downloadExport.mockResolvedValue("tenant-20-export.json");
    });

    test("downloads tenant export", async () => {
        render(<TenantPrivacyPanel tenant={tenant("ACTIVE")} />);

        fireEvent.click(screen.getByRole("button", {name: texts.export}));

        await waitFor(() => expect(service.downloadExport).toHaveBeenCalledWith("20"));
        expect(await screen.findByText(texts.exported.replace("{file}", "tenant-20-export.json"))).toBeInTheDocument();
    });

    test("requires blocked tenant before erasure", () => {
        render(<TenantPrivacyPanel tenant={tenant("ACTIVE")} />);

        expect(screen.getByText(texts.requiresBlocked)).toBeInTheDocument();
        expect(screen.getByRole("button", {name: texts.erase})).toBeDisabled();
    });

    test("erases data after typing company name and confirming", async () => {
        service.eraseData.mockResolvedValue({tenantId: 20, requestedBy: "owner", executedAt: "2026-10-17T10:00:00Z",
            usersAnonymized: 4, couriersAnonymized: 2, devicesRetired: 3});
        const onErased = jest.fn();
        render(<TenantPrivacyPanel onErased={onErased} tenant={tenant("INACTIVE")} />);
        const eraseButton = screen.getByRole("button", {name: texts.erase});

        fireEvent.change(screen.getByLabelText(texts.confirmationLabel.replace("{company}", "Acme")), {target: {value: "acme"}});
        expect(eraseButton).toBeDisabled();
        fireEvent.change(screen.getByLabelText(texts.confirmationLabel.replace("{company}", "Acme")), {target: {value: "Acme"}});
        fireEvent.click(eraseButton);
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", {name: texts.erase}));

        await waitFor(() => expect(service.eraseData).toHaveBeenCalledWith("20", "Acme"));
        expect(await screen.findByText(texts.erased)).toBeInTheDocument();
        expect(screen.getByText(/4 użytkowników, 2 kurierów, 3 urządzeń/)).toBeInTheDocument();
        expect(onErased).toHaveBeenCalled();
    });
});
