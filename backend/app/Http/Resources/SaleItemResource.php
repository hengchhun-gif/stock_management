<?php

namespace App\Http\Resources;

use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SaleItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        $data = [
            'id' => $this->id,

            'product' => $this->product?->only([
                'id',
                'name',
                'sku',
                'size',
            ]),

            'quantity' => $this->quantity,
            'unit_price' => $this->unit_price,
            'subtotal' => $this->subtotal,
        ];

        // Landed cost permission
        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $data['unit_cost'] = $this->unit_cost;
            $data['total_cost'] = $this->total_cost;
        }

        // Profit permission
        if (
            $user->hasPermission(
                PermissionType::VIEW_PROFIT
            )
            && $user->hasPermission(
                PermissionType::VIEW_LANDED_COST
            )
        ) {
            $data['profit'] = $this->profit;
        }

        return $data;
    }
}