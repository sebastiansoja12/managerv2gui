## [2027.1] - 2027-01-01

### Added
- Audit log screen with changes across the company, filters by type, user and shipment number, and links to shipments, pallets and deliveries.
- Public return request page where the client enters the tracking number, confirms the e-mailed code and prints a return label with a barcode.
- Public shipment tracking page (`/track/:trackingNumber`) with the current stage and a status description for the client.
- Client section on the login page with links to the shipment tracking, data change and return request pages.
- Return assignment with an assignee picker and redesigned return details with status guidance, progress and links to the shipments.
- Payments, invoices, manual invoice drafts, price list and customer billing views available only with tenant payments.
- System variables and integration dead letters tabs in the platform system panel.
- Tenant health view in the internal panel menu with the plan, failed events, read model rebuilds and courier assignment runs of every tenant, the most severe first, with status filters and search (FFT-166).
- Shipment department route section with the previous, current and next department and an origin department contact.
- Warehouse worker role in users, devices, announcements and the operational profile.
- Problem code labels in all languages used to resolve backend errors before falling back to the message.
- Rate limit notice on throttled requests and per-client limits with a stricter login limit in the nginx proxy.
- Courier deliveries of the current department with to do, failed and completed counts per courier, deliveries waiting without a courier and courier reassignment.
- Warehouse map of the current department available directly from the warehouse menu.
- Courier code on the shipment acceptance screen: shipments come from a courier or from another department, and an unknown code accepts nothing and keeps the scanned list (FFT-341).
- Optional courier code on the pallet unloading screen for pallets brought by a courier; an unknown code unloads nothing and keeps the scans (FFT-341).
- Screen with the shipments and pallets couriers brought to the departments, filtered by courier, department, type and date (FFT-341).
- Playwright E2E suite with login, protected route redirect and authenticated shell tests.

### Changed
- Delivery screens use the new delivery module: the list, incomplete deliveries and details (`/deliveries/:deliveryId`), and the delivery sections of shipment and pallet details. Details link related deliveries, such as the pallet delivery that replaced a shipment delivery. The old delivery screens were removed.
- Tenant settings the system does not use yet are locked and marked as coming soon in the global configuration and the internal panel (FFT-151).
- Process types in the shipment history and process details are shown as translated labels instead of system codes.
- Moved the theme choice from the user profile menu to the top right corner of the login page, with a colour preview of every theme.
- Renamed operator to tenant for the company using the system in screens, texts, routes (`/super-admin/tenants`) and the API contract; operator now means only the person using a device.
- Cancelled and empty pallets are views of the pallet list, and the warehouse menu no longer repeats shipment screens.
- User id 0 is shown as the system in returns, processes, deliveries, shipment details and the audit log.
- Shipments are identified by tracking number instead of shipment id in shipment, delivery, incident and pallet views.
- Shipment form options, pickup points and external tracking follow the tenant feature list instead of shipping capability flags.
- Acting department switching moved to the navbar and tenant settings sections are saved from a shared draft bar.
- Renamed the Operator Control module to Internal Panel.

### Fixed
- Global configuration forms fit the screen on phones instead of being cut off on the right (FFT-151).
- Internal panel layout: fields, buttons and tenant menu items no longer overlap at any window width, and all forms share one look.
- Internal panel screens show their own title once, keep a margin around tables and forms, and show the tenant onboarding steps side by side.
- The returns list no longer re-renders in a loop when the signed-in user object changes.
- The floating department list is no longer clipped in the courier form.
- The delivery signature preview stays inside its row.

### Removed
- Manual shipment status change from the shipment details (FFT-377): the status changes only through the business operations.

## [2026.4] - 2026-11-26

### Added
- Fleet map with vehicles on active routes, signal freshness, speed, carrier registration numbers and the travelled route of the selected vehicle, refreshed every 15 seconds.
- Incident list, details, report and resolve dialogs with statistics, filters and assignment.
- User onboarding flow with consent dialog and guided tutorial.
- Acting department switcher on the home dashboard and role-based route access.
- Department load view and capacity data in department screens.
- Delivery list with filters, server-side sorting, bulk actions and row actions, and delivery details with lifecycle stages, proof of delivery, route map, related deliveries, attempt and change history.
- Pallet list, details, documents, carrier assignment and shipment scanning.
- Carriers and drivers modules with details in separate tabs.
- Department map editor with automatic layout and an operational mode for placing, moving and reserving pallets.
- Department details in a separate tab with editable data, users, map, delivery area boundaries and relations map.
- Postal code lookup and a sender-to-recipient route map in shipment forms and details.
- Shipment selection with Excel export, delivery, notes and documents in shipment details.
- Courier configuration editor with tabs, policy locks, substitutes and history, a My settings page for couriers and a public set-password page for courier invitations.
- Browser device activation with QR activation codes.
- Audit log view.
- Super-admin workspace for tenant subscriptions, users, departments, couriers, devices, API keys, sessions, read-model rebuilds, data export and erasure, announcements, system status, maintenance mode, platform audit log and platform owner accounts.
- Impersonation with tenant consent and an impersonation banner.
- Maintenance and inactive-subscription screens.
- OpenCage geocoding provider and footer.
- Analytics dashboard with department comparison, cost register and shipment forecast charts.
- Nocturne, pearl, dusk, high-contrast and sand themes.
- Pallet unload scanning view and extended pallet details and editing.
- Incident resolution options with repackaging and an incident card in shipment details.
- `HANDOVER` and `LOST` shipment statuses, pallet tracking numbers and updated content details in the shipment list, details and Excel export.
- Translations for all new screens in Polish, English and German.

