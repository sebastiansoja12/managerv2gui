import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import ReturnRequestService from "../../hooks/ReturnRequestService";
import pl from "../../i18n/translate";
import ReturnRequestApplication, {resolveReturnRequestError} from "./ReturnRequestApplication";

jest.mock("jsbarcode", () => jest.fn());

jest.mock("../../hooks/ReturnRequestService", () => ({
    __esModule: true,
    default: {getOperators: jest.fn(), requestCode: jest.fn(), confirm: jest.fn()},
}));

const mockedService = ReturnRequestService as jest.Mocked<typeof ReturnRequestService>;

const renderPage = () => render(<MemoryRouter><ReturnRequestApplication/></MemoryRouter>);

const fillDetails = async () => {
    await screen.findByRole("option", {name: "Fast Courier"});
    fireEvent.change(screen.getByLabelText(new RegExp(pl.returnRequest.details.operator)), {target: {value: "7"}});
    fireEvent.change(screen.getByLabelText(new RegExp(pl.returnRequest.details.trackingNumber)), {target: {value: " TRK-1 "}});
    fireEvent.change(screen.getByLabelText(new RegExp(pl.returnRequest.details.email)), {target: {value: " anna@example.com "}});
    fireEvent.click(screen.getByRole("button", {name: pl.returnRequest.details.submit}));
};

describe("ReturnRequestApplication", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedService.getOperators.mockResolvedValue({
            status: 200,
            data: [{operatorId: {value: 7}, name: "Fast Courier"}],
        });
        mockedService.requestCode.mockResolvedValue({status: 202, data: {status: "ACCEPTED"}});
    });

    it("goes to code step after requesting a code even when data does not match", async () => {
        renderPage();
        await fillDetails();

        expect(await screen.findByText(pl.returnRequest.code.sent)).toBeInTheDocument();
        expect(mockedService.requestCode).toHaveBeenCalledWith({
            operatorId: {value: 7},
            trackingNumber: {value: "TRK-1"},
            email: "anna@example.com",
        });
    });

    it("shows token and return tracking number after confirmation", async () => {
        mockedService.confirm.mockResolvedValue({
            status: 200,
            data: {
                originalTrackingNumber: {value: "TRK-1"},
                returnTrackingNumber: {value: "RET-9"},
                returnToken: "RT-123",
            },
        });
        renderPage();
        await fillDetails();
        fireEvent.change(await screen.findByLabelText(new RegExp(pl.returnRequest.code.label)), {target: {value: "123456"}});
        fireEvent.click(screen.getByRole("button", {name: pl.returnRequest.code.submit}));

        expect(await screen.findByText("RT-123", {selector: ".return-request-token code"})).toBeInTheDocument();
        expect(screen.getByText("RET-9", {selector: ".return-request-tracking"})).toBeInTheDocument();
        expect(mockedService.confirm).toHaveBeenCalledWith({
            operatorId: {value: 7},
            trackingNumber: {value: "TRK-1"},
            code: "123456",
            reasonCode: "NO_LONGER_NEEDED",
        });
    });

    it("defaults reason to NO_LONGER_NEEDED", async () => {
        renderPage();
        await screen.findByRole("option", {name: "Fast Courier"});

        expect(screen.getByLabelText(new RegExp(pl.returnRequest.details.reason))).toHaveValue("NO_LONGER_NEEDED");
    });

    it("maps RETURN_REQUEST_CODE_EXPIRED to the expired message", () => {
        const error = {status: 410, message: "x", details: {properties: {code: "RETURN_REQUEST_CODE_EXPIRED"}}};

        expect(resolveReturnRequestError(error)).toBe(pl.problems.RETURN_REQUEST_CODE_EXPIRED);
    });

    it("falls back to the generic message for other errors", async () => {
        expect(resolveReturnRequestError({status: 500, message: "x"})).toBe(pl.returnRequest.errors.generic);
        await waitFor(() => undefined);
    });
});
