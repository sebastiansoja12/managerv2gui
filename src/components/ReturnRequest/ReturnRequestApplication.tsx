import React, {FormEvent, useEffect, useState} from "react";
import {Alert, Button, TextField, Typography} from "components/ui";
import {CheckCircleOutline, ContentCopy, Print, Refresh, Undo} from "components/ui/icons";
import ReturnRequestService from "../../hooks/ReturnRequestService";
import {problemCodeOf, problemLabel} from "../../api/problemCode";
import pl from "../../i18n/translate";
import {ReturnReasonCode} from "../Returns/model/ReturnPackage";
import ReturnRequestLabel from "./ReturnRequestLabel";
import {ClientReturnCreated, clientReturnReasonCodes, ReturnRequestOperator} from "./dto/ReturnRequest";
import "./styles/return-request.css";

type ReturnRequestStep = "details" | "code" | "done";

const RESEND_DELAY_SECONDS = 60;

const SELECT_CLASS = "w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30";

export const resolveReturnRequestError = (error: unknown): string => {
    const code = problemCodeOf(error);
    const label = code?.startsWith("RETURN_REQUEST_") ? problemLabel(code) : null;
    return label || pl.returnRequest.errors.generic;
};

function ReturnRequestApplication() {
    const translations = pl.returnRequest;
    const [step, setStep] = useState<ReturnRequestStep>("details");
    const [operators, setOperators] = useState<ReturnRequestOperator[]>([]);
    const [operatorId, setOperatorId] = useState("");
    const [trackingNumber, setTrackingNumber] = useState("");
    const [email, setEmail] = useState("");
    const [reasonCode, setReasonCode] = useState<ReturnReasonCode>("NO_LONGER_NEEDED");
    const [code, setCode] = useState("");
    const [created, setCreated] = useState<ClientReturnCreated | null>(null);
    const [resendIn, setResendIn] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        ReturnRequestService.getOperators()
            .then((response) => setOperators(response.data))
            .catch((loadError) => setError(resolveReturnRequestError(loadError)));
    }, []);

    useEffect(() => {
        if (resendIn <= 0) {
            return undefined;
        }
        const timer = window.setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendIn]);

    const shipmentKey = () => ({
        operatorId: {value: Number(operatorId)},
        trackingNumber: {value: trackingNumber.trim()},
    });

    const requestCode = async () => {
        setLoading(true);
        setError(null);
        try {
            await ReturnRequestService.requestCode({...shipmentKey(), email: email.trim()});
            setCode("");
            setStep("code");
            setResendIn(RESEND_DELAY_SECONDS);
        } catch (requestError) {
            setError(resolveReturnRequestError(requestError));
        } finally {
            setLoading(false);
        }
    };

    const submitDetails = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        requestCode();
    };

    const confirm = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await ReturnRequestService.confirm({...shipmentKey(), code, reasonCode});
            setCreated(response.data);
            setStep("done");
        } catch (confirmError) {
            setError(resolveReturnRequestError(confirmError));
        } finally {
            setLoading(false);
        }
    };

    const operatorName = operators.find((operator) => String(operator.operatorId.value) === operatorId)?.name || "";
    const detailsComplete = operatorId && trackingNumber.trim() && email.trim();

    return (
        <main className="return-request-page login-page grid min-h-screen place-items-center bg-background px-4 py-10">
            <section className="return-request-card login-card rounded-3xl border border-border bg-card p-6 text-left shadow-floating sm:p-8">
                <header className="return-request-header">
                    <span className="return-request-brand"><Undo/></span>
                    <div>
                        <Typography component="h1" variant="h4">{translations.page.title}</Typography>
                        <p>{translations.page.subtitle}</p>
                    </div>
                </header>

                {error ? <Alert severity="error">{error}</Alert> : null}

                {step === "details" ? (
                    <form className="return-request-form" onSubmit={submitDetails}>
                        <label className="return-request-field">
                            <span>{translations.details.operator}</span>
                            <select className={SELECT_CLASS} required value={operatorId}
                                    onChange={(event) => setOperatorId(event.target.value)}>
                                <option value="" disabled>{translations.details.operatorPlaceholder}</option>
                                {operators.map((operator) => (
                                    <option key={operator.operatorId.value} value={String(operator.operatorId.value)}>
                                        {operator.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <TextField
                            id="return-request-tracking-number"
                            label={translations.details.trackingNumber}
                            required
                            value={trackingNumber}
                            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setTrackingNumber(event.target.value)}
                        />
                        <TextField
                            id="return-request-email"
                            helperText={translations.details.emailHint}
                            label={translations.details.email}
                            required
                            type="email"
                            value={email}
                            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)}
                        />
                        <label className="return-request-field">
                            <span>{translations.details.reason}</span>
                            <select className={SELECT_CLASS} value={reasonCode}
                                    onChange={(event) => setReasonCode(event.target.value as ReturnReasonCode)}>
                                {clientReturnReasonCodes.map((reason) => (
                                    <option key={reason} value={reason}>{pl.returns.reasonCodes[reason]}</option>
                                ))}
                            </select>
                        </label>
                        <Button disabled={loading || !detailsComplete} type="submit" variant="contained">
                            {translations.details.submit}
                        </Button>
                    </form>
                ) : null}

                {step === "code" ? (
                    <form className="return-request-form" onSubmit={confirm}>
                        <Alert severity="info">{translations.code.sent}</Alert>
                        <TextField
                            autoComplete="one-time-code"
                            autoFocus
                            id="return-request-code"
                            inputProps={{inputMode: "numeric", maxLength: 6}}
                            label={translations.code.label}
                            value={code}
                            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setCode(event.target.value.replace(/\D/g, ""))}
                        />
                        <div className="return-request-actions">
                            <Button disabled={loading || resendIn > 0} startIcon={<Refresh/>} variant="outlined" onClick={requestCode}>
                                {resendIn > 0 ? translations.code.resendIn.replace("{seconds}", String(resendIn)) : translations.code.resend}
                            </Button>
                            <Button disabled={loading || code.length !== 6} type="submit" variant="contained">
                                {translations.code.submit}
                            </Button>
                        </div>
                    </form>
                ) : null}

                {step === "done" && created ? (
                    <div className="return-request-done">
                        <CheckCircleOutline/>
                        <Typography component="h2" variant="h5">{translations.done.title}</Typography>
                        <span className="return-request-caption">{translations.done.returnToken}</span>
                        <div className="return-request-token">
                            <code>{created.returnToken}</code>
                            <Button startIcon={<ContentCopy/>} variant="outlined"
                                    onClick={() => navigator.clipboard?.writeText(created.returnToken)}>
                                {translations.done.copy}
                            </Button>
                        </div>
                        <span className="return-request-caption">{translations.done.returnTrackingNumber}</span>
                        <code className="return-request-tracking">{created.returnTrackingNumber.value}</code>
                        <p>{translations.done.tokenIsEnough}</p>
                        <Button startIcon={<Print/>} variant="contained" onClick={() => window.print()}>
                            {translations.done.printLabel}
                        </Button>
                        <ReturnRequestLabel operatorName={operatorName} created={created}/>
                    </div>
                ) : null}
            </section>
        </main>
    );
}

export default ReturnRequestApplication;
