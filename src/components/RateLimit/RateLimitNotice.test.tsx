import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import pl from "../../i18n/translate";
import RateLimitNotice from "./RateLimitNotice";
import {clearRateLimit, getRateLimitedUntil, parseRetryAfterSeconds, reportRateLimited} from "./rateLimitStore";

describe("RateLimitNotice", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        act(() => clearRateLimit());
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("stays hidden until a request is rate limited", () => {
        render(<RateLimitNotice/>);

        expect(screen.queryByText(String(pl.rateLimit.title))).not.toBeInTheDocument();
    });

    it("shows a countdown from Retry-After and hides when it expires", () => {
        render(<RateLimitNotice/>);

        act(() => reportRateLimited("3"));
        expect(screen.getByText(String(pl.rateLimit.title))).toBeInTheDocument();
        expect(screen.getByText(String(pl.rateLimit.retryIn).replace("{seconds}", "3"))).toBeInTheDocument();

        act(() => {
            jest.advanceTimersByTime(1000);
        });
        expect(screen.getByText(String(pl.rateLimit.retryIn).replace("{seconds}", "2"))).toBeInTheDocument();

        act(() => {
            jest.advanceTimersByTime(2000);
        });
        expect(screen.queryByText(String(pl.rateLimit.title))).not.toBeInTheDocument();
        expect(getRateLimitedUntil()).toBe(0);
    });

    it("can be dismissed", () => {
        render(<RateLimitNotice/>);
        act(() => reportRateLimited("30"));

        fireEvent.click(screen.getByRole("button"));

        expect(screen.queryByText(String(pl.rateLimit.title))).not.toBeInTheDocument();
    });

    it("falls back to a default delay when Retry-After is missing or invalid", () => {
        expect(parseRetryAfterSeconds(undefined)).toBe(10);
        expect(parseRetryAfterSeconds("abc")).toBe(10);
        expect(parseRetryAfterSeconds("4.2")).toBe(5);
    });
});
