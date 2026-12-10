import {ReturnReasonCode} from "../../Returns/model/ReturnPackage";

export interface IdValue<T> {
    value: T;
}

export interface ReturnRequestOperator {
    operatorId: IdValue<number>;
    name: string;
}

export interface ReturnRequestCodeRequest {
    operatorId: IdValue<number>;
    trackingNumber: IdValue<string>;
    email: string;
}

export interface ReturnRequestConfirmation {
    operatorId: IdValue<number>;
    trackingNumber: IdValue<string>;
    code: string;
    reasonCode: ReturnReasonCode;
}

export interface ReturnRequestAccepted {
    status: string;
}

export interface ClientReturnCreated {
    originalTrackingNumber: IdValue<string>;
    returnTrackingNumber: IdValue<string>;
    returnToken: string;
}

export const clientReturnReasonCodes: ReturnReasonCode[] = ["NO_LONGER_NEEDED", "DAMAGED", "WRONG_ITEM", "OTHER"];
