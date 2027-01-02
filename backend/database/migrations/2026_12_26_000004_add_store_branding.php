<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_settings', function (Blueprint $table) {
            $table->string('store_description')->nullable()->default('Everything your pet needs');
            $table->string('logo')->nullable();
            $table->string('cover')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('inventory_settings', fn (Blueprint $table) =>
            $table->dropColumn(['store_description', 'logo', 'cover']));
    }
};
