const mockManagerRequest = jest.fn();

jest.mock("../http-common", () => ({
    __esModule: true,
    default: {
        request: (...args: unknown[]) => mockManagerRequest(...args),
    },
}));

import ShipmentService from "./ShipmentService";

describe("ShipmentService", () => {
    beforeEach(() => {
        mockManagerRequest.mockReset();
    });

    it("loads the tracking numbers of many shipments at once", async () => {
        mockManagerRequest.mockResolvedValue({data: {"10": "KT1-1"}, status: 200});

        const {data} = await ShipmentService.getTrackingNumbers(["10", "11"]);

        expect(mockManagerRequest).toHaveBeenCalledWith(expect.objectContaining({
            url: "/shipments/tracking-numbers", params: {shipmentIds: "10,11"}}));
        expect(data).toEqual({"10": "KT1-1"});
    });

    it("searches shipments only through the read model endpoint", async () => {
        mockManagerRequest.mockResolvedValue({data: [], status: 200});

        await ShipmentService.search({
            senderName: "Anna",
            page: 0,
            size: 100,
        });

        expect(mockManagerRequest).toHaveBeenCalledWith({
            method: "POST",
            url: "/shipments/read-model/search",
            data: {
                senderName: "Anna",
                page: 0,
                size: 100,
            },
        });
    });

    it("loads shipment details by tracking number", async () => {
        mockManagerRequest.mockResolvedValue({data: {}, status: 200});

        await ShipmentService.getDetailsByTrackingNumber("MGR-1");

        expect(mockManagerRequest).toHaveBeenCalledWith(expect.objectContaining({
            method: "GET",
            url: "/shipments/tracking-numbers/MGR-1/details",
        }));
    });
});
