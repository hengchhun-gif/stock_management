# Stock Management System

## 1. Project Overview

Build a complete stock and inventory management system for a pet product business.

The project manages categories, product types, product sizes, inventory, stock transactions, sales, gross profit, reports, users, and permissions.

## 2. Technology Stack

### Backend
- PHP Laravel
- REST API
- Laravel Sanctum authentication
- Eloquent ORM
- PostgreSQL

### Frontend
- React.js
- JavaScript
- Vite
- Tailwind CSS
- Axios
- React Router DOM
- Lucide React
- Recharts

### Infrastructure
- Docker Compose
- PostgreSQL
- pgAdmin4
- Windows PowerShell
- Visual Studio Code
- Postman

## 3. Project Structure

```text
stock-management/
├── AGENTS.md
├── docker-compose.yml
├── .env
├── backend/
│   ├── app/
│   │   ├── Enums/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   ├── Middleware/
│   │   │   └── Resources/
│   │   ├── Models/
│   │   └── Services/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── routes/
│   │   └── api.php
│   ├── storage/
│   ├── tests/
│   ├── .env
│   └── composer.json
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── axios.js
    │   ├── components/
    │   │   ├── common/
    │   │   ├── categories/
    │   │   ├── productTypes/
    │   │   ├── dashboard/
    │   │   ├── layout/
    │   │   └── ui/
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── hooks/
    │   │   └── useAuth.js
    │   ├── layouts/
    │   │   └── DashboardLayout.jsx
    │   ├── pages/
    │   │   ├── admin/
    │   │   ├── manager/
    │   │   ├── client/
    │   │   ├── auth/
    │   │   └── shared/
    │   ├── routes/
    │   ├── services/
    │   ├── utils/
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── package.json
    ├── vite.config.js
    └── .env
```

This is the intended structure. Inspect actual repository files to confirm it.

## 4. User Roles

### Admin

Full system access:
- Dashboard
- Manage categories
- Manage product types
- Manage products and photos
- Manage stock IN and OUT
- View inventory history
- Create and view sales
- View landed costs
- Change selling prices
- View gross profit
- View reports
- Create Desk Manager and Client accounts
- Manage user permissions
- Manage system settings

### Desk Manager

Access depends on permissions assigned by Admin.

Supported permissions:
- manage_products
- manage_categories
- manage_stock
- create_sales
- change_selling_price
- view_landed_cost
- view_profit
- delete_products
- manage_users

User administration remains Admin-only.

Desk Managers can view their own sales and sales reports. Do not expose other users' sales unless explicitly authorized.

### Client

Read-only product catalog with single-product order requests. Clients can submit orders for Admin review. They cannot confirm sales or change inventory.

Clients can view:
- Product name
- Product photo
- Category
- Product type
- Size
- Selling price

Clients must never receive:
- Stock quantity
- Stock availability or stock status
- Low-stock information
- Landed cost
- Gross profit
- Stock transaction history
- Internal sales reports

Clients cannot filter or sort by stock quantity or availability.

Enforce these restrictions in Laravel, not only React.

## 5. Database Tables

- users
- categories
- product_types
- products
- stock_transactions
- sales
- sale_items
- permissions
- personal_access_tokens
- inventory_settings

### Relationships

- Category has many ProductTypes.
- Category has many Products.
- ProductType belongs to Category.
- ProductType has many Products.
- Product belongs to Category and ProductType.
- Product has many StockTransactions.
- Sale has many SaleItems.
- SaleItem belongs to Product and Sale.
- User has many Permissions.
- User has many Sales.
- User has many StockTransactions.

## 6. Product Structure

Example:

```text
Dog Cage
├── Folding Cage
│   ├── S
│   ├── M
│   ├── L
│   └── XL
├── Stainless Steel Cage
│   ├── S
│   ├── M
│   └── L
└── Plastic Cage
    ├── S
    ├── M
    └── L
```

Every size variant is a separate product record with its own SKU, price and inventory quantity.

Product fields:
- id
- category_id
- product_type_id
- name
- sku
- size
- photo
- description
- landed_cost
- selling_price
- quantity
- low_stock_alert
- is_active
- created_at
- updated_at
- deleted_at

SKU must be unique.

Product type must belong to the selected category.

New products start with zero stock. Quantity changes must use stock transactions, not direct product edits.

Use soft deletion for products and preserve historical records.

Do not delete categories or types that have dependent records.

## 7. Inventory Business Rules

