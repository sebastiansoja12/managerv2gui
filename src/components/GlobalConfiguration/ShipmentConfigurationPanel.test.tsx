import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import pl from "../../i18n/translate";
import TenantConfigurationService from "../../hooks/TenantConfigurationService";
import ShipmentConfigurationPanel from "./ShipmentConfigurationPanel";
import {ShipmentConfigurationApi} from "./model/ShipmentConfiguration";

const SHIPMENT_CONFIGURATION_STORAGE_KEY = "manager.globalConfiguration.shipments";

jest.mock("../../hooks/TenantConfigurationService", () => ({
    __esModule: true,
    default: {
        getCurrentShipmentConfiguration: jest.fn(),
        updateCurrentShipmentConfiguration: jest.fn(),
        updateCurrentShipmentConfigurationSection: jest.fn(),
    },
}));

jest.mock("../../auth/AuthState", () => ({
    useAuthState: () => ({user: {departmentCode: "KT1"}}),
}));

const shipmentConfigurationApi: ShipmentConfigurationApi = {
    validationConfiguration: {
        validateAddressData: true,
        requireSenderReference: false,
        validatePostalCode: true,
    },
    labelConfiguration: {
        autoGenerateLabels: false,
        includeReturnLabel: false,
        attachPackingSlip: false,
        labelFormat: "PDF_A6",
    },
    shipmentLimits: {
        maxWeight: 31.5,
        minWeight: 0.2,
        maxLength: 120,
        maxWidth: 80,
        maxHeight: 80,
        maxShipmentValue: 5000,
        allowOversized: false,
    },
    workflowConfiguration: {
        defaultStatus: "CREATED",
        defaultServiceLevel: "STANDARD",
        autoAssignCourier: false,
        autoCloseDelivered: true,
        generateTrackingNumber: false,
        cancellationWindowMinutes: 30,
        pickupCutoffTime: "16:00",
    },
    trackingNumberRule: {
        prefixMode: "CUSTOM",
        key: "MGR",
        separator: "-",
        source: "SEQUENCE",
        randomLength: 8,
        includeDate: true,
        dateFormat: "YYYYMMDD",
        uppercase: true,
    },
    notificationConfiguration: {
        notifyRecipientOnCreated: true,
        notifyRecipientOnDispatched: true,
        notifyRecipientOnDelivered: true,
        notifySenderOnException: true,
        notificationChannel: "SMS",
    },
    deliveryConfiguration: {
        requireHandoverToken: false,
        proofOfDelivery: "SIGNATURE",
        maxDeliveryAttempts: 2,
        allowNeighbourDelivery: false,
        allowSafePlaceDelivery: false,
        redirectToPickupPointAfterFailure: true,
    },
    returnConfiguration: {
        allowReturns: true,
        returnWindowDays: 14,
        autoReturnAfterFailedDelivery: true,
        pickupPointStorageDays: 7,
        requireReturnReason: false,
    },
    paymentConfiguration: {
        allowCashOnDelivery: true,
        maxCashOnDeliveryAmount: 5000,
        cashOnDeliveryPaymentMethod: "BOTH",
        requireInsuranceAboveValue: 0,
    },
    slaConfiguration: {
        economySlaHours: 96,
        standardSlaHours: 48,
        expressSlaHours: 24,
        flagDelayedAfterHours: 24,
        requireExceptionNote: true,
        escalateDelaysToDepartmentManager: false,
    },
    dataRetentionConfiguration: {
        anonymizeRecipientDataAfterDays: 365,
        archiveClosedShipmentsAfterDays: 90,
        deliveryPhotoRetentionDays: 180,
    },
};

const tenantConfigurationServiceMock = jest.mocked(TenantConfigurationService);

