jest.mock("axios", () => ({
    __esModule: true,
    default: {
        isAxiosError: (error: unknown) => Boolean((error as {isAxiosError?: boolean} | null)?.isAxiosError),
    },
}));

import {getBackendErrorMessage} from "./errorMessage";
import {problemCodeOf} from "./problemCode";
import {pl} from "../i18n/pl";
import {setLanguage} from "../i18n/languageStore";

const axiosError = (data: unknown, status = 404) => ({isAxiosError: true, response: {status, data}});

describe("getBackendErrorMessage", () => {
    beforeEach(() => setLanguage("pl"));

    it("translates the problem code of an axios error", () => {
        const error = axiosError({properties: {code: "OPERATOR_NOT_FOUND"}, detail: "Operator 5 does not exist"});

        expect(getBackendErrorMessage(error, "fallback")).toBe(pl.problems.OPERATOR_NOT_FOUND);
    });

    it("translates the problem code of an api error response", () => {
        const error = {message: "x", details: {properties: {code: "OPERATOR_NOT_FOUND"}}};

        expect(getBackendErrorMessage(error, "fallback")).toBe(pl.problems.OPERATOR_NOT_FOUND);
    });

    it("shows the detail when the code is unknown", () => {
        const error = axiosError({properties: {code: "BRAND_NEW"}, detail: "Raw detail"});

        expect(getBackendErrorMessage(error, "fallback")).toBe("Raw detail");
    });

    it("keeps reading non problem details bodies", () => {
        expect(getBackendErrorMessage(axiosError("Return belongs to another department", 403), "fallback"))
            .toBe("Return belongs to another department");
        expect(getBackendErrorMessage(axiosError({code: "INVALID_MCP_KEY", message: "Bad key"}, 400), "fallback"))
            .toBe("Bad key");
        expect(getBackendErrorMessage(axiosError("", 404), "fallback")).toBe("fallback");
    });
});

describe("problemCodeOf", () => {
    it("reads the code from a raw problem details body", () => {
        expect(problemCodeOf({properties: {code: "ACCESS_DENIED"}})).toBe("ACCESS_DENIED");
    });

    it("returns null when there is no code", () => {
        expect(problemCodeOf({detail: "x"})).toBeNull();
        expect(problemCodeOf(null)).toBeNull();
    });
});