Support:
- Stock IN
- Stock OUT
- Current quantity
- Previous quantity
- New quantity
- Transaction date
- Reference
- Note
- User responsible
- Low-stock alerts
- Stock history

Stock quantity must never become negative.

Low stock means quantity is less than or equal to low_stock_alert.

Use database transactions and row-level locking for stock changes.

Manual Stock OUT is not automatically a sale.

Prevent deleting products that still have stock.

Review how inactive products with remaining stock are handled.

## 8. Sales and Profit

Sales must:
- Support multiple products in one invoice.
- Validate available stock.
- Deduct inventory automatically.
- Create corresponding stock OUT transactions.
- Generate a unique invoice number.
- Preserve selling price and landed cost at the time of sale.
- Execute atomically inside a database transaction.

Calculations:

```text
Subtotal = Quantity × Unit Selling Price
Total Cost = Quantity × Unit Landed Cost
Gross Profit = Subtotal - Total Cost
```

Gross profit is not net profit.

Use decimal arithmetic for financial calculations. Do not use floating-point arithmetic for authoritative backend totals.

Currency: USD.

Business timezone: Asia/Phnom_Penh.

## 9. Backend API

### Authentication

```text
POST /api/login
GET  /api/me
POST /api/logout
```

Use Laravel Sanctum Bearer tokens.

Guests can register only as Clients through POST /api/register and POST /api/register/verify. Staff account creation remains Admin-only.

### Users and Permissions

```text
GET   /api/users
GET   /api/users/{id}
POST  /api/users
PUT   /api/users/{id}
PATCH /api/users/{id}/password
GET   /api/users/{id}/permissions
PUT   /api/users/{id}/permissions
```

### Categories

```text
GET    /api/categories
GET    /api/categories/{id}
POST   /api/categories
PUT    /api/categories/{id}
DELETE /api/categories/{id}
GET    /api/categories/{id}/types
GET    /api/categories/{id}/products
```

### Product Types

```text
GET    /api/product-types
GET    /api/product-types/{id}
POST   /api/product-types
PUT    /api/product-types/{id}
DELETE /api/product-types/{id}
```

### Products

```text
GET    /api/products
GET    /api/products/{id}
POST   /api/products
PUT    /api/products/{id}
DELETE /api/products/{id}
POST   /api/products/{id}/photo
```

Support search, category filters, type filters, size filters, price filters, pagination and authorized stock filters.

### Inventory

```text
POST /api/stock/in
POST /api/stock/out
GET  /api/stock/transactions
GET  /api/stock/transactions/{id}
GET  /api/stock/low-stock
GET  /api/products/{id}/stock-history
```

### Sales

```text
GET  /api/sales
GET  /api/sales/{id}
POST /api/sales
```

### Dashboard and Reports

```text
GET /api/dashboard
GET /api/reports/sales
GET /api/reports/inventory
GET /api/reports/top-products
GET /api/settings
PUT /api/settings
```

Verify actual routes with php artisan route:list.

## 10. Frontend Architecture

Use reusable React components and shared pages.

Existing service modules:
- authService.js
- categoryService.js
- productTypeService.js
- productService.js
- stockService.js
- saleService.js
- userService.js
- dashboardService.js
- reportService.js

Use the existing Axios instance for API requests.

Use AuthContext and useAuth for authentication and permissions.

Use ProtectedRoute and PermissionRoute for frontend route protection.

Existing reusable components include:
- Loading
- ErrorMessage
- EmptyState
- Sidebar
- Navbar
- DashboardLayout
- StatCard
- SalesChart
- LowStockTable
- TopProducts
- CategoryForm
- ProductTypeForm

Use existing formatters and errorHandler utilities.

Authentication currently uses an in-memory access token. Refreshing the browser may require logging in again.

## 11. Frontend Routes

### Public
- / (guest and Client storefront with popup authentication, staff redirect by role)
- /login

### Admin
- /admin
- /admin/categories
- /admin/categories/:categoryId/types
- /admin/products
- /admin/inventory
- /admin/sales
- /admin/orders
- /admin/reports
- /admin/users
- /admin/settings

### Desk Manager
- /manager
- /manager/categories
- /manager/categories/:categoryId/types
- /manager/products
- /manager/inventory
- /manager/sales
- /manager/reports

### Client
- /catalog

Use the same login page for all roles and redirect according to the authenticated role.

## 12. UI Design

- Modern, clean dashboard
- Dark slate sidebar
- Blue primary color
- Light slate page background
- Responsive mobile and desktop layouts
- Product photos
- Tables and cards
- Search and filters
- Add and edit forms
- Delete confirmation
- Loading indicators
- Error messages
- Empty states
- Permission-based actions

