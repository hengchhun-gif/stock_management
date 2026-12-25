<?php

namespace App\Http\Resources;

use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StockTransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->id,

            'product' => $this->product?->only([
                'id',
                'name',
                'sku',
                'size',
            ]),

            'user' => $this->user?->only([
                'id',
                'name',
            ]),

            'type' => $this->type,
            'quantity' => $this->quantity,
            'previous_quantity' => $this->previous_quantity,
            'new_quantity' => $this->new_quantity,
            'reference' => $this->reference,
            'note' => $this->note,
            'transaction_date' => $this->transaction_date,
        ];

        if ($request->user()->hasPermission(
            PermissionType::VIEW_LANDED_COST
        )) {
            $data['unit_cost'] = $this->unit_cost;
        }

        return $data;
    }
}