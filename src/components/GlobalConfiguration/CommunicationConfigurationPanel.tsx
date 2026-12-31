import React from "react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {
    CommunicationConfigurationApi,
    defaultCommunicationConfiguration,
} from "./model/TenantSettingsConfiguration";
import {notEnforcedSettings} from "./model/notEnforcedSettings";
import TenantSettingsPanel, {TenantSettingGroup} from "./TenantSettingsPanel";

const loadCommunicationConfiguration = async () => (
    await TenantConfigurationService.getCurrentCommunicationConfiguration()
).data;

const saveCommunicationConfiguration = async (configuration: CommunicationConfigurationApi) => (
    await TenantConfigurationService.updateCurrentCommunicationConfiguration(configuration)
).data;

function CommunicationConfigurationPanel() {
    const labels = pl.globalConfiguration.communicationConfiguration;
    const units = pl.globalConfiguration.tenantSettings.units;
    const groups: TenantSettingGroup[] = [
        {
            key: "email",
            fields: [
                {key: "senderName", kind: "text", maxLength: 120},
                {key: "replyToEmail", kind: "text", inputType: "email", maxLength: 255},
                {key: "emailFooter", kind: "text", maxLength: 1000, multiline: true},
                {key: "defaultCustomerLanguage", kind: "select", options: ["PL", "EN", "DE"]},
            ],
        },
        {
            key: "branding",
            fields: [
                {key: "logoUrl", kind: "text", inputType: "url", maxLength: 500},
                {key: "accentColor", kind: "color"},
            ],
        },
        {
            key: "chat",
            fields: [
                {key: "chatMessageRetentionDays", kind: "number", min: 1, max: 3650, unit: units.days},
                {key: "chatAttachmentsAllowed", kind: "boolean"},
                {key: "chatMaxAttachmentSizeMb", kind: "number", min: 1, max: 100, unit: units.megabytes},
            ],
        },
    ];

    return (
        <TenantSettingsPanel<CommunicationConfigurationApi>
            defaults={defaultCommunicationConfiguration}
            groups={groups}
            labels={labels}
            load={loadCommunicationConfiguration}
            notEnforced={notEnforcedSettings.communication}
            save={saveCommunicationConfiguration}
        />
    );
}

export default CommunicationConfigurationPanel;