Admin and authorized Desk Managers should reuse shared components instead of duplicating pages.

## 13. Development Progress

The following stages were covered in previous ChatGPT conversations. Their actual implementation and test status must be verified locally.

- Laravel backend setup
- React frontend setup
- Docker PostgreSQL and pgAdmin setup
- Database migrations
- Models and relationships
- Authentication
- Roles and permissions
- Category API
- Product type API
- Product API
- Stock transaction API
- Sales API
- Dashboard and report APIs
- React API integration
- Step 25: Login and authentication
- Step 26: Protected routes and dashboard layout
- Step 27: Real Admin dashboard
- Step 28.1: Category management frontend
- Step 28.2: Product type management frontend

## 14. Step 28.2 verification

Category navigation, type search, empty results and management page permissions passed Chrome checks with simulated roles. Laravel route checks with simulated users returned three types for Dog Cage (ID 4) and none for dog cage (ID 2). Both records were preserved. Live login and type mutations were not tested.

Investigate:
- frontend/src/App.jsx
- frontend/src/pages/shared/Categories.jsx
- frontend/src/pages/shared/ProductTypes.jsx
- frontend/src/components/productTypes/ProductTypeForm.jsx
- frontend/src/services/categoryService.js
- frontend/src/services/productTypeService.js
- Laravel category and product type controllers
- Laravel API routes
- Browser console errors
- Network requests
- Authentication and permission errors

Expected behavior:

```text
/admin/categories
    -> Click Dog Cage
    -> /admin/categories/{id}/types
    -> GET /api/categories/{id}/types
    -> Display product types
```

Expected API response structure:

```json
{
  "category": {
    "id": 1,
    "name": "Dog Cage"
  },
  "types": [
    {
      "id": 1,
      "category_id": 1,
      "name": "Folding Cage",
      "description": "Foldable dog cages"
    }
  ]
}
```

Verify the actual response rather than assuming this example is correct.

## 15. Implementation and verification through Step 35

- Step 28.3 implemented shared product management, creation and detail APIs, photos, filters, price and cost controls. New products require manage_products, view_landed_cost and change_selling_price.
- Step 29 implemented inventory receipts, manual withdrawals, product history and low-stock lists. Clear stock before deactivation. Admin settings control the default threshold for new products.
- Step 30 implemented multi-item sales, invoice details and automatic deductions. Manual stock changes still require manage_stock. Invoice creation uses create_sales.
- Step 31 implemented Admin account management, role changes, password resets and permission editing. User administration remains Admin-only.
- Step 32 implemented Desk Manager inventory and personal sales summaries.
- Step 33 implemented the read-only client catalog using the restricted Laravel product resource.
- Step 34 implemented sales grouping and charts, top products and inventory reporting.
- Step 35 completed local build, lint, role and functional checks. See DEPLOYMENT.md for release preparation. No production deployment was performed.
- Public homepage added on 2026-12-26. Guests can browse active products through GET /api/catalog with the same field and filter restrictions as clients. Frontend lint and build passed, and the isolated PostgreSQL suite passed 8 tests with 126 assertions. Browser verification remains pending.

PostgreSQL suite on 2026-12-26 passed 7 tests with 108 assertions. The default SQLite test configuration skips the PostgreSQL workflows. Use the isolated database instructions in DEPLOYMENT.md. Chrome checks used a second isolated database with synthetic accounts, sign-in and logout, product creation and editing, stock receipts, checkout, reports, users, permissions, settings, manager dashboard and catalog. Desktop and narrow-window checks passed. Staging, load testing and production infrastructure review remain separate.

Product management must support SKU, size, photo upload, landed cost, selling price, gross profit, search, filtering, pagination and permission-based editing.

### My profile

Signed-in users open /profile from the navbar. POST /api/me updates their name, email and optional photo. GET /api/me/photo serves their private image. Persist storage/app/private/profiles across deployments. PATCH /api/me/password revokes other tokens. Email and password changes require the current password.

Frontend lint and build passed. The isolated PostgreSQL suite including catalog, store settings and profile passed 11 tests with 178 assertions. Browser verification remains pending.

The shared product page no longer displays minimum and maximum price filters and ignores those parameters in saved links. Selling prices remain visible. Frontend lint and build passed.

### Public storefront design

Admin Settings supports a logo, cover and description with local image previews. The public store uses bundled defaults until images are uploaded. Persist storage/app/public/branding with the other public uploads. Images are limited to 2 MB each. Local migration, frontend lint and build passed, and the isolated PostgreSQL suite passed 12 tests with 195 assertions. Visual browser checks remain pending.

