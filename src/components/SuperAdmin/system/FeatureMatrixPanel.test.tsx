import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import TenantService from "../../../hooks/TenantService";
import pl from "../../../i18n/translate";
import {defaultConfiguration, Tenant} from "../../Tenants/model/Tenant";
import FeatureMatrixPanel from "./FeatureMatrixPanel";

jest.mock("../../../hooks/TenantService", () => ({
    __esModule: true,
    default: {
        getAll: jest.fn(),
        update: jest.fn(),
    },
}));

jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = TenantService as jest.Mocked<typeof TenantService>;

const tenant = (id: number, name: string, lockers: boolean): Tenant => ({
    tenantId: {value: id},
    registeringUserId: {value: 1},
    taxId: {value: `${id}`},
    supportsLockers: lockers,
    supportsInternationalShipping: false,
    supportsCashOnDelivery: false,
    contactPhone: "",
    contactEmail: "",
    companyName: name,
    contractStartDate: "",
    contractEndDate: "",
    foundedDate: "",
    status: "ACTIVE",
    configuration: {
        ...defaultConfiguration,
        features: lockers ? [...defaultConfiguration.features, "PARCEL_LOCKERS"] : defaultConfiguration.features,
    },
});

describe("FeatureMatrixPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("shows adoption of every feature across tenants", () => {
        render(<FeatureMatrixPanel tenants={[tenant(1, "Acme", true), tenant(2, "Beta", false)]} />);

        const lockersHeader = screen.getByTitle(pl.superAdmin.features.PARCEL_LOCKERS.hint);
        expect(lockersHeader).toHaveTextContent("1/2");
        expect(screen.getByRole("button", {name: `Acme: ${pl.superAdmin.features.PARCEL_LOCKERS.label}`}))
            .toHaveAttribute("aria-pressed", "true");
    });

    test("toggles feature for one tenant and reports saved tenant", async () => {
        const saved = tenant(2, "Beta", true);
        service.update.mockResolvedValue({data: saved} as never);
        const onTenantSaved = jest.fn();
        render(<FeatureMatrixPanel onTenantSaved={onTenantSaved} tenants={[tenant(1, "Acme", true), tenant(2, "Beta", false)]} />);

        fireEvent.click(screen.getByRole("button", {name: `Beta: ${pl.superAdmin.features.PARCEL_LOCKERS.label}`}));

        await waitFor(() => expect(onTenantSaved).toHaveBeenCalledWith(saved));
        const request = service.update.mock.calls[0][1];
        expect(service.update.mock.calls[0][0]).toBe("2");
        expect(request.supportsLockers).toBe(true);
        expect(request.configuration.features).toContain("PARCEL_LOCKERS");
    });

    test("filters tenants by name", () => {
        render(<FeatureMatrixPanel tenants={[tenant(1, "Acme", true), tenant(2, "Beta", false)]} />);

        fireEvent.change(screen.getByLabelText(pl.superAdmin.featureMatrix.search), {target: {value: "bet"}});

        expect(screen.queryByText("Acme")).not.toBeInTheDocument();
        expect(screen.getByText("Beta")).toBeInTheDocument();
    });
});
