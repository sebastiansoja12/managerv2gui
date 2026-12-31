import React from "react";
import {render, screen} from "@testing-library/react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import CommunicationConfigurationPanel from "./CommunicationConfigurationPanel";
import {defaultCommunicationConfiguration} from "./model/TenantSettingsConfiguration";

jest.mock("../../hooks/TenantConfigurationService", () => ({
    __esModule: true,
    default: {
        getCurrentCommunicationConfiguration: jest.fn(),
        updateCurrentCommunicationConfiguration: jest.fn(),
    },
}));

const serviceMock = jest.mocked(TenantConfigurationService);
const labels = pl.globalConfiguration.communicationConfiguration;

describe("CommunicationConfigurationPanel", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        serviceMock.getCurrentCommunicationConfiguration.mockResolvedValue({
            data: defaultCommunicationConfiguration,
            status: 200,
        });
    });

    it("leaves only the customer language editable", async () => {
        render(<CommunicationConfigurationPanel />);

        expect(await screen.findByRole("textbox", {name: labels.fields.replyToEmail.label})).toBeDisabled();
        expect(screen.getByRole("checkbox", {name: labels.fields.chatAttachmentsAllowed.label})).toBeDisabled();
        expect(screen.getByLabelText(labels.fields.defaultCustomerLanguage.label)).toBeEnabled();
    });
});
