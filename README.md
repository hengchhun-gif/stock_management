# stock_management

Pet product inventory and sales management built with Laravel, PostgreSQL, React and Vite. Staff can manage product variants, record stock movements, issue invoices and review gross profit. Clients have a read-only catalog.

## Local setup

Install Docker Compose, PHP with BCMath and PDO PostgreSQL, Composer, Node.js and npm. Run these PowerShell commands from a new clone. Keep existing environment files when updating an installation.

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Set the database and pgAdmin passwords in the root environment file. Match the database name, username and password in the backend environment file. Set the initial admin email and a unique password of at least 12 characters there. Keep secrets out of the frontend.

```powershell
docker compose up -d
Set-Location backend
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed --class=AdminSeeder
php artisan storage:link
php artisan serve
```

In a second terminal at the repository root, start React.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [Stock Management](http://localhost:5173) and sign in with the initial admin account. Create a category and product type, add a product, then record stock IN before creating a sale.

See [DEPLOYMENT.md](DEPLOYMENT.md) for testing and release instructions. Database records and uploaded photos need separate backups.
