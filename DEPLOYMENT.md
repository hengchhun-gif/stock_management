# Stock Manager release checklist

## Railway and Vercel

Use the GitHub repository's main branch. Select `/backend` as Railway's service root and `/backend/railway.json` as its config file path. Provision a private PostgreSQL service and mount a durable photo volume at `/app/storage/app/public`. The Railway configuration runs migrations before release and checks `/up`. Confirm the target database and backups before enabling automatic releases.

Set APP_ENV to production, APP_DEBUG to false, APP_URL to the HTTPS backend origin, FRONTEND_URL to the exact HTTPS frontend origin without a trailing slash, DB_CONNECTION to pgsql and DB_URL to the private PostgreSQL DATABASE_URL reference. Supply a persistent APP_KEY privately. Use database cache and sessions and a synchronous queue unless a worker is configured. For a clean database only, provide ADMIN_EMAIL and ADMIN_PASSWORD privately and run `php artisan db:seed --class=AdminSeeder --force` once. Remove bootstrap credentials from the service afterwards.

Select `frontend` as Vercel's root with the Vite preset. Set VITE_API_URL to the backend HTTPS origin followed by `/api` and rebuild. Confirm the production domain matches FRONTEND_URL. Verify a direct browser visit to /login, API sign-in, a nested route refresh, and photo persistence across a redeploy. Do not send production records to a preview environment.

## Local verification

Use a separate PostgreSQL database called `pet_inventory_test_2812` on a development server. The feature suite checks the database name and uses transactions. It skips the PostgreSQL cases on the default SQLite connection. Avoid cached production configuration when testing.

Run the following in a new PowerShell terminal at the repository root. The environment variables apply only to that terminal. Close it before starting a development server.

```powershell
Set-Location backend
$env:APP_ENV = 'testing'
$env:DB_CONNECTION = 'pgsql'
$env:DB_DATABASE = 'pet_inventory_test_2812'
$env:DB_URL = ''
php artisan migrate:status
php artisan test
php artisan route:list --path=api
Set-Location ../frontend
npm.cmd run lint
npm.cmd run build
```

On a new development machine provision an empty test database and run `php artisan migrate` against it before the first test. Check the actual connection first. The local test database already has the migrations. No business data or real accounts are needed.

## Prepare a release

1. Back up PostgreSQL and the public product photos. Verify that the backup can be restored on a separate server. Keep the previous release available.
2. Provide the PHP version and extensions required by `backend/composer.lock`, including BCMath and PDO PostgreSQL. In the backend run `composer install --no-dev --optimize-autoloader` and `composer check-platform-reqs`. Check that PHP and the web server accept the 5 MB photo limit plus multipart overhead.
3. Set the production Laravel environment through the hosting platform. Use the existing application key on upgrades, disable debug output, and set the API origin in APP_URL so photo links resolve. Keep PostgreSQL connections in UTC. Business dates are displayed and grouped in Asia/Phnom_Penh. Keep configuration secrets outside the web root.
4. Point the backend web root at `backend/public`. Provide writable persistent storage for `storage` and write access to `bootstrap/cache`. Create the public storage link with `php artisan storage:link` if missing. Serve uploaded files as static content.
5. Review `php artisan migrate:status` on the intended target. After backup, apply approved migrations with `php artisan migrate --force`. This release adds `inventory_settings`. The default low-stock threshold is five until an administrator changes it. Existing products keep their thresholds.
6. Run `php artisan config:cache` and check `php artisan route:list --path=api`. Use HTTPS. Keep PostgreSQL and pgAdmin private. Forward the Authorization header to Laravel. Allow the frontend origin if hosting the API separately.
7. Set VITE_API_URL to the deployed API base including `/api` before building. In the frontend run `npm ci`, `npm run lint` and `npm run build`. Publish only `frontend/dist`. Send client-side routes to `index.html` and keep API and storage paths outside the SPA fallback.
8. Verify sign-in, logout, photos, reports and role menus on staging. Use disposable staging data to test purchases, movements and invoice totals. Check the business date across midnight, including the chart. Browser refresh requires signing in again because the bearer token is held in memory.
9. Verify backups, error monitoring and recovery before switching traffic. If a release fails, restore the previous application build and retain the additive settings table. Reconcile any new business transactions before considering a database restore.

## Operating rules

- Each size has an independent SKU. A new product has zero stock. Use Inventory to add or remove units.
- Product creation requires product management, landed cost access and selling price permission. A manager with product management alone can edit nonfinancial fields.
- Sales permission authorizes invoice deductions. Manual movements require stock management. An invoice uses the server's prices at checkout. Review the saved invoice for final totals.
- Managers see their own sales and reports. Profit requires both cost and profit permissions. Only administrators manage accounts and system settings.
- Review permissions when creating a manager. Existing defaults enable categories, products, stock and sales. A role change clears permission overrides and revokes existing tokens. Sign in again after permission changes to refresh the menu.
- Existing case variants of category names are preserved. The category API checks new names without regard to letter case. Confirm category IDs before attaching types.

## Customer verification email

Configure Laravel's MAIL_MAILER=smtp, MAIL_HOST, MAIL_PORT, MAIL_SCHEME, MAIL_USERNAME, MAIL_PASSWORD and MAIL_FROM_ADDRESS privately with the sending provider's settings. Keep credentials out of source control. Use a verified sender and a shared persistent cache supporting locks for multiple backend instances. Refresh cached configuration after changes. Test delivery to a controlled Gmail inbox before opening registration. Local log delivery records codes in the private Laravel log and sends no email.

## Live dashboards

Install locked Composer and npm dependencies. On a new installation copy the Reverb settings from both .env.example files. Set BROADCAST_CONNECTION=reverb and generate separate random values for REVERB_APP_KEY and REVERB_APP_SECRET. Copy only the public app key to VITE_REVERB_APP_KEY. Keep the secret on the backend. Restart Laravel and Vite after configuration changes.

For local development run php artisan reverb:start in a separate backend terminal. Defaults use 127.0.0.1 port 8080. No queue worker is required for these synchronous notifications.

For production supervise Reverb, restrict REVERB_ALLOWED_ORIGINS to comma-separated frontend hostnames and proxy the /app WebSocket endpoint with TLS and upgrade headers. Keep the publishing endpoint internal. Point REVERB_HOST, REVERB_PORT and REVERB_SCHEME at the server reachable by Laravel. Set VITE_REVERB_HOST to the public socket hostname, VITE_REVERB_SCHEME to https and VITE_REVERB_PORT to 443 before building. Restart Reverb after deployments.

Check a stock receipt with a second staff session watching the dashboard. Verify that clients cannot subscribe and that the dashboard catches up when Reverb reconnects.
