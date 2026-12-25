<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Services\ReportService;
use App\Models\Product;
use App\Models\SaleItem;
use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class ReportController extends Controller
{
    public function __construct(
        private ReportService $reportService
    ) {}

    private function dateRange(Request $request): array
    {
        $data = $request->validate([
            'date_from' => [
                'sometimes',
                'date_format:Y-m-d',
            ],

            'date_to' => [
                'sometimes',
                'date_format:Y-m-d',
            ],
        ]);

        $today = now('Asia/Phnom_Penh');

        $from = $data['date_from']
            ?? $today->copy()->startOfMonth()->toDateString();

        $to = $data['date_to']
            ?? $today->toDateString();

        if ($from > $to) {
            throw \Illuminate\Validation\ValidationException
                ::withMessages([
                    'date_to' => [
                        'End date must not be before start date.',
                    ],
                ]);
        }

        return [$from, $to];
    }

    // Daily, monthly and yearly sales report
    public function sales(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'group_by' => [
                'sometimes',
                Rule::in(['day', 'month', 'year']),
            ],
        ]);

        [$from, $to] = $this->dateRange($request);

        $start = Carbon::parse(
            $from,
            'Asia/Phnom_Penh'
        )->startOfDay()->utc();

        $end = Carbon::parse(
            $to,
            'Asia/Phnom_Penh'
        )->addDay()->startOfDay()->utc();

        $groupBy = $data['group_by'] ?? 'day';

        $format = match ($groupBy) {
            'month' => 'YYYY-MM',
            'year' => 'YYYY',
            default => 'YYYY-MM-DD',
        };

        $period = "
            TO_CHAR(
                sale_date AT TIME ZONE 'Asia/Phnom_Penh',
                '$format'
            )
        ";

        $query = $this->reportService
            ->salesQuery($user)
            ->where('sale_date', '>=', $start)
            ->where('sale_date', '<', $end)
            ->selectRaw("
                $period AS period,
                COUNT(*) AS total_sales,
                SUM(total_amount) AS revenue
            ");

        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $query->selectRaw(
                'SUM(total_cost) AS total_cost'
            );
        }

        if ($this->reportService->canViewProfit($user)) {
            $query->selectRaw(
                'SUM(total_profit) AS gross_profit'
            );
        }

        $report = $query
            ->groupByRaw($period)
            ->orderBy('period')
            ->get();

        return response()->json([
            'date_from' => $from,
            'date_to' => $to,
            'group_by' => $groupBy,

            'summary' => $this->reportService
                ->salesSummary($user, $from, $to),

            'report' => $report,
        ]);
    }

    // Inventory report
    public function inventory(Request $request)
    {
        $user = $request->user();

        $products = Product::with([
            'category',
            'productType',
        ])
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(20);

        return response()->json([
            'summary' => $this->reportService
                ->inventorySummary($user),

            'products' => ProductResource::collection(
                $products->getCollection()
            ),

            'pagination' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'total' => $products->total(),
            ],
        ]);
    }

    // Best-selling products
    public function topProducts(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'limit' => [
                'sometimes',
                'integer',
                'min:1',
                'max:100',
            ],
        ]);

        [$from, $to] = $this->dateRange($request);

        $start = Carbon::parse(
            $from,
            'Asia/Phnom_Penh'
        )->startOfDay()->utc();

        $end = Carbon::parse(
            $to,
            'Asia/Phnom_Penh'
        )->addDay()->startOfDay()->utc();

        $query = SaleItem::query()
            ->join(
                'sales',
                'sales.id',
                '=',
                'sale_items.sale_id'
            )
            ->join(
                'products',
                'products.id',
                '=',
                'sale_items.product_id'
            )
            ->where('sales.sale_date', '>=', $start)
            ->where('sales.sale_date', '<', $end);

        if (!$user->isAdmin()) {
            $query->where('sales.user_id', $user->id);
        }

        $query->select([
            'products.id as product_id',
            'products.name',
            'products.sku',
            'products.size',
        ])->selectRaw('
            SUM(sale_items.quantity) AS total_sold,
            SUM(sale_items.subtotal) AS revenue
        ');

        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $query->selectRaw(
                'SUM(sale_items.total_cost) AS total_cost'
            );
        }

        if ($this->reportService->canViewProfit($user)) {
            $query->selectRaw(
                'SUM(sale_items.profit) AS gross_profit'
            );
        }

        $products = $query
            ->groupBy(
                'products.id',
                'products.name',
                'products.sku',
                'products.size'
            )
            ->orderByDesc('total_sold')
            ->orderBy('products.id')
            ->limit($data['limit'] ?? 10)
            ->get();

        return response()->json([
            'date_from' => $from,
            'date_to' => $to,
            'products' => $products,
        ]);
    }
}