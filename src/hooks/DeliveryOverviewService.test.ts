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
            params: {page: 0, size: 25, sort: "CREATED", direction: "desc", statuses: "CREATED,IN_PROGRESS",
                hideCanceled: true},
        }));
    });

    it("refuses deliveries of the previous model", async () => {
        mockRequest.mockResolvedValue({status: 200, data: {id: "d-1", targetType: "SHIPMENT", lifecycleStatus: "CREATED"}});

        await expect(DeliveryOverviewService.get("d-1")).rejects.toThrow(pl.deliveryOverview.unavailable);
    });
});
