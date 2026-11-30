import {CreateOperatorRequest, Feature, Operator, OperatorDraft, UpdateOperatorRequest} from "../../Operators/model/Operator";

export const getOperatorIdValue = (operator: Operator) => String(operator.operatorId?.value ?? "");

export const toCreateRequest = (draft: OperatorDraft): CreateOperatorRequest => ({
    userFirstName: draft.userFirstName,
    userLastName: draft.userLastName,
    username: draft.username,
    password: draft.password,
    language: draft.language,
    email: draft.email,
    taxId: draft.taxId,
    supportsLockers: draft.supportsLockers,
    supportsInternationalShipping: draft.supportsInternationalShipping,
    supportsCashOnDelivery: draft.supportsCashOnDelivery,
    contactPhone: draft.contactPhone,
    contactEmail: draft.contactEmail,
    companyName: draft.companyName,
    contractStartDate: draft.contractStartDate,
    contractEndDate: draft.contractEndDate,
    foundedDate: draft.foundedDate,
    configuration: draft.configuration,
    geocodingConfiguration: draft.geocodingConfiguration,
    firstDepartment: draft.firstDepartment,
});

export const toUpdateRequest = (draft: OperatorDraft): UpdateOperatorRequest => ({
    taxId: draft.taxId,
    supportsLockers: draft.supportsLockers,
    supportsInternationalShipping: draft.supportsInternationalShipping,
    supportsCashOnDelivery: draft.supportsCashOnDelivery,
    contactPhone: draft.contactPhone,
    contactEmail: draft.contactEmail,
    companyName: draft.companyName,
    contractStartDate: draft.contractStartDate,
    contractEndDate: draft.contractEndDate,
    foundedDate: draft.foundedDate,
    configuration: draft.configuration,
    status: draft.status,
});

export const withFeature = (
    draft: OperatorDraft,
    feature: Feature,
    enabled: boolean,
): OperatorDraft => {
    const otherFeatures = (draft.configuration.features ?? []).filter((current) => current !== feature);
    return {
        ...draft,
        supportsLockers: feature === "PARCEL_LOCKERS" ? enabled : draft.supportsLockers,
        supportsInternationalShipping: feature === "INTERNATIONAL_SHIPPING" ? enabled : draft.supportsInternationalShipping,
        supportsCashOnDelivery: feature === "CASH_ON_DELIVERY" ? enabled : draft.supportsCashOnDelivery,
        configuration: {
            ...draft.configuration,
            features: enabled ? [...otherFeatures, feature] : otherFeatures,
        },
    };
};