### Changed
- Moved open tabs from the navbar into a tab bar with pinning, previews, a searchable tab list and close actions.
- Shipment details read routing data from deliveries; the dashboard filters by department deliveries.
- Couriers get real carrier vehicles and devices, with a read-only courier department.
- Delivery signatures and comment codes are shown on deliveries instead of editing shipment signatures.
- Restyled process details, global configuration, departments, home dashboard and navbar.
- SUPPLIER users are restricted to the courier profile.
- Reworked the delivery list and detail tiles with collapsible filters and removed the delivery operations toolbar.
- Department select fields in users, couriers, returns, pickup points and tenant dialogs use the shared DepartmentPicker.
- Tenant capabilities are refreshed every five minutes while the tab is visible.

### Fixed
- Courier, vehicle, signature and incident identifiers are kept as exact strings so 63-bit ids are not corrupted.
- Select menus open above their field when there is no room below.
- Department codes are shown instead of ids in the latest delivery attempt.

### Deprecated
- Removed the deprecated software configuration screens and the old shipment signature editing.

## [2026.3] - 2026-07-17

### Added
- Pickup-point catalog with create/edit dialogs, lifecycle actions, filters and a map showing point locations.
- Street, city and visible-map-bound searches for pickup points.
- Eligible pickup-point and locker selection from a map in shipment create and edit forms, with the selected point identifier sent in the shipment request.
- Human-readable pickup-point codes in shipment details instead of raw identifiers.
- Shipment pickup and delivery method fields and recipient delivery pickup-point support.
- Return summary on shipment details and return list actions for starting and completing processing.
- Persistent organization chat with an organization-user directory, docked conversations, unread notifications and WebSocket presence indicators.
- Operational-profile routes, navigation entries and translations for pickup points and chat.
- Theme provider and technical styles for the new maps, catalogs, return summaries, chat dock and status states.
- Super admin application with standalone routing, login, layout and management panel.
- Tenant management models, API service, metrics, list, editor, capabilities and dialog flows.
- Tenant-aware authentication data in user profile and device requests.
- Courier creation request, dialog and form styling.
- Department creation request, dialog and form styling.
- Shipment document download service with PDF label preview, download and print support.
- Auth session state and authenticated HTTP client configuration.
- Gateway HTTP client and shared application theme.
- Geocoding model, service, panel and styles.
- User management page with create/edit flows, roles, permissions, service and styles.
- Tenant/user translations in Polish, English and German.
- Dangerous goods form, shipment client, create flow, details, list filters and translations.
- Department identifiers and map coordinates for shipment views.
- Leaflet map dependency and tile configuration.
- Translated shipment map labels, event labels and event descriptions.
- Real department routes on the shipment map.
- Readable route details in shipment history.
- InPost integration page and related UI changes.

### Changed
- Routed return listing, processing and completion through the Manager shipment API.
- Updated shipment creation and editing so pickup-point selection is driven by address and map search rather than manual coordinates.
- Updated shipment detail loading so an unavailable optional return component does not block the rest of the shipment view.
- Extended Polish, English and German translations for pickup points, shipment methods, chat and return processing.
- Updated the application shell, tabs, navbar and home dashboard for the new operational modules.
- Refactored global routing and tenant editor.
- Reworked application shell, app routes, navbar, tab configuration and shared component setup.
- Updated styles for app, couriers, departments, device pairing, global configuration, home dashboard, microservice status, processes, shipments, super admin and user profile views.
- Updated common, software and super-admin HTTP clients.
- Updated authentication services and login screens.
- Updated shipment status display.
- Updated Docker configuration.

### Fixed
- Pickup points not loading or responding to street/city searches in the shipment creation map.
- Selected recipient pickup-point identifiers not being included in shipment requests.
- Pickup-point UUIDs being displayed to users instead of point codes.
- Return processing actions failing after the backend status had already changed.
- TypeScript return-service test mocks returning an invalid empty response shape.
- Missing delivery-point map dialog module in the shipment creation build.
- CSRF handling.
- UI regressions from intermediate update commits.
- Map and shipment-history label readability.

### Deprecated
- Old token-storage and refresh-token request DTO handling in the GUI.
- Legacy authentication token model.

## [2026.2] - 2026-03-16

### Added
- Shipment UI.
- Application shell with tab layout.
- Logout support.
- Device pairing layout.
- Process log view.
- Multilingual labels for new screens.

### Changed
- Reworked the main layout and tab navigation.
- Updated API response handling used by process logs and device pairing.
- Applied UI fixes for the 2026.2 flow.

### Fixed
- Layout and navigation issues found while creating the new shell.

### Deprecated
- -------

## [2025.1] - 2026-02-01

### Added
- Department model updates aligned with backend changes.

### Changed
- README updated.

### Fixed
- -------

### Deprecated
- -------

## [2024.2] - 2024-02-05

### Added
- Extended department/depot model with NIP, telephone number, postal code and opening hours.
- Route log record view improvements from the 2024.1 branch.
- Software Configuration layout improvements.

### Changed
- Navbar layout updated.
- MUI usage refreshed for route record views.
- Project icon updated.
- Changelog merged from the `2024.1` branch.

### Fixed
- Bug while updating software configuration properties.

### Deprecated
- -------

## [2024.1] - 2024-01-01

### Added
- Navbar FFT-445
- Software Configuration FFT-445
- Login component FFT-409
- Viewing route records FFT-404
- Departments page FFT-412
- MUI dependencies
- Call to Manager backend

### Changed
- Project icon

### Fixed
- -------

### Deprecated
- -------
