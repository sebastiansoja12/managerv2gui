import React, { useState } from 'react';
import { Alert, Box, Button, Container, TextField, Typography } from "components/ui";
import {Edit, Inventory2, LocationOn} from "components/ui/icons";
import AuthService from '../../hooks/AuthService';
import ThemeSwitcher from "./ThemeSwitcher";
import {LoginRequest} from "./model/LoginRequest";
import { Link, useNavigate } from 'react-router-dom';
import {authenticateCurrentUser} from "../../auth/AuthSession";
import pl from "../../i18n/translate";
import {AxiosError} from "axios";
import {isRateLimitResponse} from "../RateLimit/rateLimitStore";

const CLIENT_LINK_CLASS = "flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-semibold text-foreground no-underline transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Login: React.FC = () => {
    const [username, setUsername] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const navigate = useNavigate();

    const handleLogin = async () => {
        setLoading(true);
        setErrorMessage('');
        try {
            const loginData: LoginRequest = { username, password };
            await AuthService.login(loginData);
            await authenticateCurrentUser();
            navigate('/');
        } catch (error) {
            console.error('Login failed:', error);
            setErrorMessage(isRateLimitResponse((error as AxiosError)?.response?.status)
                ? pl.login.tooManyAttempts
                : pl.login.error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="login-page grid min-h-screen place-items-center bg-background px-4 py-10">
            <ThemeSwitcher/>
            <Container maxWidth="xs" className="max-w-md px-0">
                <section className="login-card rounded-3xl border border-border bg-card p-6 text-left shadow-floating sm:p-8">
                    <div className="login-heading mb-7 text-center">
                        <span className="login-brand-mark mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-lg font-black text-primary-foreground shadow-panel">M</span>
                        <Typography component="h1" variant="h4" className="text-card-foreground">
                            {pl.login.title}
                        </Typography>
                    </div>
                    <Box component="form" noValidate className="grid gap-4">
                    {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
                    <TextField
                        required
                        fullWidth
                        id="username"
                        label={pl.login.username}
                        name="username"
                        autoComplete="username"
                        autoFocus
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />

                    <TextField
                        required
                        fullWidth
                        name="password"
                        label={pl.login.password}
                        type="password"
                        id="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <Button
                        type="button"
                        disabled={loading}
                        fullWidth
                        variant="contained"
                        onClick={handleLogin}
                    >
                        {pl.login.submit}
                    </Button>
                </Box>
                    <nav aria-labelledby="login-client-section" className="mt-7 grid gap-3 border-t border-border pt-6">
                        <p id="login-client-section" className="m-0 text-center text-sm text-muted-foreground">{pl.login.clientSection}</p>
                        <Link data-ui="button" data-variant="outlined" className={CLIENT_LINK_CLASS} to="/track"><LocationOn/>{pl.shipmentTracking.page.title}</Link>
                        <Link data-ui="button" data-variant="outlined" className={CLIENT_LINK_CLASS} to="/shipment-edit"><Edit/>{pl.shipmentEdit.page.title}</Link>
                        <Link data-ui="button" data-variant="outlined" className={CLIENT_LINK_CLASS} to="/return-request"><Inventory2/>{pl.returnRequest.page.title}</Link>
                    </nav>
                </section>
            </Container>
        </main>
    );
};

export default Login;
