import {DeliveryCarrier, DeliveryTarget, DeliveryTargetType} from "./Delivery";

export type CourierIntake = {
    id: string;
    target: DeliveryTarget;
    courier: DeliveryCarrier;
    departmentId: string | null;
    acceptedBy: string | null;
    broughtAt: string;
};

export type CourierIntakePage = {
    items: CourierIntake[];
    page: number;
    size: number;
    hasNext: boolean;
};

export type CourierIntakeFilter = {
    supplierId?: string;
    departmentId?: string;
    targetType?: DeliveryTargetType;
    broughtFrom?: string;
    broughtTo?: string;
};
