<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('sale_id')
                ->constrained('sales')
                ->restrictOnDelete();

            $table->foreignId('product_id')
                ->constrained('products')
                ->restrictOnDelete();

            $table->unsignedInteger('quantity');

            $table->decimal('unit_price', 12, 2);
            $table->decimal('unit_cost', 12, 2);

            $table->decimal('subtotal', 16, 2);
            $table->decimal('total_cost', 16, 2);
            $table->decimal('profit', 16, 2);

            $table->timestamps();
        });

        DB::statement('
            ALTER TABLE sale_items
            ADD CONSTRAINT sale_items_values_check
            CHECK (
                quantity > 0
                AND unit_price >= 0
                AND unit_cost >= 0
                AND subtotal = quantity * unit_price
                AND total_cost = quantity * unit_cost
                AND profit = subtotal - total_cost
            )
        ');
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
    }
};