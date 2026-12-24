import React from "react";
import pl from "../../../i18n/translate";

type TenantMetricsProps = {
    activeTenants: number;
    lockerTenants: number;
    internationalTenants: number;
    enabledFeatures: number;
};

function TenantMetrics({activeTenants, lockerTenants, internationalTenants, enabledFeatures}: TenantMetricsProps) {
    const metrics = [
        [activeTenants, pl.superAdmin.metrics.activeTenants],
        [lockerTenants, pl.superAdmin.metrics.lockerTenants],
        [internationalTenants, pl.superAdmin.metrics.internationalTenants],
        [enabledFeatures, pl.superAdmin.metrics.enabledFeatures],
    ] as const;

    return (
        <dl className="super-admin-metrics-inline" aria-label={pl.superAdmin.metrics.ariaLabel}>
            {metrics.map(([value, label]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export default TenantMetrics;
