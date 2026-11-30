export type Identifier<T extends string | number = string | number> = {
    value: T;
};

export const FEATURES = [
    "DOMESTIC_SHIPPING",
    "INTERNATIONAL_SHIPPING",
    "EXPRESS_SHIPPING",
    "SAME_DAY_DELIVERY",
    "CASH_ON_DELIVERY",
    "PARCEL_LOCKERS",
    "PICKUP_POINTS",
    "HOME_DELIVERY",
    "SATURDAY_DELIVERY",
    "SUNDAY_DELIVERY",
    "RETURN_SHIPMENTS",
    "TRACKING",
    "INSURANCE",
] as const;

export type Feature = typeof FEATURES[number];

export type ShipmentLimits = {
    maxWeight: number;
    minWeight: number;
    maxLength: number;
    maxWidth: number;
    maxHeight: number;
    maxShipmentValue: number;
};

export type DeliveryTimeConfiguration = {
    minDeliveryDays: number;
    maxDeliveryDays: number;
    expressDeliveryDays: number;
    sameDayDeliveryHours: number;
    internationalDeliveryDays: number;
};

export type OperatorConfiguration = {
    features: Feature[];
    shipmentLimits: ShipmentLimits;
    deliveryTimeConfiguration: DeliveryTimeConfiguration;
};

export type Operator = {
    operatorId: Identifier;
    registeringUserId: Identifier<number>;
    taxId: Identifier<string>;
    supportsLockers: boolean;
    supportsInternationalShipping: boolean;
    supportsCashOnDelivery: boolean;
    contactPhone: string;
    contactEmail: string;
    companyName: string;
    contractStartDate: string;
    contractEndDate: string;
    foundedDate: string;
    configuration: OperatorConfiguration;
    status: "ACTIVE" | "INACTIVE" | string;
    createdAt?: string;
    updatedAt?: string;
};

export type CreateOperatorRequest = {
    userFirstName: string;
    userLastName: string;
    username: string;
    password: string;
    language: string;
    email: string;
    taxId: string;
    supportsLockers: boolean;
    supportsInternationalShipping: boolean;
    supportsCashOnDelivery: boolean;
    contactPhone: string;
    contactEmail: string;
    companyName: string;
    contractStartDate: string;
    contractEndDate: string;
    foundedDate: string;
    configuration: OperatorConfiguration;
    geocodingConfiguration: OperatorGeocodingConfigurationDraft;
    firstDepartment: FirstDepartmentDraft;
};

export type UpdateOperatorRequest = {
    taxId: string;
    supportsLockers: boolean;
    supportsInternationalShipping: boolean;
    supportsCashOnDelivery: boolean;
    contactPhone: string;
    contactEmail: string;
    companyName: string;
    contractStartDate: string;
    contractEndDate: string;
    foundedDate: string;
    configuration: OperatorConfiguration;
    status: "ACTIVE" | "INACTIVE" | string;
};

export type OperatorIdResponse = {
    value: number;
};

export type FirstDepartmentDraft = {
    departmentCode: string;
    city: string;
    street: string;
    postalCode: string;
    countryCode: string;
    openingHours: string;
    departmentType: string;
};

export type OperatorGeocodingConfigurationDraft = {
    apiUserName: string;
    apiPassword: string;
    apiKey: string;
    clientNumber: string;
    accessToken: string;
    refreshToken: string;
    enabled: boolean;
    provider: string;
};

export type OperatorDraft = CreateOperatorRequest & {
    operatorId?: string;
    registeringUserId?: number;
    status: "ACTIVE" | "INACTIVE" | string;
};

export const defaultFeatures: Feature[] = [
    "DOMESTIC_SHIPPING",
    "PICKUP_POINTS",
    "HOME_DELIVERY",
    "RETURN_SHIPMENTS",
    "TRACKING",
];

export const hasFeature = (configuration: Pick<OperatorConfiguration, "features"> | undefined, feature: Feature) =>
    Boolean(configuration?.features?.includes(feature));

export const defaultConfiguration: OperatorConfiguration = {
    features: defaultFeatures,
    shipmentLimits: {
        maxWeight: 31.5,
        minWeight: 0.1,
        maxLength: 120,
        maxWidth: 80,
        maxHeight: 80,
        maxShipmentValue: 5000,
    },
    deliveryTimeConfiguration: {
        minDeliveryDays: 1,
        maxDeliveryDays: 3,
        expressDeliveryDays: 1,
        sameDayDeliveryHours: 8,
        internationalDeliveryDays: 7,
    },
};

export const defaultFirstDepartment: FirstDepartmentDraft = {
    departmentCode: "",
    city: "",
    street: "",
    postalCode: "",
    countryCode: "PL",
    openingHours: "08:00-16:00",
    departmentType: "BRANCH",
};

export const defaultGeocodingConfiguration = (provider = ""): OperatorGeocodingConfigurationDraft => ({
    apiUserName: "",
    apiPassword: "",
    apiKey: "",
    clientNumber: "",
    accessToken: "",
    refreshToken: "",
    enabled: true,
    provider,
});

export const createEmptyOperatorDraft = (geocodingProvider = ""): OperatorDraft => ({
    userFirstName: "",
    userLastName: "",
    username: "",
    password: "",
    language: "pl",
    email: "",
    taxId: "",
    supportsLockers: false,
    supportsInternationalShipping: false,
    supportsCashOnDelivery: false,
    contactPhone: "",
    contactEmail: "",
    companyName: "",
    contractStartDate: "",
    contractEndDate: "",
    foundedDate: "",
    configuration: {
        ...defaultConfiguration,
        features: [...defaultFeatures],
        shipmentLimits: {...defaultConfiguration.shipmentLimits},
        deliveryTimeConfiguration: {...defaultConfiguration.deliveryTimeConfiguration},
    },
    geocodingConfiguration: defaultGeocodingConfiguration(geocodingProvider),
    firstDepartment: {...defaultFirstDepartment},
    status: "ACTIVE",
});

export const operatorToDraft = (operator: Operator): OperatorDraft => ({
    operatorId: String(operator.operatorId?.value ?? ""),
    registeringUserId: Number(operator.registeringUserId?.value ?? 1),
    userFirstName: "",
    userLastName: "",
    username: "",
    password: "",
    language: "pl",
    email: "",
    taxId: String(operator.taxId?.value ?? ""),
    supportsLockers: Boolean(operator.supportsLockers),
    supportsInternationalShipping: Boolean(operator.supportsInternationalShipping),
    supportsCashOnDelivery: Boolean(operator.supportsCashOnDelivery),
    contactPhone: operator.contactPhone || "",
    contactEmail: operator.contactEmail || "",
    companyName: operator.companyName || "",
    contractStartDate: operator.contractStartDate || "",
    contractEndDate: operator.contractEndDate || "",
    foundedDate: operator.foundedDate || "",
    configuration: operator.configuration
        ? {...operator.configuration, features: operator.configuration.features ?? []}
        : defaultConfiguration,
    geocodingConfiguration: defaultGeocodingConfiguration(),
    firstDepartment: {...defaultFirstDepartment},
    status: operator.status || "ACTIVE",
});

export const draftToOperator = (draft: OperatorDraft): Operator => ({
    operatorId: {value: draft.operatorId || "10000"},
    registeringUserId: {value: draft.registeringUserId || 1},
    taxId: {value: draft.taxId},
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
