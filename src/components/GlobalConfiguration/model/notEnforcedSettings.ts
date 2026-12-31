import {ShipmentConfigurationApi, ShipmentConfigurationSection} from "./ShipmentConfiguration";
import {CommunicationConfigurationApi, RegionalConfigurationApi} from "./TenantSettingsConfiguration";

/**
 * Settings the system stores but does not act on yet. The forms show them locked and tagged as coming soon.
 * Remove a setting from here in the same change that makes the backend enforce it.
 */
export type NotEnforcedSettings = readonly string[] | "ALL";

type ShipmentSettingKey = {
    [Section in ShipmentConfigurationSection]: keyof NonNullable<ShipmentConfigurationApi[Section]>;
}[ShipmentConfigurationSection];

const communication: ReadonlyArray<keyof CommunicationConfigurationApi> = [
    "senderName",
    "replyToEmail",
    "emailFooter",
    "logoUrl",
    "accentColor",
    "chatMessageRetentionDays",
    "chatAttachmentsAllowed",
    "chatMaxAttachmentSizeMb",
];

const regional: ReadonlyArray<keyof RegionalConfigurationApi> = [
    "dateFormat",
    "currency",
    "weightUnit",
    "lengthUnit",
    "workingDayStart",
    "workingDayEnd",
    "saturdayWorkingDay",
    "sundayWorkingDay",
];

const shipment: readonly ShipmentSettingKey[] = [
    "autoGenerateLabels",
    "includeReturnLabel",
    "attachPackingSlip",
    "autoAssignCourier",
    "autoCloseDelivered",
    "pickupCutoffTime",
    "notifySenderOnException",
    "redirectToPickupPointAfterFailure",
    "allowReturns",
    "returnWindowDays",
    "autoReturnAfterFailedDelivery",
    "pickupPointStorageDays",
    "requireReturnReason",
    "allowCashOnDelivery",
    "maxCashOnDeliveryAmount",
    "cashOnDeliveryPaymentMethod",
    "requireInsuranceAboveValue",
    "economySlaHours",
    "standardSlaHours",
    "expressSlaHours",
    "flagDelayedAfterHours",
    "requireExceptionNote",
    "escalateDelaysToDepartmentManager",
    "anonymizeRecipientDataAfterDays",
    "archiveClosedShipmentsAfterDays",
    "deliveryPhotoRetentionDays",
];

export const notEnforcedSettings = {
    communication,
    regional,
    shipment,
    fleet: "ALL",
    sorting: "ALL",
    pickupPoints: "ALL",
} as const;

export const isNotEnforced = (settings: NotEnforcedSettings, key: string) => (
    settings === "ALL" || settings.includes(key)
);
