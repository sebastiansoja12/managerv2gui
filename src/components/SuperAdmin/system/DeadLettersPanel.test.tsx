import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import pl from "../../../i18n/translate";
import DeadLettersPanel from "./DeadLettersPanel";

jest.mock("../../../hooks/PlatformSystemService", () => ({
    __esModule: true,
    default: {
        getDeadLetters: jest.fn(),
        retryDeadLetter: jest.fn(),
        discardDeadLetter: jest.fn(),
    },
}));

jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = PlatformSystemService as jest.Mocked<typeof PlatformSystemService>;

const deadLetter = {
    id: {value: "c2a0d9af-436f-42cd-9130-a7c9dd762c56"},
    originalTopic: "shipment.events",
    consumerGroup: "returning-track-manager-read-model",
    eventType: "shipment.status.changed",
    messageKey: "SH-1",
    payload: "{\"shipmentId\":1}",
    headers: {ce_type: "shipment.status.changed"},
    errorClass: "java.lang.IllegalStateException",
    errorMessage: "database down",
    attempts: 4,
    failedAt: "2026-11-29T22:00:00Z",
    status: "NEW" as const,
};

describe("DeadLettersPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("retries failed event for its group and removes it from the list", async () => {
        service.getDeadLetters.mockResolvedValue([deadLetter]);
        service.retryDeadLetter.mockResolvedValue({...deadLetter, status: "RETRIED", resolvedBy: "owner"});
        render(<DeadLettersPanel />);

        expect(await screen.findByText("shipment.status.changed")).toBeInTheDocument();
        expect(screen.getByText(/database down/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.deadLetters.retry}));

        await waitFor(() => expect(service.retryDeadLetter).toHaveBeenCalledWith(deadLetter.id.value));
        expect(await screen.findByText(pl.superAdmin.deadLetters.retried.replace("{group}", deadLetter.consumerGroup))).toBeInTheDocument();
        expect(screen.queryByText("shipment.status.changed")).not.toBeInTheDocument();
    });

    test("loads events of the selected status and hides actions for resolved ones", async () => {
        service.getDeadLetters.mockResolvedValueOnce([]).mockResolvedValueOnce([{...deadLetter, status: "DISCARDED", resolvedBy: "owner", resolvedAt: "2026-11-29T23:00:00Z"}]);
        render(<DeadLettersPanel />);
        expect(await screen.findByText(pl.superAdmin.deadLetters.empty)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("tab", {name: pl.superAdmin.deadLetters.statuses.DISCARDED}));

        await waitFor(() => expect(service.getDeadLetters).toHaveBeenLastCalledWith("DISCARDED"));
        expect(await screen.findByText(/@owner/)).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.superAdmin.deadLetters.retry})).not.toBeInTheDocument();
    });
});
