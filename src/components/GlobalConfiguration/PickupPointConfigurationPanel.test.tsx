import React from "react";
import {render, screen} from "@testing-library/react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {
    defaultPickupPointConfiguration,
    flattenPickupPointConfiguration,
    nestPickupPointConfiguration,
} from "./model/TenantSettingsConfiguration";
import PickupPointConfigurationPanel, {validatePickupPointConfiguration} from "./PickupPointConfigurationPanel";

jest.mock("../../hooks/TenantConfigurationService", () => ({
    __esModule: true,
    default: {
        getCurrentPickupPointConfiguration: jest.fn(),
        updateCurrentPickupPointConfiguration: jest.fn(),
    },
}));

const serviceMock = jest.mocked(TenantConfigurationService);
const labels = pl.globalConfiguration.pickupPointConfiguration;

describe("PickupPointConfigurationPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        serviceMock.getCurrentPickupPointConfiguration.mockResolvedValue({
            data: defaultPickupPointConfiguration,
            status: 200,
        });
        serviceMock.updateCurrentPickupPointConfiguration.mockImplementation(async (configuration) => ({
            data: configuration,
            status: 200,
        }));
    });

    it("shows the section as not used by the system yet", async () => {
        render(<PickupPointConfigurationPanel />);

        expect(await screen.findByText(pl.globalConfiguration.comingSoon.sectionNote)).toBeInTheDocument();
        expect(screen.getByRole("spinbutton", {name: labels.fields.pickupCodeLength.label})).toBeDisabled();
        expect(screen.queryByRole("button", {name: pl.common.saveChanges})).not.toBeInTheDocument();
    });

    it("keeps the nested API shape when flattened and nested again", () => {
        expect(nestPickupPointConfiguration(flattenPickupPointConfiguration(defaultPickupPointConfiguration)))
            .toEqual(defaultPickupPointConfiguration);
    });

    it("rejects weekday closing before opening", () => {
        expect(validatePickupPointConfiguration({
            ...flattenPickupPointConfiguration(defaultPickupPointConfiguration),
            weekdayClosingTime: "07:00",
        })).toBe(labels.validation.weekdayHoursOrder);
    });
});
