<?php

namespace App\Services;

use App\Models\Sale;
use App\Models\Product;
use App\Models\User;
use App\Enums\PermissionType;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class ReportService
{
    public function salesQuery(User $user)
    {
        $query = Sale::query();

        // Desk Managers can only view their own sales
        if (!$user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        return $query;
    }

    public function canViewProfit(User $user): bool
    {
        return $user->hasPermission(
            PermissionType::VIEW_PROFIT
        ) && $user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        );
    }

    public function salesSummary(
        User $user,
        string $dateFrom,
        string $dateTo
    ): array {
        $start = Carbon::parse(
            $dateFrom,
            'Asia/Phnom_Penh'
        )->startOfDay()->utc();

        $end = Carbon::parse(
            $dateTo,
            'Asia/Phnom_Penh'
        )->addDay()->startOfDay()->utc();

        $summary = $this->salesQuery($user)
            ->where('sale_date', '>=', $start)
            ->where('sale_date', '<', $end)
            ->selectRaw('
                COUNT(*) AS total_sales,
                COALESCE(SUM(total_amount), 0) AS revenue,
                COALESCE(SUM(total_cost), 0) AS cost,
                COALESCE(SUM(total_profit), 0) AS profit
            ')
            ->first();

        $data = [
            'total_sales' => (int) $summary->total_sales,
            'revenue' => (string) $summary->revenue,
        ];

        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $data['total_cost'] = (string) $summary->cost;
        }

        if ($this->canViewProfit($user)) {
            $data['gross_profit'] = (string) $summary->profit;
        }

        return $data;
    }

    public function inventorySummary(User $user): array
    {
        $summary = Product::query()
            ->selectRaw('
                COUNT(*) AS total_products,
                COALESCE(SUM(quantity), 0) AS total_units,
                COALESCE(
                    SUM(quantity * landed_cost), 0
                ) AS inventory_cost,
                COALESCE(
                    SUM(quantity * selling_price), 0
                ) AS inventory_selling_value
            ')
            ->first();

        $data = [
            'total_products' => (int) $summary->total_products,

            'total_units' => (int) $summary->total_units,

            'active_products' => Product::where(
                'is_active', true
            )->count(),

            'out_of_stock' => Product::where('is_active', true)
                ->where('quantity', 0)
                ->count(),

            'low_stock' => Product::where('is_active', true)
                ->whereColumn(
                    'quantity',
                    '<=',
                    'low_stock_alert'
                )->count(),

            'inventory_selling_value' =>
                (string) $summary->inventory_selling_value,
        ];

        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $data['inventory_cost'] =
                (string) $summary->inventory_cost;
        }

        if ($this->canViewProfit($user)) {
            $data['potential_gross_profit'] = bcsub(
                (string) $summary->inventory_selling_value,
                (string) $summary->inventory_cost,
                2
            );
        }

        return $data;
    }
}