Public search now appears above the cover. The public page omits category buttons and category, type and size filters. Signed-in filters remain unchanged. Frontend lint and build passed.

### Customer signup

Guest product clicks lead to login or registration. Gmail verification creates a Client and returns them to the selected variant. The 4-digit code expires after five minutes or five failures. Resend waits 60 seconds. Existing accounts may have a null phone. Local and isolated test migrations passed, as did lint, build, 15 PostgreSQL tests with 241 assertions and mobile Chrome registration with simulated responses. Real mail delivery is pending SMTP configuration. Checkout remains separate.

### Storefront orders

Customers stay on the storefront after popup login or registration. Order Now opens the selected variant with quantity, contact and delivery fields. The separate /catalog route retains signed-in filters. POST /api/orders accepts Client requests without revealing or reserving inventory. Admins review GET /api/orders?status=pending and PATCH /api/orders/{id} through /admin/orders. Confirming creates a sale with stock deductions in the same transaction. Rejection leaves stock unchanged.

The orders migration ran locally and on isolated PostgreSQL. Lint, build and 17 tests with 284 assertions passed. Chrome checks with simulated responses covered mobile registration, desktop login, retained search, order receipt and Admin confirmation. Live email and end-to-end ordering against a running server were not tested.

### Initial stock on product creation

Users with product creation and manage_stock permissions can enter initial_stock on active products. Positive amounts create a Stock IN in the same database transaction. Blank or zero starts at zero. Use Inventory for later changes. Frontend lint and build passed. Both new PostgreSQL tests passed. The full suite passed 18 of 19 tests with a password validation failure in test_user_administration. Browser verification remains pending.

### Dashboard WebSocket updates

Run php artisan reverb:start from backend alongside Laravel and Vite. Staff dashboards subscribe to private-dashboard and reload their own authorized API results after successful inventory, catalog, sale, confirmed order and permission writes. Manual Refresh buttons were removed from both dashboards, Categories and Product Types. Error retry remains available. Frontend lint and build passed after removal. See DEPLOYMENT.md for configuration. Lint, build, channel authorization, notification tests and a local Reverb subscription and event delivery passed. Isolated PostgreSQL passed 20 of 21 tests. User administration password validation still fails. Browser checks remain pending.

### Customer email receipts

Admin confirmation sends an HTML receipt to the ordering account's email after the sale commits. Failed delivery is logged without undoing the sale. There is no automatic retry. All three order and receipt tests passed with simulated mail. Live SMTP delivery remains unverified. The isolated PostgreSQL suite passed 21 of 22 tests with the existing user administration password validation failure.

## 16. Local Development

Store settings added on 2026-12-26. Admins can change the public heading and browser tab title in Settings. View Store opens the public homepage in a new tab. The default is HH Store. The local migration, lint, build and isolated PostgreSQL suite (9 tests, 141 assertions) passed. Browser checks remain pending.

Project location:

```text
C:\Users\Admin\stock-management
```

Start Docker from the root:

```powershell
docker compose up -d
```

Start Laravel from backend:

```powershell
php artisan serve
```

Start React from frontend:

```powershell
npm run dev
```

Local services:
- React: http://localhost:5173
- Laravel: http://127.0.0.1:8000
- API: http://127.0.0.1:8000/api
- PostgreSQL: localhost:5432
- pgAdmin: http://localhost:5050

Check actual configuration if these addresses differ.

## 17. Instructions for Codex

- Inspect existing files before making changes.
- Treat actual repository code as the source of truth for implementation status.
- Preserve the project requirements and security rules.
- Continue the existing project instead of rebuilding it.
- Work on one feature at a time.
- Explain changes in beginner-friendly English.
- Show which files are affected.
- Explain the implementation plan before editing and wait for approval.
- Reuse existing services and components.
- Do not install unnecessary dependencies.
- Do not change the technology stack.
- Do not expose passwords, tokens or .env secrets.
- Do not commit secrets.
- Do not run destructive database commands such as migrate:fresh or docker compose down -v.
- Do not remove existing data or foreign-key constraints to fix errors.
- Do not weaken backend authorization.
- Use a separate test database for tests that modify database records.
- Verify relevant changes using build, lint and tests where available.
- Report actual test results and unresolved errors.
- Do not claim a feature is complete without verification.
- Update project progress after each completed feature.
- Stop after the current approved step and wait for the next instruction.
