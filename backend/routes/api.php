<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProductTypeController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\StockTransactionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/catalog', [ProductController::class, 'index'])
    ->middleware('throttle:60,1')->name('public.catalog');

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1,signup');
Route::post('/register/verify', [AuthController::class, 'verify'])->middleware('throttle:15,5,verify');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:15,0.5');

Route::middleware('auth:sanctum')->group(function () {

    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/me/photo', [AuthController::class, 'photo']);
    Route::post('/me', [AuthController::class, 'updateProfile'])->middleware('throttle:10,1');
    Route::patch('/me/password', [AuthController::class, 'changePassword'])->middleware('throttle:5,1');

    Route::post('/logout', [AuthController::class, 'logout']);

    Route::post('/orders', [OrderController::class, 'store'])->middleware(['role:client', 'throttle:10,1,orders']);

    Route::middleware(['auth:sanctum', 'role:admin'])
        ->group(function () {

            Route::get('/orders', [OrderController::class, 'index']);
            Route::patch('/orders/{id}', [OrderController::class, 'review'])->whereNumber('id');

            Route::get('/settings', [SettingsController::class, 'show']);
            Route::put('/settings', [SettingsController::class, 'update']);

            Route::get('/users', [UserController::class, 'index']);

            Route::get('/users/{user}', [UserController::class, 'show']);

            Route::post('/users', [UserController::class, 'store']);

            Route::put('/users/{user}', [UserController::class, 'update']);

            Route::patch('/users/{user}/password', [
                UserController::class, 'resetPassword',
            ]);

            Route::get('/users/{user}/permissions', [
                UserController::class, 'permissions',
            ]);

            Route::put('/users/{user}/permissions', [
                UserController::class, 'updatePermissions',
            ]);

        });

    Route::middleware('auth:sanctum')->group(function () {

        // All authenticated users
        Route::get('/categories', [
            CategoryController::class, 'index',
        ]);

        Route::get('/categories/{category}', [
            CategoryController::class, 'show',
        ]);

        // Admin and permitted Desk Managers
        Route::middleware([
            'role:admin,desk_manager',
            'permission:manage_categories',
        ])->group(function () {

            Route::post('/categories', [
                CategoryController::class, 'store',
            ]);

            Route::put('/categories/{category}', [
                CategoryController::class, 'update',
            ]);

            Route::delete('/categories/{category}', [
                CategoryController::class, 'destroy',
            ]);

        });

    });
    Route::middleware('auth:sanctum')->group(function () {

        // All authenticated users
        Route::get('/product-types', [
            ProductTypeController::class, 'index',
        ]);

        Route::get('/categories/{category}/types', [
            ProductTypeController::class, 'byCategory',
        ]);

        Route::get('/product-types/{productType}', [
            ProductTypeController::class, 'show',
        ]);

        // Admin and permitted Desk Managers
        Route::middleware([
            'role:admin,desk_manager',
            'permission:manage_categories',
        ])->group(function () {

            Route::post('/product-types', [
                ProductTypeController::class, 'store',
            ]);

            Route::put('/product-types/{productType}', [
                ProductTypeController::class, 'update',
            ]);

            Route::delete('/product-types/{productType}', [
                ProductTypeController::class, 'destroy',
            ]);

        });
    });

    Route::middleware('auth:sanctum')->group(function () {

        // All authenticated users
        Route::get('/products', [
            ProductController::class, 'index',
        ]);

        Route::get('/products/{product}', [
            ProductController::class, 'show',
        ]);

        Route::get('/categories/{category}/products', [
            ProductController::class, 'byCategory',
        ]);

        // Product management
        Route::middleware([
            'role:admin,desk_manager',
            'permission:manage_products',
        ])->group(function () {

            Route::post('/products', [
                ProductController::class, 'store',
            ]);

            Route::put('/products/{product}', [
                ProductController::class, 'update',
            ]);

            Route::post('/products/{product}/photo', [
                ProductController::class, 'uploadPhoto',
            ]);

        });

        // Delete product
        Route::delete('/products/{product}', [
            ProductController::class, 'destroy',
        ])->middleware([
            'role:admin,desk_manager',
            'permission:delete_products',
        ]);

    });

    Route::middleware([
        'auth:sanctum',
        'role:admin,desk_manager',
        'permission:manage_stock',
    ])->group(function () {

        Route::post('/stock/in', [
            StockTransactionController::class,
            'stockIn',
        ]);

        Route::post('/stock/out', [
            StockTransactionController::class,
            'stockOut',
        ]);

        Route::get('/stock/transactions', [
            StockTransactionController::class,
            'index',
        ]);

        Route::get('/stock/transactions/{transaction}', [
            StockTransactionController::class,
            'show',
        ]);

        Route::get('/products/{product}/stock-history', [
            StockTransactionController::class,
            'byProduct',
        ]);

        Route::get('/stock/low-stock', [
            StockTransactionController::class,
            'lowStock',
        ]);

    });

    Route::middleware([
        'auth:sanctum',
        'role:admin,desk_manager',
        'permission:create_sales',
    ])->group(function () {

        Route::get('/sales', [
            SaleController::class,
            'index',
        ]);

        Route::get('/sales/{sale}', [
            SaleController::class,
            'show',
        ]);

        Route::post('/sales', [
            SaleController::class,
            'store',
        ]);

    });

    Route::middleware([
        'auth:sanctum',
        'role:admin,desk_manager',
    ])->group(function () {

        Route::get('/dashboard', [
            DashboardController::class,
            'index',
        ]);

        Route::middleware(
            'permission:create_sales'
        )->group(function () {

            Route::get('/reports/sales', [
                ReportController::class,
                'sales',
            ]);

            Route::get('/reports/top-products', [
                ReportController::class,
                'topProducts',
            ]);

        });

        Route::get('/reports/inventory', [
            ReportController::class,
            'inventory',
        ])->middleware('permission:manage_stock');

    });
});
