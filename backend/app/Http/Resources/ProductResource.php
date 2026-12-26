<?php

namespace App\Http\Resources;

use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        $data = [
            'id' => $this->id,
            'name' => $this->name,
            'size' => $this->size,

            'category' => $this->category?->only([
                'id', 'name'
            ]),

            'product_type' => $this->productType?->only([
                'id', 'name'
            ]),

            'photo' => $this->photo
                ? url(Storage::disk('public')->url($this->photo))
                : null,

            'selling_price' => $this->selling_price,
        ];

        // Client can only receive catalog information
        if ($request->routeIs('public.catalog') || ! $user || $user->isClient()) {
            return $data;
        }

        // Admin and Desk Manager information
        $data['sku'] = $this->sku;
        $data['description'] = $this->description;
        $data['quantity'] = $this->quantity;
        $data['low_stock_alert'] = $this->low_stock_alert;
        $data['is_low_stock'] = $this->isLowStock();
        $data['is_active'] = $this->is_active;
        $data['created_at'] = $this->created_at;

        // Landed cost permission
        if ($user->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $data['landed_cost'] = $this->landed_cost;
        }

        // Profit permission
        if (
            $user->hasPermission(PermissionType::VIEW_PROFIT)
            && $user->hasPermission(PermissionType::VIEW_LANDED_COST)
        ) {
            $data['profit_per_unit'] = bcsub(
                $this->selling_price,
                $this->landed_cost,
                2
            );
        }

        return $data;
    }
}
