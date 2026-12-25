<?php

namespace App\Http\Resources;

use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SaleResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $data = $this->resource->only(['id', 'invoice_number', 'sale_date', 'total_amount', 'note']);
        $data['user'] = $this->user?->only(['id', 'name']);
        $data['items'] = SaleItemResource::collection($this->whenLoaded('items'));

        if ($user->hasPermission(PermissionType::VIEW_LANDED_COST)) {
            $data['total_cost'] = $this->total_cost;
            if ($user->hasPermission(PermissionType::VIEW_PROFIT)) {
                $data['total_profit'] = $this->total_profit;
            }
        }

        return $data;
    }
}
