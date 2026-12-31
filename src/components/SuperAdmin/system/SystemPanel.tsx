import React, {useState} from "react";
import {Construction, ErrorOutline, MonitorHeartOutlined, TableView, TuneOutlined} from "components/ui/icons";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import FeatureMatrixPanel from "./FeatureMatrixPanel";
import MaintenancePanel from "./MaintenancePanel";
import SystemStatusPanel from "./SystemStatusPanel";
import DeadLettersPanel from "./DeadLettersPanel";
import SystemVariablesPanel from "./SystemVariablesPanel";

export type SystemTab = "features" | "status" | "maintenance" | "variables" | "deadLetters";

type SystemPanelProps = {
    tenants?: Tenant[];
    onTenantSaved?: (tenant: Tenant) => void;
    initialTab?: SystemTab;
};

function SystemPanel({tenants, onTenantSaved, initialTab = "features"}: SystemPanelProps) {
    const [tab, setTab] = useState<SystemTab>(initialTab);
    const tabs = [
        ["features", pl.superAdmin.system.tabs.features, TableView],
        ["status", pl.superAdmin.system.tabs.status, MonitorHeartOutlined],
        ["maintenance", pl.superAdmin.system.tabs.maintenance, Construction],
        ["variables", pl.superAdmin.system.tabs.variables, TuneOutlined],
        ["deadLetters", pl.superAdmin.system.tabs.deadLetters, ErrorOutline],
    ] as const;

    return (
        <div className="super-admin-system-panel">
            <div className="super-admin-workspace-tabs" role="tablist" aria-label={pl.superAdmin.system.title}>
                {tabs.map(([value, label, Icon]) => (
                    <button aria-selected={tab === value} className={tab === value ? "super-admin-workspace-tab-active" : ""} key={value} onClick={() => setTab(value)} role="tab" type="button">
                        <Icon fontSize="small" /><span>{label}</span>
                    </button>
                ))}
            </div>
            {tab === "features" ? <FeatureMatrixPanel onTenantSaved={onTenantSaved} tenants={tenants} /> : null}
            {tab === "status" ? <SystemStatusPanel /> : null}
            {tab === "maintenance" ? <MaintenancePanel /> : null}
            {tab === "variables" ? <SystemVariablesPanel /> : null}
            {tab === "deadLetters" ? <DeadLettersPanel /> : null}
        </div>
    );
}

export default SystemPanel;
