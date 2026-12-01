import React, {useEffect, useState} from "react";
import {Alert} from "components/ui";
import pl from "../../i18n/translate";
import {clearRateLimit, useRateLimitedUntil} from "./rateLimitStore";

const secondsLeft = (until: number) => Math.max(0, Math.ceil((until - Date.now()) / 1000));

function RateLimitNotice() {
    const blockedUntil = useRateLimitedUntil();
    const [remaining, setRemaining] = useState(() => secondsLeft(blockedUntil));

    useEffect(() => {
        setRemaining(secondsLeft(blockedUntil));
        if (blockedUntil === 0) {
            return undefined;
        }
        const interval = window.setInterval(() => {
            const left = secondsLeft(blockedUntil);
            setRemaining(left);
            if (left === 0) {
                clearRateLimit();
            }
        }, 1000);
        return () => window.clearInterval(interval);
    }, [blockedUntil]);

    if (blockedUntil === 0 || remaining === 0) {
        return null;
    }

    return (
        <div aria-live="assertive" className="fixed inset-x-4 top-4 z-[1000] mx-auto max-w-md">
            <Alert severity="warning" onClose={clearRateLimit}>
                <strong className="block">{pl.rateLimit.title}</strong>
                <span>{String(pl.rateLimit.retryIn).replace("{seconds}", String(remaining))}</span>
            </Alert>
        </div>
    );
}

export default RateLimitNotice;
