import React from "react";
import {render, screen} from "@testing-library/react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {defaultSortingConfiguration} from "./model/TenantSettingsConfiguration";
import SortingConfigurationPanel from "./SortingConfigurationPanel";

jest.mock("../../hooks/TenantConfigurationService", () => ({
    __esModule: true,
    default: {
        getCurrentSortingConfiguration: jest.fn(),
        updateCurrentSortingConfiguration: jest.fn(),
    },
}));

const serviceMock = jest.mocked(TenantConfigurationService);
const labels = pl.globalConfiguration.sortingConfiguration;

describe("SortingConfigurationPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        serviceMock.getCurrentSortingConfiguration.mockResolvedValue({
            data: defaultSortingConfiguration,
            status: 200,
        });
        serviceMock.updateCurrentSortingConfiguration.mockImplementation(async (configuration) => ({
            data: configuration,
            status: 200,
        }));
    });

    it("shows the section as not used by the system yet", async () => {
        render(<SortingConfigurationPanel />);

        expect(await screen.findByText(pl.globalConfiguration.comingSoon.sectionNote)).toBeInTheDocument();
        expect(screen.getByRole("checkbox", {name: labels.fields.requireOutboundScan.label})).toBeDisabled();
        expect(screen.queryByRole("button", {name: pl.common.saveChanges})).not.toBeInTheDocument();
    });
});
