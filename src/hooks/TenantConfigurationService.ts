import BackendClient from "../api/BackendClient";
import http from "../http-common";
import {
    DepartmentConfiguration,
    DepartmentConfigurationOverride,
} from "../components/GlobalConfiguration/model/DepartmentConfiguration";
import {
    CommunicationConfigurationApi,
    FleetConfigurationApi,
    PickupPointConfigurationApi,
    RegionalConfigurationApi,
    SortingConfigurationApi,
} from "../components/GlobalConfiguration/model/TenantSettingsConfiguration";
import {
    ShipmentConfigurationApi,
    ShipmentConfigurationSection,
} from "../components/GlobalConfiguration/model/ShipmentConfiguration";
import {Feature} from "../components/Tenants/model/Tenant";

const client = new BackendClient(http);

type CurrentTenantConfiguration = {
    features: Feature[];
};

const getCurrent = () => client.get<CurrentTenantConfiguration>("/tenant-configurations");

const getCurrentShipmentConfiguration = () => (
    client.get<ShipmentConfigurationApi>("/tenant-configurations/shipment")
);

const updateCurrentShipmentConfiguration = (configuration: ShipmentConfigurationApi) => (
    client.put<ShipmentConfigurationApi, ShipmentConfigurationApi>(
        "/tenant-configurations/shipment",
        configuration,
    )
);

const shipmentConfigurationSectionPaths: Record<ShipmentConfigurationSection, string> = {
    validationConfiguration: "validation",
    labelConfiguration: "labels",
    shipmentLimits: "limits",
    workflowConfiguration: "workflow",
    trackingNumberRule: "tracking-number-rule",
    notificationConfiguration: "notifications",
    deliveryConfiguration: "delivery",
    returnConfiguration: "returns",
    paymentConfiguration: "payments",
    slaConfiguration: "sla",
    dataRetentionConfiguration: "data-retention",
};

const updateCurrentShipmentConfigurationSection = <Section extends ShipmentConfigurationSection>(
    section: Section,
    sectionConfiguration: ShipmentConfigurationApi[Section],
) => (
    client.put<ShipmentConfigurationApi[Section], ShipmentConfigurationApi>(
        `/tenant-configurations/shipment/${shipmentConfigurationSectionPaths[section]}`,
        sectionConfiguration,
    )
);

const getCurrentDepartmentConfiguration = () => (
    client.get<DepartmentConfiguration>("/tenant-configurations/departments")
);

const getDepartmentConfiguration = (departmentId: number | string) => (
    client.get<DepartmentConfiguration>(`/tenant-configurations/departments/${encodeURIComponent(String(departmentId))}`)
);

const getDepartmentConfigurationOverride = (departmentId: number | string) => (
    client.get<DepartmentConfigurationOverride>(
        `/tenant-configurations/departments/${encodeURIComponent(String(departmentId))}/override`)
);

const updateDepartmentConfigurationOverride = (departmentId: number | string,
                                               override: DepartmentConfigurationOverride) => (
    client.put<DepartmentConfigurationOverride, DepartmentConfigurationOverride>(
        `/tenant-configurations/departments/${encodeURIComponent(String(departmentId))}/override`, override)
);

const updateCurrentDepartmentConfiguration = (configuration: DepartmentConfiguration) => (
    client.put<DepartmentConfiguration, DepartmentConfiguration>("/tenant-configurations/departments", configuration)
);

const getCurrentFleetConfiguration = () => (
    client.get<FleetConfigurationApi>("/tenant-configurations/fleet")
);

const updateCurrentFleetConfiguration = (configuration: FleetConfigurationApi) => (
    client.put<FleetConfigurationApi, FleetConfigurationApi>("/tenant-configurations/fleet", configuration)
);

const getCurrentCommunicationConfiguration = () => (
    client.get<CommunicationConfigurationApi>("/tenant-configurations/communication")
);

const updateCurrentCommunicationConfiguration = (configuration: CommunicationConfigurationApi) => (
    client.put<CommunicationConfigurationApi, CommunicationConfigurationApi>("/tenant-configurations/communication", configuration)
);

const getCurrentRegionalConfiguration = () => (
    client.get<RegionalConfigurationApi>("/tenant-configurations/regional")
);

const updateCurrentRegionalConfiguration = (configuration: RegionalConfigurationApi) => (
    client.put<RegionalConfigurationApi, RegionalConfigurationApi>("/tenant-configurations/regional", configuration)
);

const getCurrentSortingConfiguration = () => (
    client.get<SortingConfigurationApi>("/tenant-configurations/sorting")
);

const updateCurrentSortingConfiguration = (configuration: SortingConfigurationApi) => (
    client.put<SortingConfigurationApi, SortingConfigurationApi>("/tenant-configurations/sorting", configuration)
);

const getCurrentPickupPointConfiguration = () => (
    client.get<PickupPointConfigurationApi>("/tenant-configurations/pickup-points")
);

const updateCurrentPickupPointConfiguration = (configuration: PickupPointConfigurationApi) => (
    client.put<PickupPointConfigurationApi, PickupPointConfigurationApi>(
        "/tenant-configurations/pickup-points",
        configuration,
    )
);

const TenantConfigurationService = {
    getCurrent,
    getCurrentShipmentConfiguration,
    updateCurrentShipmentConfiguration,
    updateCurrentShipmentConfigurationSection,
    getCurrentDepartmentConfiguration,
    updateCurrentDepartmentConfiguration,
    getDepartmentConfiguration,
    getDepartmentConfigurationOverride,
    updateDepartmentConfigurationOverride,
    getCurrentFleetConfiguration,
    updateCurrentFleetConfiguration,
    getCurrentCommunicationConfiguration,
    updateCurrentCommunicationConfiguration,
    getCurrentRegionalConfiguration,
    updateCurrentRegionalConfiguration,
    getCurrentSortingConfiguration,
    updateCurrentSortingConfiguration,
    getCurrentPickupPointConfiguration,
    updateCurrentPickupPointConfiguration,
};

export default TenantConfigurationService;
