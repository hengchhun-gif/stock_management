<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventory_settings', function (Blueprint $table) {
            $table->integer('id')->primary();
            $table->integer('low_stock_alert');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_settings');
    }
};
