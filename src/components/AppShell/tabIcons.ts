import React from "react";
import {
    AccountTree,
    AdminPanelSettings,
    Analytics,
    ChatBubbleOutline,
    Dashboard,
    DevicesOther,
    FactCheckOutlined,
    Inventory2,
    Layers,
    LocalShipping,
    LocationOn,
    Loop,
    Map as MapIcon,
    Person,
    QrCodeScanner,
    ReportProblemOutlined,
    Route,
    Settings,
    SupportAgent,
    TaskAlt,
    UnarchiveOutlined,
    WarehouseRounded,
} from "components/ui/icons";

// Ordered from the most specific prefix, so the first match wins.
const tabIconsByPathPrefix: Array<[string, React.ElementType]> = [
    ["/pallets/scan", QrCodeScanner],
    ["/pallets/unload", UnarchiveOutlined],
    ["/shipment-scanner", QrCodeScanner],
    ["/shipment-route", Route],
    ["/pallets", Layers],
    ["/shipments", Inventory2],
    ["/shipment-details", LocalShipping],
    ["/shipment-control-center", LocalShipping],
    ["/parcels", Inventory2],
    ["/returns", Loop],
    ["/incidents", ReportProblemOutlined],
    ["/fleet-map", LocationOn],
    ["/warehouse-map", MapIcon],
    ["/deliveries/incomplete", ReportProblemOutlined],
    ["/deliveries/intakes", Inventory2],
    ["/deliveries", LocalShipping],
    ["/courier-deliveries", LocalShipping],
    ["/carriers", LocalShipping],
    ["/drivers", Person],
    ["/couriers", Person],
    ["/users", AdminPanelSettings],
    ["/depots", WarehouseRounded],
    ["/pickup-points", LocationOn],
    ["/device-pairing", DevicesOther],
    ["/processes", TaskAlt],
    ["/chat", ChatBubbleOutline],
    ["/analytics", Analytics],
    ["/audit-log", FactCheckOutlined],
    ["/support", SupportAgent],
    ["/profile", Person],
    ["/my-settings", Settings],
    ["/global-configuration", Settings],
];

export const getTabIcon = (path: string): React.ElementType => {
    if (path === "/") {
        return Dashboard;
    }

    const match = tabIconsByPathPrefix.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
    return match ? match[1] : AccountTree;
};
