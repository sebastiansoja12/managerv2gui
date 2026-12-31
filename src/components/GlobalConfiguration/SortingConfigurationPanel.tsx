import React from "react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {defaultSortingConfiguration, SortingConfigurationApi} from "./model/TenantSettingsConfiguration";
import {notEnforcedSettings} from "./model/notEnforcedSettings";
import TenantSettingsPanel, {TenantSettingGroup} from "./TenantSettingsPanel";

const loadSortingConfiguration = async () => (
    await TenantConfigurationService.getCurrentSortingConfiguration()
).data;

const saveSortingConfiguration = async (configuration: SortingConfigurationApi) => (
    await TenantConfigurationService.updateCurrentSortingConfiguration(configuration)
).data;

function SortingConfigurationPanel() {
    const labels = pl.globalConfiguration.sortingConfiguration;
    const units = pl.globalConfiguration.tenantSettings.units;
    const groups: TenantSettingGroup[] = [
        {
            key: "requiredScans",
            fields: [
                {key: "requireInboundScan", kind: "boolean"},
                {key: "requireSortScan", kind: "boolean"},
                {key: "requireOutboundScan", kind: "boolean"},
                {key: "requireDamagePhotoOnInbound", kind: "boolean"},
            ],
        },
        {
            key: "scanErrors",
            fields: [
                {key: "duplicateScanPolicy", kind: "select", options: ["WARN", "BLOCK", "IGNORE"]},
                {key: "scanErrorFeedback", kind: "select", options: ["SOUND_AND_VIBRATION", "SOUND", "VIBRATION", "NONE"]},
            ],
        },
        {
            key: "destinations",
            fields: [
                {key: "unresolvedDestinationPolicy", kind: "select", options: ["ROUTE_TO_EXCEPTION_RAMP", "BLOCK"]},
                {key: "exceptionRampCode", kind: "text", maxLength: 32},
                {key: "missingInWarehouseAfterHours", kind: "number", min: 1, max: 720, unit: units.hours},
            ],
        },
    ];

    return (
        <TenantSettingsPanel<SortingConfigurationApi>
            defaults={defaultSortingConfiguration}
            groups={groups}
            labels={labels}
            load={loadSortingConfiguration}
            notEnforced={notEnforcedSettings.sorting}
            save={saveSortingConfiguration}
        />
    );
}

export default SortingConfigurationPanel;
