<?php

namespace App\Services;

use App\Enums\PermissionType;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockTransactionService
{
    public function create(
        array $data,
        User $user
    ): StockTransaction {

        if (! $user->hasPermission(PermissionType::MANAGE_STOCK)) {
            throw new AuthorizationException(
                'You cannot manage stock.'
            );
        }

        return $this->record($data, $user);
    }

    public function recordSale(Sale $sale, Product $product, int $quantity, User $user): StockTransaction
    {
        if (! $user->hasPermission(PermissionType::CREATE_SALES)
            || $sale->user_id !== $user->id || DB::transactionLevel() < 1) {
            throw new AuthorizationException;
        }

        return $this->record([
            'product_id' => $product->id,
            'quantity' => $quantity,
            'type' => 'OUT',
            'reference' => $sale->invoice_number,
            'note' => 'Automatic Stock OUT from sale',
        ], $user);
    }

    private function record(array $data, User $user): StockTransaction
    {
        $quantity = filter_var(
            $data['quantity'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($quantity === false || $quantity <= 0) {
            throw ValidationException::withMessages([
                'quantity' => 'Quantity must be a positive integer.',
            ]);
        }

        $type = $data['type'] ?? null;

        if (! in_array($type, ['IN', 'OUT'], true)) {
            throw ValidationException::withMessages([
                'type' => 'Transaction type must be IN or OUT.',
            ]);
        }

        return DB::transaction(function () use (// If saving the stock history fails, Laravel will also reverse the product quantity update.This prevents inconsistent database records.
            $data,
            $user,
            $quantity,
            $type
        ) {

            $product = Product::query()
                ->where('is_active', true)
                ->lockForUpdate()
                ->findOrFail($data['product_id']);

            $previousQuantity = $product->quantity;  // Stores the product quantity before making changes.

            if ($type === 'IN') {

                $newQuantity = $previousQuantity + $quantity;  // Adds received products to the current stock.

            } else {

                if ($previousQuantity < $quantity) {              // Prevents stock from becoming negative.
                    throw ValidationException::withMessages([
                        'quantity' => 'Insufficient stock.',
                    ]);
                }

                $newQuantity = $previousQuantity - $quantity;   // Removes products from the current stock.
            }

            $product->quantity = $newQuantity;  // Updates the products table.
            $product->save();

            return StockTransaction::create([    // Records the inventory movement in the stock_transactions table.
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => $type,
                'quantity' => $quantity,
                'previous_quantity' => $previousQuantity,
                'new_quantity' => $newQuantity,
                'unit_cost' => $product->landed_cost,
                'reference' => $data['reference'] ?? null,
                'note' => $data['note'] ?? null,
                'transaction_date' => now(),
            ]);
        });
    }
}
