import React from "react";
import {Location, Route, Routes} from "react-router-dom";
import OrganizationChat from "../Chat/OrganizationChat";
import Couriers from "../Couriers/Couriers";
import MyCourierSettings from "../Couriers/MyCourierSettings";
import CourierDetails from "../Couriers/CourierDetails";
import CourierDeliveries from "../Deliveries/CourierDeliveries";
import Deliveries from "../Deliveries/Deliveries";
import DeliveryEdit from "../Deliveries/DeliveryEdit";
import DeliveryDetails from "../Delivery/DeliveryDetails";
import DeliveryList from "../Delivery/DeliveryList";
import Departments from "../Departments";
import DepartmentDetailsView from "../Departments/DepartmentDetailsView";
import WarehouseMap from "../DepartmentMap/WarehouseMap";
import DevicePairing from "../Devices/DevicePairing";
import GlobalConfiguration from "../GlobalConfiguration/GlobalConfiguration";
import OperationalDashboard from "../Home/OperationalDashboard";
import ModulePlaceholder from "../Home/ModulePlaceholder";
import IncidentDetails from "../Incidents/IncidentDetails";
import IncidentList from "../Incidents/IncidentList";
import AnalyticsDashboard from "../Analytics/AnalyticsDashboard";
import BillingCustomers from "../Billing/BillingCustomers";
import InvoiceList from "../Billing/InvoiceList";
import InvoiceDetails from "../Billing/InvoiceDetails";
import PaymentDetails from "../Billing/PaymentDetails";
import PaymentList from "../Billing/PaymentList";
import PriceListEditor from "../Billing/PriceListEditor";
import FleetTrackingMap from "../FleetTracking/FleetTrackingMap";
import LoginPage from "../LoginPage/LoginPage";
import ProcessDetails from "../Process/ProcessDetails";
import Processes from "../Process/Processes";
import PalletCreate from "../Pallets/PalletCreate";
import PalletCreateFromShipments from "../Pallets/PalletCreateFromShipments";
import PalletByIdRedirect from "../Pallets/PalletByIdRedirect";
import PalletDetailsView from "../Pallets/PalletDetailsView";
import PalletList from "../Pallets/PalletList";
import PalletScanner from "../Pallets/PalletScanner";
import PalletUnload from "../Pallets/PalletUnload";
import CarrierList from "../Carriers/CarrierList";
import DriverList from "../Carriers/DriverList";
import CarrierDetailsView from "../Carriers/CarrierDetailsView";
import DriverDetailsView from "../Carriers/DriverDetailsView";
import PickupPointCatalog from "../PickupPoints/PickupPointCatalog";
import Returns from "../Returns/Returns";
import ShipmentCreate from "../Shipment/ShipmentCreate";
import ShipmentDetails from "../Shipment/ShipmentDetails";
import ShipmentHistoryDetails from "../Shipment/ShipmentHistoryDetails";
import ShipmentList from "../Shipment/ShipmentList";
import ShipmentRoute from "../ShipmentRoute/ShipmentRoute";
import ShipmentScanner from "../ShipmentScanner/ShipmentScanner";
import UserProfile from "../UserProfile/UserProfile";
import UsersPage from "../Users/UsersPage";
import {isPathAllowedForProfile, OperationalProfile} from "../../config/operationalProfile";
import {isPathAllowedForRole} from "../../config/roleAccess";
import {useAuthState} from "../../auth/AuthState";
import pl from "../../i18n/translate";
import AuditLogPage from "../AuditLog/AuditLogPage";
import {AppTabDefinition} from "./types";
import {arePickupPointsDisabled, useTenantCapabilities} from "./TenantCapabilitiesContext";

type AppRoutesProps = {
    onOpenTab?: (tab: AppTabDefinition) => void;
    operationalProfile?: OperationalProfile;
    location?: Partial<Location> | string;
};

