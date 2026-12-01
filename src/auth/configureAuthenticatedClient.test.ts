import {configureAuthenticatedClient, isSessionRejected, resolveRequestPath} from "./configureAuthenticatedClient";
import {clearRateLimit, getRateLimitedUntil} from "../components/RateLimit/rateLimitStore";

const axiosError = (status?: number) => ({
    isAxiosError: true,
    response: status === undefined ? undefined : {status},
});

describe("isSessionRejected", () => {
    test("ends the session only on 401 from refresh", () => {
        expect(isSessionRejected(axiosError(401))).toBe(true);
    });

    test("keeps the session on network errors and server failures", () => {
        expect(isSessionRejected(axiosError())).toBe(false);
        expect(isSessionRejected(axiosError(503))).toBe(false);
        expect(isSessionRejected(new Error("boom"))).toBe(false);
    });
});

describe("resolveRequestPath", () => {
    test("supports a relative API server URL", () => {
        expect(resolveRequestPath("/auth/login", "/v1/api")).toBe("/auth/login");
        expect(resolveRequestPath("/v1/api/auth/csrf", "/v1/api")).toBe("/v1/api/auth/csrf");
    });

    test("continues to support absolute API server URLs", () => {
        expect(resolveRequestPath("/auth/refresh", "https://manager.example/v1/api"))
            .toBe("/auth/refresh");
    });
});

describe("rate limited responses", () => {
    // setupTests mocks axios globally; these tests need the real client and interceptors.
    const {default: axios, AxiosError} = jest.requireActual("axios/dist/node/axios.cjs");

    const rateLimitedClient = () => configureAuthenticatedClient(axios.create({
        baseURL: "/v1/api",
        adapter: (config: unknown) => Promise.reject(new AxiosError("Too Many Requests", "ERR_BAD_REQUEST", config, null, {
            status: 429,
            statusText: "Too Many Requests",
            headers: {"retry-after": "7"},
            config,
            data: "",
        })),
    }));

    beforeEach(() => clearRateLimit());

    it("reports the Retry-After delay for regular requests", async () => {
        const before = Date.now();

        await expect(rateLimitedClient().get("/shipments")).rejects.toBeInstanceOf(AxiosError);

        expect(getRateLimitedUntil()).toBeGreaterThanOrEqual(before + 7000);
    });

    it("leaves throttled sign-in to the login page", async () => {
        await expect(rateLimitedClient().get("/auth/login")).rejects.toBeInstanceOf(AxiosError);

        expect(getRateLimitedUntil()).toBe(0);
    });
});
