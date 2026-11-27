# GUI E2E (Playwright)

Testy przeglądarkowe GUI przeciw działającemu backendowi.

| Projekt | Zakres | Wymaga seeda |
| --- | --- | --- |
| `public` | strona logowania, przekierowania anonimowego użytkownika | nie |
| `setup` → `authenticated` | logowanie raz (`storageState` w `.auth/`), potem testy zalogowanego użytkownika | tak |

## Uruchomienie

```bash
npm install && npx playwright install chromium
```

```bash
E2E_BASE_URL=http://192.168.1.11:3000 npx playwright test --project=public
```

`E2E_BASE_URL` musi być tym samym hostem co `REACT_APP_SERVER_URL` GUI (cookies sesji i CSRF mają `SameSite`,
więc `localhost:3000` → `192.168.1.11:8080` kończy się 403 na `/auth/login`).

Testy zalogowane używają użytkowników z `managerv2/E2E/src/test/resources/sql/base/two-operators-seed.sql`
(operatorzy A i B, hasło `E2e-Mcp-Password-1`). Inne konto: `E2E_ADMIN_USERNAME`, `E2E_ADMIN_PASSWORD`.

```bash
E2E_BASE_URL=http://192.168.1.11:3000 npx playwright test
```

Raport i trace po błędzie: `npx playwright show-report`.
