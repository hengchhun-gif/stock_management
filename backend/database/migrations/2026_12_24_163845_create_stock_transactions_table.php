<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_transactions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('product_id')
                ->constrained('products')
                ->restrictOnDelete();

            $table->foreignId('user_id')
                ->constrained('users')
                ->restrictOnDelete();

            $table->enum('type', ['IN', 'OUT']);

            $table->unsignedInteger('quantity');
            $table->unsignedInteger('previous_quantity');
            $table->unsignedInteger('new_quantity');

            $table->decimal('unit_cost', 12, 2)->nullable();

            $table->string('reference')->nullable();
            $table->text('note')->nullable();

            $table->timestampTz('transaction_date');

            $table->timestamps();

            $table->index(['product_id', 'transaction_date']);
        });

        DB::statement('
            ALTER TABLE stock_transactions
            ADD CONSTRAINT stock_transaction_quantity_check
            CHECK (
                quantity > 0
                AND previous_quantity >= 0
                AND new_quantity >= 0
                AND (
                    (type = \'IN\' AND new_quantity = previous_quantity + quantity)
                    OR
                    (type = \'OUT\' AND new_quantity = previous_quantity - quantity)
                )
            )
        ');

        DB::statement('
            ALTER TABLE products
            ADD CONSTRAINT products_quantity_check
            CHECK (quantity >= 0)
        ');
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transactions');

        DB::statement('
            ALTER TABLE products
            DROP CONSTRAINT IF EXISTS products_quantity_check
        ');
    }
};