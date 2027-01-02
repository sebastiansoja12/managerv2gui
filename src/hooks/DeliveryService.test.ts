import DeliveryService from "./DeliveryService";

const mockRequest = jest.fn();

jest.mock("../http-common", () => ({
    __esModule: true,
    default: {request: (...args: unknown[]) => mockRequest(...args)},
}));

const LARGE_ID = "8848895274846433832";

const sort = {field: "CREATED", direction: "desc"} as const;

describe("DeliveryService", () => {
    beforeEach(() => mockRequest.mockReset());

    it("sends only the filters that are set", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {items: [], page: 0, size: 25, hasNext: false}});

        await DeliveryService.query(0, 25, {statuses: ["CREATED", "IN_PROGRESS"], hideCanceled: true,
            hideClosed: false, text: "", attemptResults: []}, sort);

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            url: "/deliveries/query",
            params: {page: 0, size: 25, sort: "CREATED", direction: "DESC", statuses: "CREATED,IN_PROGRESS",
                hideCanceled: true},
        }));
    });

    it("searches what couriers brought", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {page: 1, size: 10, hasNext: false, items: [{
            id: {value: "s-1"}, target: {type: "PALLET", id: "PAL-1"},
            courier: {supplierId: {value: LARGE_ID}, vehicleId: null}, departmentId: {value: 3},
            acceptedBy: {value: 5}, broughtAt: "2027-01-02T08:00:00"}]}});

        const {data} = await DeliveryService.queryIntakes(1, 10, {supplierId: LARGE_ID, broughtFrom: undefined});

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            url: "/deliveries/intakes", params: {page: 1, size: 10, supplierId: LARGE_ID}}));
        expect(data.items).toEqual([{id: "s-1", target: {type: "PALLET", id: "PAL-1"},
            courier: {supplierId: LARGE_ID, vehicleId: null}, departmentId: "3", acceptedBy: "5",
            broughtAt: "2027-01-02T08:00:00"}]);
    });

    it("reads identifiers as strings", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {
            id: {value: "d-1"}, target: {type: "SHIPMENT", id: "10"}, status: "IN_PROGRESS", currentDepartmentId: null,
            carrier: {supplierId: {value: "8848895274846433832"}, vehicleId: {value: 21}},
            steps: [{stepNumber: 1, userId: {value: 5}, location: {type: "SENDER", departmentId: {value: 1}}}],
        }});

        const {data} = await DeliveryService.get("d-1");

        expect(data).toEqual({
            id: "d-1", target: {type: "SHIPMENT", id: "10"}, status: "IN_PROGRESS", currentDepartmentId: null,
            carrier: {supplierId: "8848895274846433832", vehicleId: "21"},
            steps: [{stepNumber: 1, userId: "5", location: {type: "SENDER", departmentId: "1"}}],
        });
    });

    it("loads the latest delivery of a shipment", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {id: {value: "d-1"}}});

        const {data} = await DeliveryService.getLatest({type: "SHIPMENT", id: LARGE_ID});

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            url: `/deliveries/targets/SHIPMENT/${LARGE_ID}`}));
        expect(data.id).toBe("d-1");
    });

    it("loads the related deliveries", async () => {
        mockRequest.mockResolvedValue({status: 200, data: [{earlierDeliveryId: {value: "d-1"},
            laterDeliveryId: {value: "d-2"}, type: "CONSOLIDATION", createdAt: "2026-12-29T12:00:00"}]});

        const {data} = await DeliveryService.getRelations("d-1");

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({url: "/deliveries/d-1/relations"}));
        expect(data).toEqual([{earlierDeliveryId: "d-1", laterDeliveryId: "d-2", type: "CONSOLIDATION",
            createdAt: "2026-12-29T12:00:00"}]);
    });

    it("creates a derived delivery", async () => {
        mockRequest.mockResolvedValue({status: 201, data: {value: "d-2"}});

        const {data} = await DeliveryService.createDerived({
            target: {type: "SHIPMENT", id: "2"}, source: {type: "SHIPMENT", id: "1"}, derivationType: "RETURN",
            destinationDepartmentId: null, signatureRequired: false,
        });

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            method: "POST", url: "/deliveries/derived"}));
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

        await DeliveryService.assignCarrier("d-1", carrier);
        await DeliveryService.unassignCarrier("d-1");
        await DeliveryService.changePlan("d-1", plan);

        expect(mockRequest.mock.calls.map(([{method, url, data}]) => [method, url, data])).toEqual([
            ["PUT", "/deliveries/d-1/carriers", carrier],
            ["DELETE", "/deliveries/d-1/carriers", undefined],
            ["PUT", "/deliveries/d-1/plans", plan],
        ]);
    });

    it("reads supplier identifiers and work without a courier", async () => {
        mockRequest.mockResolvedValue({status: 200, data: [
            {supplierId: {value: LARGE_ID}, toDo: 1, failed: 0, completed: 0},
            {supplierId: {value: 30}, toDo: 1, failed: 0, completed: 0},
            {supplierId: null, toDo: 2, failed: 0, completed: 0},
        ]});

        const {data} = await DeliveryService.getCourierWork("3");

        expect(data.map((summary) => summary.supplierId)).toEqual([LARGE_ID, "30", null]);
    });

    it("sends identifiers as objects when the courier is changed", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {changedDeliveryIds: [{value: "delivery-1"}]}});

        const {data} = await DeliveryService.reassignCourierWork({
            deliveryIds: ["delivery-1"], currentSupplierId: null, nextSupplierId: LARGE_ID, nextVehicleId: null});

        expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
            method: "PUT",
            url: "/deliveries/courier-work/suppliers",
            data: {deliveryIds: [{value: "delivery-1"}], currentSupplierId: null, nextSupplierId: {value: LARGE_ID},
                nextVehicleId: null},
        }));
        expect(data.changedDeliveryIds).toEqual(["delivery-1"]);
    });
});