function AppRoutes({onOpenTab, operationalProfile = "warehouse", location}: AppRoutesProps) {
    const {returnsStatus, paymentsStatus = "unavailable", features} = useTenantCapabilities();
    const {user} = useAuthState();
    const guarded = (path: string, element: React.ReactElement) => (
        isPathAllowedForProfile(path, operationalProfile) && isPathAllowedForRole(path, user?.role)
            ? element
            : <ModulePlaceholder forbidden title={pl.modules.placeholder.forbiddenTitle}/>
    );
    const guardedReturns = (element: React.ReactElement) => (
        returnsStatus === "loading" ? null
            : returnsStatus === "available" ? guarded("/returns", element)
                : <ModulePlaceholder description={pl.modules.placeholder.returnDisabledDescription}
                                     forbidden title={pl.modules.placeholder.forbiddenTitle}/>
    );
    const guardedBilling = (path: string, element: React.ReactElement) => (
        paymentsStatus === "loading" ? null
            : paymentsStatus === "available" ? guarded(path, element)
                : <ModulePlaceholder description={pl.modules.placeholder.paymentsDisabledDescription}
                                     forbidden title={pl.modules.placeholder.forbiddenTitle}/>
    );

    const guardedPickupPoints = (element: React.ReactElement) => (
        arePickupPointsDisabled(features)
            ? <ModulePlaceholder description={pl.modules.placeholder.pickupPointsDisabledDescription}
                                 forbidden title={pl.modules.placeholder.forbiddenTitle}/>
            : guarded("/pickup-points", element)
    );

    return (
        <Routes location={location}>
            <Route path="/" element={<OperationalDashboard onOpenTab={onOpenTab}/>}/>
            <Route path="depots" element={guarded("/depots", <Departments onOpenTab={onOpenTab}/>)}/>
            <Route path="departments/:departmentId" element={guarded("/departments/1", <DepartmentDetailsView onOpenTab={onOpenTab}/>)}/>
            <Route path="pickup-points" element={guardedPickupPoints(<PickupPointCatalog/>)}/>
            <Route path="parcels" element={guarded("/shipments/list", <ShipmentList onOpenTab={onOpenTab}/>)}/>
            <Route path="shipment-details" element={guarded("/shipment-details", <ShipmentList onOpenTab={onOpenTab} variant="details"/>)}/>
            <Route path="shipment-control-center" element={guarded("/shipment-details", <ShipmentList onOpenTab={onOpenTab} variant="details"/>)}/>
            <Route path="shipments" element={guarded("/shipments/list", <ShipmentList onOpenTab={onOpenTab}/>)}/>
            <Route path="shipments/list" element={guarded("/shipments/list", <ShipmentList onOpenTab={onOpenTab}/>)}/>
            <Route path="shipments/create" element={guarded("/shipments/create", <ShipmentCreate/>)}/>
            <Route path="shipments/tracking/:trackingNumber/edit" element={guarded("/shipments/tracking/:trackingNumber/edit", <ShipmentDetails/>)}/>
            <Route path="shipments/tracking/:trackingNumber/history" element={guarded("/shipments/tracking/:trackingNumber/history", <ShipmentHistoryDetails/>)}/>
            <Route path="analytics" element={guarded("/analytics", <AnalyticsDashboard/>)}/>
            <Route path="audit-log" element={guarded("/audit-log", <AuditLogPage onOpenTab={onOpenTab}/>)}/>
            <Route path="processes" element={guarded("/processes", <Processes/>)}/>
            <Route path="processes/:processId" element={guarded("/processes/1", <ProcessDetails/>)}/>
            <Route path="returns" element={guardedReturns(<Returns onOpenTab={onOpenTab}/>)}/>
            <Route path="incidents" element={guarded("/incidents", <IncidentList onOpenTab={onOpenTab}/>)}/>
            <Route path="incidents/:incidentId" element={guarded("/incidents/1", <IncidentDetails onOpenTab={onOpenTab}/>)}/>
            <Route path="fleet-map" element={guarded("/fleet-map", <FleetTrackingMap/>)}/>
            <Route path="warehouse-map" element={guarded("/warehouse-map", <WarehouseMap/>)}/>
            <Route path="deliveries" element={guarded("/deliveries", <Deliveries key="all"/>)}/>
            <Route path="deliveries/incomplete" element={guarded("/deliveries/incomplete", <Deliveries key="incomplete" variant="incomplete"/>)}/>
            <Route path="deliveries/overview" element={guarded("/deliveries/overview", <DeliveryList/>)}/>
            <Route path="deliveries/overview/:deliveryId" element={guarded("/deliveries/overview/1", <DeliveryDetails/>)}/>
            <Route path="deliveries/:deliveryId/edit" element={guarded("/deliveries/1/edit", <DeliveryEdit/>)}/>
            <Route path="returns/:returnId" element={guardedReturns(<Returns onOpenTab={onOpenTab}/>)}/>
            <Route path="couriers" element={guarded("/couriers", <Couriers/>)}/>
            <Route path="couriers/:supplierCode" element={guarded("/couriers", <CourierDetails/>)}/>
            <Route path="vehicles" element={guarded("/vehicles", <ModulePlaceholder title={pl.home.tiles.vehicles.title}/>)}/>
            <Route path="pallets" element={guarded("/pallets", <PalletList onOpenTab={onOpenTab} variant="all"/>)}/>
            <Route path="pallets/scan" element={guarded("/pallets/scan", <PalletScanner onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/unload" element={guarded("/pallets/unload", <PalletUnload onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/unload/:trackingNumber" element={guarded("/pallets/unload/1", <PalletUnload onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/create" element={guarded("/pallets/create", <PalletCreate onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/create-from-shipments" element={guarded("/pallets/create-from-shipments", <PalletCreateFromShipments onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/cancelled" element={guarded("/pallets/cancelled", <PalletList key="cancelled" onOpenTab={onOpenTab} variant="cancelled"/>)}/>
            <Route path="pallets/empty" element={guarded("/pallets/empty", <PalletList key="empty" onOpenTab={onOpenTab} variant="empty"/>)}/>
            <Route path="carriers" element={guarded("/carriers", <CarrierList onOpenTab={onOpenTab}/>)}/>
            <Route path="carriers/:carrierId" element={guarded("/carriers/1", <CarrierDetailsView onOpenTab={onOpenTab}/>)}/>
            <Route path="drivers" element={guarded("/drivers", <DriverList onOpenTab={onOpenTab}/>)}/>
            <Route path="drivers/:driverId" element={guarded("/drivers/1", <DriverDetailsView onOpenTab={onOpenTab}/>)}/>
            <Route path="pallets/by-id/:palletId" element={guarded("/pallets/tracking/1", <PalletByIdRedirect/>)}/>
            <Route path="pallets/tracking/:trackingNumber" element={guarded("/pallets/tracking/1", <PalletDetailsView onOpenTab={onOpenTab}/>)}/>
            <Route path="shipment-scanner" element={guarded("/shipment-scanner", <ShipmentScanner/>)}/>
            <Route path="shipment-route" element={guarded("/shipment-route", <ShipmentRoute/>)}/>
            <Route path="courier-deliveries" element={guarded("/courier-deliveries", <CourierDeliveries/>)}/>
            <Route path="suppliers" element={guarded("/suppliers", <ModulePlaceholder title={pl.navigation.suppliers}/>)}/>
            <Route path="users" element={guarded("/users", <UsersPage/>)}/>
            <Route path="chat" element={guarded("/chat", <OrganizationChat/>)}/>
            <Route path="deals" element={guarded("/deals", <ModulePlaceholder title={pl.navigation.deals}/>)}/>
            <Route path="billing" element={guardedBilling("/billing", <PaymentList onOpenTab={onOpenTab}/>)}/>
            <Route path="billing/payments/:paymentId" element={guardedBilling("/billing", <PaymentDetails/>)}/>
            <Route path="billing/invoices" element={guardedBilling("/billing/invoices", <InvoiceList/>)}/>
            <Route path="billing/invoices/:invoiceId" element={guardedBilling("/billing/invoices", <InvoiceDetails/>)}/>
            <Route path="billing/price-list" element={guardedBilling("/billing/price-list", <PriceListEditor/>)}/>
            <Route path="billing/customers" element={guardedBilling("/billing/customers", <BillingCustomers/>)}/>
            <Route path="support" element={guarded("/support", <ModulePlaceholder title={pl.navigation.support}/>)}/>
            <Route path="login" element={<LoginPage/>}/>
            <Route path="profile" element={<UserProfile/>}/>
            <Route path="device-pairing" element={guarded("/device-pairing", <DevicePairing/>)}/>
            <Route path="my-settings" element={guarded("/my-settings", <MyCourierSettings/>)}/>
            <Route path="global-configuration" element={guarded("/global-configuration", <GlobalConfiguration/>)}/>
        </Routes>
    );
}

export default AppRoutes;
