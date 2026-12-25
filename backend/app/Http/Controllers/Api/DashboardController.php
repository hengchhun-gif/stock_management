<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Services\ReportService;
use App\Models\Product;
use App\Models\Category;
use App\Models\ProductType;
use App\Enums\PermissionType;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private ReportService $reportService
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();

        $today = now('Asia/Phnom_Penh');

        $data = [
            'date' => $today->toDateString(),

            'total_categories' => Category::count(),

            'total_product_types' => ProductType::count(),
        ];

        // Inventory dashboard
        if ($user->hasPermission(
            PermissionType::MANAGE_STOCK
        )) {
            $data['inventory'] =
                $this->reportService->inventorySummary($user);

            $lowStockProducts = Product::with([
                'category',
                'productType',
            ])
                ->where('is_active', true)
                ->whereColumn(
                    'quantity',
                    '<=',
                    'low_stock_alert'
                )
                ->orderBy('quantity')
                ->orderBy('id')
                ->limit(10)
                ->get();

            $data['low_stock_products'] =
                ProductResource::collection(
                    $lowStockProducts
                );
        }

        // Sales dashboard
        if ($user->hasPermission(
            PermissionType::CREATE_SALES
        )) {
            $data['today_sales'] =
                $this->reportService->salesSummary(
                    $user,
                    $today->toDateString(),
                    $today->toDateString()
                );

            $data['monthly_sales'] =
                $this->reportService->salesSummary(
                    $user,
                    $today->copy()->startOfMonth()
                        ->toDateString(),
                    $today->toDateString()
                );

            $data['yearly_sales'] =
                $this->reportService->salesSummary(
                    $user,
                    $today->copy()->startOfYear()
                        ->toDateString(),
                    $today->toDateString()
                );
        }

        return response()->json($data);
    }
}