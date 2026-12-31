import React from "react";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import pl from "../../i18n/translate";
import {defaultRegionalConfiguration, RegionalConfigurationApi} from "./model/TenantSettingsConfiguration";
import {notEnforcedSettings} from "./model/notEnforcedSettings";
import TenantSettingsPanel, {TenantSettingGroup} from "./TenantSettingsPanel";

const TIME_ZONES = [
    "Europe/Warsaw",
    "Europe/Berlin",
    "Europe/Prague",
    "Europe/Vienna",
    "Europe/Paris",
    "Europe/London",
    "Europe/Kyiv",
    "Europe/Vilnius",
    "UTC",
];

const loadRegionalConfiguration = async () => (
    await TenantConfigurationService.getCurrentRegionalConfiguration()
).data;

const saveRegionalConfiguration = async (configuration: RegionalConfigurationApi) => (
    await TenantConfigurationService.updateCurrentRegionalConfiguration(configuration)
).data;

export const validateRegionalConfiguration = (configuration: RegionalConfigurationApi) => (
    configuration.workingDayStart >= configuration.workingDayEnd
        ? pl.globalConfiguration.regionalConfiguration.workingHoursOrderError
        : null
);

function RegionalConfigurationPanel() {
    const labels = pl.globalConfiguration.regionalConfiguration;
    const groups: TenantSettingGroup[] = [
        {
            key: "locale",
            fields: [
                {key: "timeZone", kind: "select", options: TIME_ZONES},
                {key: "dateFormat", kind: "select", options: ["DD_MM_YYYY", "YYYY_MM_DD", "MM_DD_YYYY"]},
                {key: "currency", kind: "select", options: ["PLN", "EUR", "USD", "CZK", "GBP"]},
                {key: "weightUnit", kind: "select", options: ["KG", "LB"]},
                {key: "lengthUnit", kind: "select", options: ["CM", "IN"]},
            ],
        },
        {
            key: "workingHours",
            fields: [
                {key: "workingDayStart", kind: "time"},
                {key: "workingDayEnd", kind: "time"},
                {key: "saturdayWorkingDay", kind: "boolean"},
                {key: "sundayWorkingDay", kind: "boolean"},
            ],
        },
    ];

    return (
        <TenantSettingsPanel<RegionalConfigurationApi>
            defaults={defaultRegionalConfiguration}
            groups={groups}
            labels={labels}
            load={loadRegionalConfiguration}
            notEnforced={notEnforcedSettings.regional}
            save={saveRegionalConfiguration}
            validate={validateRegionalConfiguration}
        />
    );
}

export default RegionalConfigurationPanel;
