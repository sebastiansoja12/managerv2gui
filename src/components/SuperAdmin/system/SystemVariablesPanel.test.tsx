import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import pl from "../../../i18n/translate";
import SystemVariablesPanel from "./SystemVariablesPanel";

jest.mock("../../../hooks/PlatformSystemService", () => ({
    __esModule: true,
    default: {
        getVariables: jest.fn(),
        updateVariable: jest.fn(),
    },
}));

jest.mock("../../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = PlatformSystemService as jest.Mocked<typeof PlatformSystemService>;

const outboxPublisher = {
    key: "outbox.publisher",
    type: "ENUM" as const,
    description: "backend description",
    value: "RELAY",
    defaultValue: "RELAY",
    allowedValues: ["RELAY", "DEBEZIUM"],
    overridden: false,
};

describe("SystemVariablesPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("switches outbox publisher to Debezium", async () => {
        service.getVariables.mockResolvedValue([outboxPublisher]);
        service.updateVariable.mockResolvedValue({...outboxPublisher, value: "DEBEZIUM", overridden: true, updatedBy: "owner"});
        render(<SystemVariablesPanel />);

        const select = await screen.findByRole("combobox", {name: `${pl.superAdmin.systemVariables.current} outbox.publisher`});
        expect(screen.getByText(pl.superAdmin.systemVariables.descriptions["outbox.publisher"])).toBeInTheDocument();
        const saveButton = screen.getByRole("button", {name: pl.superAdmin.systemVariables.save});
        expect(saveButton).toBeDisabled();

        fireEvent.click(select);
        fireEvent.click(screen.getByRole("option", {name: pl.superAdmin.systemVariables.values.DEBEZIUM}));
        fireEvent.click(saveButton);

        await waitFor(() => expect(service.updateVariable).toHaveBeenCalledWith("outbox.publisher", {value: "DEBEZIUM"}));
        expect(await screen.findByText(/@owner/)).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.superAdmin.systemVariables.save})).toBeDisabled();
    });

    test("edits integer variable in a text field", async () => {
        const limit = {key: "test.limit", type: "INTEGER" as const, description: "Limit", value: "10", defaultValue: "10", allowedValues: [], overridden: false};
        service.getVariables.mockResolvedValue([limit]);
        service.updateVariable.mockResolvedValue({...limit, value: "25", overridden: true, updatedBy: "owner"});
        render(<SystemVariablesPanel />);

        const input = await screen.findByRole("textbox", {name: `${pl.superAdmin.systemVariables.current} test.limit`});
        fireEvent.change(input, {target: {value: "25"}});
        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.systemVariables.save}));

        await waitFor(() => expect(service.updateVariable).toHaveBeenCalledWith("test.limit", {value: "25"}));
        expect(await screen.findByText("25")).toBeInTheDocument();
    });

    test("shows error when variables cannot be loaded", async () => {
        service.getVariables.mockRejectedValue(new Error("boom"));
        render(<SystemVariablesPanel />);

        expect(await screen.findByText(pl.superAdmin.systemVariables.loadError)).toBeInTheDocument();
    });
});
