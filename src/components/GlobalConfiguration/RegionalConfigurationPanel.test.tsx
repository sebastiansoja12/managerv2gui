import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {defaultRegionalConfiguration} from "./model/TenantSettingsConfiguration";
import RegionalConfigurationPanel, {validateRegionalConfiguration} from "./RegionalConfigurationPanel";

jest.mock("../../hooks/TenantConfigurationService", () => ({
    __esModule: true,
    default: {
        getCurrentRegionalConfiguration: jest.fn(),
        updateCurrentRegionalConfiguration: jest.fn(),
    },
}));

const serviceMock = jest.mocked(TenantConfigurationService);
const labels = pl.globalConfiguration.regionalConfiguration;

describe("RegionalConfigurationPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        serviceMock.getCurrentRegionalConfiguration.mockResolvedValue({
            data: {...defaultRegionalConfiguration, workingDayStart: "07:00"},
            status: 200,
        });
        serviceMock.updateCurrentRegionalConfiguration.mockImplementation(async (configuration) => ({
            data: configuration,
            status: 200,
        }));
    });

    const saveButton = () => screen.getByRole("button", {name: pl.common.saveChanges});

    it("leaves only the time zone editable and saves it with the other stored values", async () => {
        render(<RegionalConfigurationPanel />);

        expect(await screen.findByDisplayValue("07:00")).toBeDisabled();
        expect(screen.getByRole("checkbox", {name: labels.fields.saturdayWorkingDay.label})).toBeDisabled();
        expect(screen.getByLabelText(labels.fields.currency.label)).toBeDisabled();

        fireEvent.change(screen.getByLabelText(labels.fields.timeZone.label), {target: {value: "Europe/Berlin"}});
        fireEvent.click(saveButton());

        await waitFor(() => expect(serviceMock.updateCurrentRegionalConfiguration).toHaveBeenCalledWith({
            ...defaultRegionalConfiguration,
            workingDayStart: "07:00",
            timeZone: "Europe/Berlin",
        }));
    });

    it("rejects a working day that ends before it starts", () => {
        expect(validateRegionalConfiguration({...defaultRegionalConfiguration, workingDayEnd: "06:00"}))
            .toBe(labels.workingHoursOrderError);
    });
});
