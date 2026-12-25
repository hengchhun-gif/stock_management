<?php

namespace App\Services;

use App\Enums\PermissionType;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function __construct(// Allows SaleService to reuse the Stock IN/OUT service we created in Step 11.
        private StockTransactionService $stockService
    ) {}

    public function create(array $data, User $user): Sale
    {
        if (! $user->hasPermission(PermissionType::CREATE_SALES)) {
            throw new AuthorizationException(
                'You cannot create sales.'
            );
        }

        $data = Validator::make($data, [
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => [
                'required', 'integer', 'distinct', 'exists:products,id',
            ],
            'items.*.quantity' => [
                'required', 'integer', 'min:1', 'max:1000000',
            ],
            'note' => ['nullable', 'string', 'max:1000'],
        ])->validate();

        return DB::transaction(function () use ($data, $user) {    // Ensures that sales, sale items, and stock updates succeed together. Laravel can retry the transaction up to three attempts for supported concurrency errors.

            $invoiceNumber = 'INV-'    // Automatically generates a unique invoice number containing the sale date and a UUID.
                .now('Asia/Phnom_Penh')->format('Ymd')
                .'-'
                .Str::uuid();

            $sale = Sale::create([
                'user_id' => $user->id,
                'invoice_number' => $invoiceNumber,
                'total_amount' => '0.00',
                'total_cost' => '0.00',
                'total_profit' => '0.00',
                'note' => $data['note'] ?? null,
                'sale_date' => now(),
            ]);

            $totalAmount = '0.00';
            $totalCost = '0.00';

            $items = collect($data['items'])
                ->sortBy('product_id');

            foreach ($items as $item) {

                $product = Product::query()
                    ->where('is_active', true)
                    ->lockForUpdate()
                    ->findOrFail($item['product_id']);

                $quantity = (int) $item['quantity'];

                if ($product->quantity < $quantity) {          // Prevents selling more products than are available.
                    throw ValidationException::withMessages([
                        'items' => 'Insufficient stock for '
                            .$product->name,
                    ]);
                }

                $unitPrice = $product->selling_price;
                $unitCost = $product->landed_cost;

                $subtotal = bcmul(           // Multiplies selling price by quantity, using two decimal places.
                    $unitPrice,
                    (string) $quantity,
                    2
                );

                $itemCost = bcmul(
                    $unitCost,
                    (string) $quantity,
                    2
                );

                $profit = bcsub(       // Subtracts total landed cost from revenue.
                    $subtotal,
                    $itemCost,
                    2
                );

                $sale->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'unit_cost' => $unitCost,
                    'subtotal' => $subtotal,
                    'total_cost' => $itemCost,
                    'profit' => $profit,
                ]);

                $this->stockService->recordSale($sale, $product, $quantity, $user);

                $totalAmount = bcadd(
                    $totalAmount,
                    $subtotal,
                    2
                );

                $totalCost = bcadd(
                    $totalCost,
                    $itemCost,
                    2
                );
            }

            $sale->update([
                'total_amount' => $totalAmount,
                'total_cost' => $totalCost,
                'total_profit' => bcsub(
                    $totalAmount,
                    $totalCost,
                    2
                ),
            ]);

            return $sale->load('items');

        }, 3);
    }
}
