const mockManagerRequest = jest.fn();

jest.mock("../http-common", () => ({
    __esModule: true,
    default: {
        request: (...args: unknown[]) => mockManagerRequest(...args),
    },
}));

import DeliveryService from "./DeliveryService";

const LARGE_ID = "8848895274846433832";

describe("DeliveryService courier work", () => {
    beforeEach(() => mockManagerRequest.mockReset());

    it("reads supplier identifiers and work without a courier", async () => {
        mockManagerRequest.mockResolvedValue({status: 200, data: [
            {supplierId: {value: LARGE_ID}, toDo: 1, failed: 0, completed: 0},
            {supplierId: {value: 30}, toDo: 1, failed: 0, completed: 0},
            {supplierId: null, toDo: 2, failed: 0, completed: 0},
        ]});

        const {data} = await DeliveryService.getCourierWork("3");

        expect(data.map((summary) => summary.supplierId)).toEqual([LARGE_ID, "30", null]);
    });

    it("sends identifiers as objects when the courier is changed", async () => {
        mockManagerRequest.mockResolvedValue({status: 200, data: {changedDeliveryIds: [{value: "delivery-1"}]}});

        const {data} = await DeliveryService.reassignCourierWork({
            deliveryIds: ["delivery-1"], currentSupplierId: null, nextSupplierId: LARGE_ID, nextVehicleId: null});

        expect(mockManagerRequest).toHaveBeenCalledWith(expect.objectContaining({
            method: "PUT",
            url: "/deliveries/courier-work/suppliers",
            data: {deliveryIds: [{value: "delivery-1"}], currentSupplierId: null, nextSupplierId: {value: LARGE_ID},
                nextVehicleId: null},
        }));
        expect(data.changedDeliveryIds).toEqual(["delivery-1"]);
    });
});
