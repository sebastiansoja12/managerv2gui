import pl from "../i18n/translate";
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
            url: "/deliveries/query",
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

    it("refuses deliveries of the previous model", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {id: "d-1", targetType: "SHIPMENT", lifecycleStatus: "CREATED"}});

        await expect(DeliveryOverviewService.get("d-1")).rejects.toThrow(pl.deliveryOverview.unavailable);
    });
});
