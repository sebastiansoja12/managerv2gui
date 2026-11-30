import React, {useMemo} from "react";
import OperatorAdministrationService from "../../../hooks/OperatorAdministrationService";
import pl from "../../../i18n/translate";
import ShipmentConfigurationPanel, {ShipmentConfigurationSource} from "../../GlobalConfiguration/ShipmentConfigurationPanel";
import "../../GlobalConfiguration/styles/global-configuration.css";
import OperatorSectionHeader from "./OperatorSectionHeader";

type OperatorSettingsPanelProps = {
    operatorId: string;
};

function OperatorSettingsPanel({operatorId}: OperatorSettingsPanelProps) {
    const source = useMemo<ShipmentConfigurationSource>(() => ({
        load: () => OperatorAdministrationService.getShipmentSettings(operatorId),
        save: (_section, configuration) => OperatorAdministrationService.updateShipmentSettings(operatorId, configuration),
    }), [operatorId]);

    return (
        <div className="super-admin-configuration-workspace super-admin-operator-settings">
            <OperatorSectionHeader subtitle={pl.superAdmin.operatorSettings.subtitle} title={pl.superAdmin.operatorSettings.title} />
            <ShipmentConfigurationPanel departmentCode="" key={operatorId} persistLocally={false} source={source} />
        </div>
    );
}

export default OperatorSettingsPanel;
