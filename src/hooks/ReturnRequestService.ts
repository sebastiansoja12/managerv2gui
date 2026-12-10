import BackendClient from "../api/BackendClient";
import http from "../http-public";
import {
    ClientReturnCreated,
    ReturnRequestAccepted,
    ReturnRequestCodeRequest,
    ReturnRequestConfirmation,
    ReturnRequestOperator,
} from "../components/ReturnRequest/dto/ReturnRequest";

const client = new BackendClient(http);

const basePath = "/public/return-requests";

const getOperators = () => client.get<ReturnRequestOperator[]>(`${basePath}/operators`);

const requestCode = (request: ReturnRequestCodeRequest) => (
    client.post<ReturnRequestCodeRequest, ReturnRequestAccepted>(`${basePath}/codes`, request)
);

const confirm = (request: ReturnRequestConfirmation) => (
    client.post<ReturnRequestConfirmation, ClientReturnCreated>(`${basePath}/codes/verifications`, request)
);

const ReturnRequestService = {
    getOperators,
    requestCode,
    confirm,
};

export default ReturnRequestService;
