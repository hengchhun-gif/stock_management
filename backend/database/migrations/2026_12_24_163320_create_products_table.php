<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();

            $table->foreignId('category_id')
                ->constrained('categories')
                ->restrictOnDelete();

            $table->string('name');
            $table->string('sku')->unique();
            $table->string('size');
            $table->string('photo')->nullable();
            $table->text('description')->nullable();

            $table->decimal('landed_cost', 12, 2);
            $table->decimal('selling_price', 12, 2);

            $table->unsignedInteger('quantity')->default(0);
            $table->unsignedInteger('low_stock_alert')->default(5);

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};