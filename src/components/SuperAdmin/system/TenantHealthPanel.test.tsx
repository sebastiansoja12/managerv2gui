import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import TenantAdministrationService from "../../../hooks/TenantAdministrationService";
import TenantOperationsService from "../../../hooks/TenantOperationsService";
import pl from "../../../i18n/translate";
import {createEmptyTenantDraft, Tenant} from "../../Tenants/model/Tenant";
import TenantHealthPanel from "./TenantHealthPanel";

jest.mock("../../../hooks/PlatformSystemService", () => ({
    __esModule: true,
    default: {getDeadLetters: jest.fn()},
}));
jest.mock("../../../hooks/TenantAdministrationService", () => ({
    __esModule: true,
    default: {getReadModelJobs: jest.fn()},
}));
jest.mock("../../../hooks/TenantOperationsService", () => ({
    __esModule: true,
    default: {getCourierAssignmentRuns: jest.fn()},
}));
jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const system = PlatformSystemService as jest.Mocked<typeof PlatformSystemService>;
const administration = TenantAdministrationService as jest.Mocked<typeof TenantAdministrationService>;
const operations = TenantOperationsService as jest.Mocked<typeof TenantOperationsService>;
const texts = pl.superAdmin.tenantHealth;

const tenant = (tenantId: number, companyName: string): Tenant => ({
    ...createEmptyTenantDraft(),
    tenantId: {value: tenantId},
    companyName,
    status: "ACTIVE",
} as unknown as Tenant);

const tenants = [tenant(1, "Alfa"), tenant(2, "Beta")];

const deadLetter = (headers: Record<string, string>) => ({
    id: {value: JSON.stringify(headers)},
    originalTopic: "shipment.events",
    consumerGroup: "returns",
    headers,
    attempts: 4,
    failedAt: "2026-12-31T11:00:00Z",
    status: "NEW" as const,
});

const failedJob = {
    jobId: "job",
    readModelType: "SHIPMENT",
    status: "FAILED",
    dateFrom: "2026-12-01",
    dateTo: "2026-12-31",
    createdAt: "2026-12-31T08:00:00Z",
};

const renderPanel = () => {
    const onOpenTenant = jest.fn();
    const onOpenDeadLetters = jest.fn();
    render(<TenantHealthPanel onOpenDeadLetters={onOpenDeadLetters} onOpenTenant={onOpenTenant} tenants={tenants} />);
    return {onOpenTenant, onOpenDeadLetters};
};

const rowOf = async (name: string) => (await screen.findByText(name)).closest(".super-admin-tenant-health-row") as HTMLElement;

describe("TenantHealthPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        system.getDeadLetters.mockResolvedValue([]);
        administration.getReadModelJobs.mockResolvedValue([]);
        operations.getCourierAssignmentRuns.mockResolvedValue([]);
    });

    test("puts the tenant with a failed rebuild first and opens its read models", async () => {
        administration.getReadModelJobs.mockImplementation((tenantId) => Promise.resolve(tenantId === "2" ? [failedJob] : []));
        const {onOpenTenant} = renderPanel();

        const row = await rowOf("Beta");
        expect(within(row).getByText(texts.statuses.CRITICAL)).toBeInTheDocument();
        expect(within(row).getByText(`${texts.issues.REBUILD_FAILED}: 1`)).toBeInTheDocument();
        expect(within(await rowOf("Alfa")).getByText(texts.statuses.OK)).toBeInTheDocument();
        expect(screen.getAllByText(/^(Alfa|Beta)$/).map((name) => name.textContent)).toEqual(["Beta", "Alfa"]);

        fireEvent.click(within(row).getByRole("button", {name: `${texts.open}: Beta`}));
        expect(onOpenTenant).toHaveBeenCalledWith("2", "readModels");
    });

    test("links dead letters to their tab and counts those without a tenant", async () => {
        system.getDeadLetters.mockResolvedValue([deadLetter({tenantId: "1"}), deadLetter({})]);
        const {onOpenTenant, onOpenDeadLetters} = renderPanel();

        const row = await rowOf("Alfa");
        expect(screen.getByText(texts.withoutTenant.replace("{count}", "1"))).toBeInTheDocument();
        fireEvent.click(within(row).getByRole("button", {name: `${texts.issues.DEAD_LETTERS}: 1`}));
        expect(onOpenDeadLetters).toHaveBeenCalled();

        fireEvent.click(within(row).getByRole("button", {name: `${texts.open}: Alfa`}));
        expect(onOpenTenant).toHaveBeenCalledWith("1", undefined);
    });

    test("shows an unknown status instead of OK when a check fails and recovers on refresh", async () => {
        operations.getCourierAssignmentRuns.mockImplementation((tenantId) => (
            tenantId === "1" ? Promise.reject(new Error("down")) : Promise.resolve([])
        ));
        renderPanel();

        const row = await rowOf("Alfa");
        expect(within(row).getByText(texts.statuses.UNKNOWN)).toBeInTheDocument();
        expect(within(row).getByText(texts.notChecked.replace("{checks}", texts.checks.RUNS))).toBeInTheDocument();

        operations.getCourierAssignmentRuns.mockResolvedValue([]);
        fireEvent.click(screen.getByRole("button", {name: texts.refresh}));
        await waitFor(() => expect(screen.queryByText(texts.statuses.UNKNOWN)).not.toBeInTheDocument());
        expect(within(await rowOf("Alfa")).getByText(texts.statuses.OK)).toBeInTheDocument();
    });

    test("reports a failed dead letter request and marks every tenant as unknown", async () => {
        system.getDeadLetters.mockRejectedValue(new Error("down"));
        renderPanel();

        expect(await screen.findByText(texts.deadLettersError)).toBeInTheDocument();
        expect(await screen.findAllByText(texts.statuses.UNKNOWN)).toHaveLength(2);
    });
});
