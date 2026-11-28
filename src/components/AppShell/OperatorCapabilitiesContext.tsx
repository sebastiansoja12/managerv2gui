import React, {createContext, ReactNode, useContext, useEffect, useState} from "react";
import {useAuthState} from "../../auth/AuthState";
import OperatorConfigurationService from "../../hooks/OperatorConfigurationService";

export const CAPABILITIES_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

type CapabilityStatus = "loading" | "available" | "unavailable";

type OperatorCapabilitiesContextValue = {
    returnsStatus: CapabilityStatus;
    paymentsStatus?: CapabilityStatus;
};

type LoadedCapabilities = {
    identity: string;
    returnsAvailable: boolean;
    paymentsAvailable: boolean;
};

export const OperatorCapabilitiesContext = createContext<OperatorCapabilitiesContextValue>({
    returnsStatus: "unavailable",
    paymentsStatus: "unavailable",
});

export const useOperatorCapabilities = () => useContext(OperatorCapabilitiesContext);

export function OperatorCapabilitiesProvider({children}: {children: ReactNode}) {
    const {status, user} = useAuthState();
    const identity = status === "authenticated" && user?.operatorId
        ? `${user.operatorId.value}:${user.userId.value}` : "";
    const [capabilities, setCapabilities] = useState<LoadedCapabilities | null>(null);

    useEffect(() => {
        if (!identity) {
            return undefined;
        }

        let active = true;
        let latestRequest = 0;
        let lastRequestedAt = 0;
        const loadCapabilities = () => {
            const request = ++latestRequest;
            lastRequestedAt = Date.now();
            Promise.all([
                OperatorConfigurationService.getCurrent()
                    .then((response) => response.data?.shippingCapabilities?.supportsReturnShipments === true)
                    .catch(() => false),
                OperatorConfigurationService.getCurrentShipmentConfiguration()
                    .then((response) => response.data?.paymentConfiguration?.paymentsEnabled === true)
                    .catch(() => false),
            ]).then(([returnsAvailable, paymentsAvailable]) => {
                if (active && request === latestRequest) {
                    setCapabilities({identity, returnsAvailable, paymentsAvailable});
                }
            });
        };
        const refreshWhenStale = () => {
            if (document.visibilityState === "visible"
                && Date.now() - lastRequestedAt >= CAPABILITIES_REFRESH_INTERVAL_MS) {
                loadCapabilities();
            }
        };
        loadCapabilities();
        window.addEventListener("focus", refreshWhenStale);
        document.addEventListener("visibilitychange", refreshWhenStale);

        return () => {
            active = false;
            window.removeEventListener("focus", refreshWhenStale);
            document.removeEventListener("visibilitychange", refreshWhenStale);
        };
    }, [identity]);

    const capabilityStatus = (available: (loaded: LoadedCapabilities) => boolean): CapabilityStatus => (
        !identity ? "unavailable"
            : !capabilities || capabilities.identity !== identity ? "loading"
                : available(capabilities) ? "available" : "unavailable"
    );
    const returnsStatus = capabilityStatus((loaded) => loaded.returnsAvailable);
    const paymentsStatus = capabilityStatus((loaded) => loaded.paymentsAvailable);

    return (
        <OperatorCapabilitiesContext.Provider value={{returnsStatus, paymentsStatus}}>
            {children}
        </OperatorCapabilitiesContext.Provider>
    );
}
