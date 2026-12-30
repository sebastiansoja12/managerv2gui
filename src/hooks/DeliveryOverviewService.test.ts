import DeliveryOverviewService from "./DeliveryOverviewService";

const mockRequest = jest.fn();

jest.mock("../http-common", () => ({
    __esModule: true,
    default: {request: (...args: unknown[]) => mockRequest(...args)},
}));

const sort = {field: "CREATED", direction: "desc"} as const;

describe("DeliveryOverviewService", () => {
    beforeEach(() => mockRequest.mockReset());

    it("sends only the filters that are set", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {items: [], page: 0, size: 25, hasNext: false}});

        await DeliveryOverviewService.query(0, 25, {statuses: ["CREATED", "IN_PROGRESS"], hideCanceled: true,
            hideClosed: false, text: "", attemptResults: []}, sort);

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            url: "/v2/deliveries/query",
            params: {page: 0, size: 25, sort: "CREATED", direction: "DESC", statuses: "CREATED,IN_PROGRESS",
                hideCanceled: true},
        }));
    });

    it("reads identifiers as strings", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {
            id: {value: "d-1"}, target: {type: "SHIPMENT", id: "10"}, status: "IN_PROGRESS", currentDepartmentId: null,
            carrier: {supplierId: {value: "8848895274846433832"}, vehicleId: {value: 21}},
            steps: [{stepNumber: 1, userId: {value: 5}, location: {type: "SENDER", departmentId: {value: 1}}}],
        }});

        const {data} = await DeliveryOverviewService.get("d-1");

        expect(data).toEqual({
            id: "d-1", target: {type: "SHIPMENT", id: "10"}, status: "IN_PROGRESS", currentDepartmentId: null,
            carrier: {supplierId: "8848895274846433832", vehicleId: "21"},
            steps: [{stepNumber: 1, userId: "5", location: {type: "SENDER", departmentId: "1"}}],
        });
    });

    it("creates a derived delivery in the new module", async () => {
        mockRequest.mockResolvedValue({status: 201, data: {value: "d-2"}});

        const {data} = await DeliveryOverviewService.createDerived({
            target: {type: "SHIPMENT", id: "2"}, source: {type: "SHIPMENT", id: "1"}, derivationType: "RETURN",
            destinationDepartmentId: null, signatureRequired: false,
        });

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            method: "POST", url: "/v2/deliveries/derived"}));
        expect(data).toBe("d-2");
    });

    it("changes the courier and the plan of a delivery", async () => {
        mockRequest.mockResolvedValue({status: 204, data: undefined});
        const carrier = {supplierId: {value: "8848895274846433832"}, vehicleId: null};
        const plan = {
            origin: {departmentId: {value: 1}, method: "COURIER", pickupPointId: null},
            destination: {departmentId: null, method: "COURIER", pickupPointId: null},
            conditions: {signatureRequired: true, instructions: null, plannedAt: null},
        } as const;

        await DeliveryOverviewService.assignCarrier("d-1", carrier);
        await DeliveryOverviewService.unassignCarrier("d-1");
        await DeliveryOverviewService.changePlan("d-1", plan);

        expect(mockRequest.mock.calls.map(([{method, url, data}]) => [method, url, data])).toEqual([
            ["PUT", "/v2/deliveries/d-1/carriers", carrier],
            ["DELETE", "/v2/deliveries/d-1/carriers", undefined],
            ["PUT", "/v2/deliveries/d-1/plans", plan],
        ]);
    });
});
