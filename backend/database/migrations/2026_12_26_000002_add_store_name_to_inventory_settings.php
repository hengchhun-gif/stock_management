<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_settings', function (Blueprint $table) {
            $table->string('store_name', 80)->default('HH Store');
        });
        DB::table('inventory_settings')->insertOrIgnore(['id' => 1, 'low_stock_alert' => 5]);
    }

    public function down(): void
    {
        Schema::table('inventory_settings', fn (Blueprint $table) => $table->dropColumn('store_name'));
    }
};
