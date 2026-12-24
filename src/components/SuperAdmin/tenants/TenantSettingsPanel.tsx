import React, {useMemo} from "react";
import TenantAdministrationService from "../../../hooks/TenantAdministrationService";
import pl from "../../../i18n/translate";
import ShipmentConfigurationPanel, {ShipmentConfigurationSource} from "../../GlobalConfiguration/ShipmentConfigurationPanel";
import "../../GlobalConfiguration/styles/global-configuration.css";
import TenantSectionHeader from "./TenantSectionHeader";

type TenantSettingsPanelProps = {
    tenantId: string;
};

function TenantSettingsPanel({tenantId}: TenantSettingsPanelProps) {
    const source = useMemo<ShipmentConfigurationSource>(() => ({
        load: () => TenantAdministrationService.getShipmentSettings(tenantId),
        save: (_section, configuration) => TenantAdministrationService.updateShipmentSettings(tenantId, configuration),
    }), [tenantId]);

    return (
        <div className="super-admin-configuration-workspace super-admin-tenant-settings">
            <TenantSectionHeader subtitle={pl.superAdmin.tenantSettings.subtitle} title={pl.superAdmin.tenantSettings.title} />
            <ShipmentConfigurationPanel departmentCode="" key={tenantId} persistLocally={false} source={source} />
        </div>
    );
}

export default TenantSettingsPanel;