describe("ShipmentConfigurationPanel", () => {
    beforeEach(() => {
        window.localStorage.clear();
        jest.clearAllMocks();
        tenantConfigurationServiceMock.getCurrentShipmentConfiguration.mockResolvedValue({
            data: shipmentConfigurationApi,
            status: 200,
        });
        tenantConfigurationServiceMock.updateCurrentShipmentConfigurationSection.mockImplementation(
            async (section, sectionConfiguration) => ({
                data: {...shipmentConfigurationApi, [section]: sectionConfiguration},
                status: 200,
            }),
        );
    });

    const waitForConfigurationLoad = async () => {
        await waitFor(() => {
            expect(screen.queryByText(pl.globalConfiguration.shipmentConfiguration.messages.loading))
                .not.toBeInTheDocument();
        });
    };

    const saveGroupButton = (category: string) => screen.getByRole("button", {
        name: `${pl.common.saveChanges}: ${category}`,
    });

    it("loads shipment settings from API and saves changes", async () => {
        render(<ShipmentConfigurationPanel />);

        await waitForConfigurationLoad();
        expect(await screen.findByText(pl.globalConfiguration.shipmentConfiguration.categories.labels))
            .toBeInTheDocument();
        const addressValidation = await screen.findByRole("checkbox", {
            name: pl.globalConfiguration.shipmentConfiguration.fields.validateAddressData.label,
        });
        expect(addressValidation).toBeChecked();
        expect(screen.getByText(pl.globalConfiguration.shipmentConfiguration.categories.limits)).toBeInTheDocument();
        expect(screen.getByText(pl.globalConfiguration.shipmentConfiguration.categories.workflow)).toBeInTheDocument();
        expect(screen.getByText(pl.globalConfiguration.shipmentConfiguration.categories.notifications)).toBeInTheDocument();
        expect(screen.getByRole("checkbox", {
            name: pl.globalConfiguration.shipmentConfiguration.fields.requireSenderReference.label,
        })).not.toBeChecked();

        const validationSaveButton = saveGroupButton(
            pl.globalConfiguration.shipmentConfiguration.categories.validation,
        );
        expect(validationSaveButton).toBeDisabled();

        fireEvent.click(addressValidation);
        expect(validationSaveButton).toBeEnabled();
        expect(saveGroupButton(pl.globalConfiguration.shipmentConfiguration.categories.limits)).toBeDisabled();
        fireEvent.click(validationSaveButton);

        await waitFor(() => {
            expect(tenantConfigurationServiceMock.updateCurrentShipmentConfigurationSection).toHaveBeenCalledWith(
                "validationConfiguration",
                {
                    validateAddressData: false,
                    requireSenderReference: false,
                    validatePostalCode: true,
                },
            );
        });
        expect(tenantConfigurationServiceMock.updateCurrentShipmentConfigurationSection).toHaveBeenCalledTimes(1);
        expect(tenantConfigurationServiceMock.updateCurrentShipmentConfiguration).not.toHaveBeenCalled();
        expect(await screen.findByText(pl.globalConfiguration.shipmentConfiguration.messages.saved))
            .toBeInTheDocument();
        const storedConfiguration = JSON.parse(
            window.localStorage.getItem(SHIPMENT_CONFIGURATION_STORAGE_KEY) || "{}",
        );
        expect(storedConfiguration.validateAddressData).toBe(false);
    });

    it("disables shipment limits when oversized shipments are allowed", async () => {
        render(<ShipmentConfigurationPanel />);

        await waitForConfigurationLoad();
        const maximumWeight = await screen.findByDisplayValue("31.5");
        const dimensionLimits = screen.getAllByDisplayValue(/^(120|80)$/);
        expect(maximumWeight).toBeEnabled();
        dimensionLimits.forEach((limit) => expect(limit).toBeEnabled());

        fireEvent.click(screen.getByRole("checkbox", {
            name: pl.globalConfiguration.shipmentConfiguration.fields.allowOversized.label,
        }));

        expect(maximumWeight).toBeDisabled();
        expect(dimensionLimits).toHaveLength(3);
        dimensionLimits.forEach((limit) => expect(limit).toBeDisabled());
    });

    it("configures the tracking number rule in the draft", async () => {
        render(<ShipmentConfigurationPanel />);

        await waitForConfigurationLoad();
        fireEvent.click(await screen.findByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.configure,
        }));

        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText(
            pl.globalConfiguration.shipmentConfiguration.trackingNumber.title,
        )).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(
            pl.globalConfiguration.shipmentConfiguration.trackingNumber.keyLabel,
        ), {target: {value: "CLIENT"}});
        fireEvent.change(screen.getByLabelText(
            pl.globalConfiguration.shipmentConfiguration.trackingNumber.sourceLabel,
        ), {target: {value: "shipmentId"}});
        fireEvent.click(screen.getByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.save,
        }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(screen.getByText("CLIENT-20260814-582104")).toBeInTheDocument();
    });

    it("uses the current department code as the tracking number prefix", async () => {
        render(<ShipmentConfigurationPanel />);

        await waitForConfigurationLoad();
        fireEvent.click(screen.getByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.configure,
        }));

        fireEvent.change(screen.getByLabelText(
            pl.globalConfiguration.shipmentConfiguration.trackingNumber.prefixModeLabel,
        ), {target: {value: "departmentCode"}});

        expect(screen.getByText("KT1-20260814-000042")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.save,
        }));
        fireEvent.click(saveGroupButton(pl.globalConfiguration.shipmentConfiguration.categories.workflow));

        await waitFor(() => {
            expect(tenantConfigurationServiceMock.updateCurrentShipmentConfigurationSection).toHaveBeenCalledWith(
                "trackingNumberRule",
                expect.objectContaining({
                    prefixMode: "DEPARTMENT_CODE",
                    key: "KT1",
                }),
            );
        });
        expect(await screen.findByText(pl.globalConfiguration.shipmentConfiguration.messages.saved))
            .toBeInTheDocument();
    });

    it("allows saving a tracking number rule without a prefix", async () => {
        render(<ShipmentConfigurationPanel />);

        await waitForConfigurationLoad();
        fireEvent.click(screen.getByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.configure,
        }));

        fireEvent.change(screen.getByLabelText(
            pl.globalConfiguration.shipmentConfiguration.trackingNumber.prefixModeLabel,
        ), {target: {value: "none"}});

        const saveRuleButton = screen.getByRole("button", {
            name: pl.globalConfiguration.shipmentConfiguration.trackingNumber.save,
        });
        expect(saveRuleButton).toBeEnabled();
        expect(screen.getByText("20260814-000042")).toBeInTheDocument();
        fireEvent.click(saveRuleButton);
        fireEvent.click(saveGroupButton(pl.globalConfiguration.shipmentConfiguration.categories.workflow));

        await waitFor(() => {
            expect(tenantConfigurationServiceMock.updateCurrentShipmentConfigurationSection).toHaveBeenCalledWith(
                "trackingNumberRule",
                expect.objectContaining({
                    prefixMode: "NONE",
                    key: "",
                }),
            );
        });
        expect(await screen.findByText(pl.globalConfiguration.shipmentConfiguration.messages.saved))
            .toBeInTheDocument();
    });

    it("locks the shipment settings the system does not use yet", async () => {
        const {fields, categories} = pl.globalConfiguration.shipmentConfiguration;
        render(<ShipmentConfigurationPanel />);
        await waitForConfigurationLoad();

        [fields.autoGenerateLabels, fields.autoAssignCourier, fields.notifySenderOnException,
            fields.redirectToPickupPointAfterFailure, fields.allowCashOnDelivery, fields.allowReturns]
            .forEach(({label}) => expect(screen.getByRole("checkbox", {name: label})).toBeDisabled());
        expect(screen.getByLabelText(fields.cashOnDeliveryPaymentMethod.label)).toBeDisabled();
        expect(screen.getByLabelText(fields.pickupCutoffTime.label)).toBeDisabled();
        [fields.validateAddressData, fields.notifyRecipientOnCreated, fields.allowNeighbourDelivery]
            .forEach(({label}) => expect(screen.getByRole("checkbox", {name: label})).toBeEnabled());

        [categories.returns, categories.sla, categories.dataRetention].forEach((category) => (
            expect(screen.queryByRole("button", {name: `${pl.common.saveChanges}: ${category}`}))
                .not.toBeInTheDocument()
        ));
        expect(saveGroupButton(categories.payments)).toBeInTheDocument();
    });
});
