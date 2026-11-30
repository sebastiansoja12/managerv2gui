import React from "react";
import pl from "../../../i18n/translate";

type OperatorMetricsProps = {
    activeOperators: number;
    lockerOperators: number;
    internationalOperators: number;
    enabledFeatures: number;
};

function OperatorMetrics({activeOperators, lockerOperators, internationalOperators, enabledFeatures}: OperatorMetricsProps) {
    const metrics = [
        [activeOperators, pl.superAdmin.metrics.activeOperators],
        [lockerOperators, pl.superAdmin.metrics.lockerOperators],
        [internationalOperators, pl.superAdmin.metrics.internationalOperators],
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

export default OperatorMetrics;
