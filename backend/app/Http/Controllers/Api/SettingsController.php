<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingsController extends Controller
{
    public function show(): array
    {
        return ['low_stock_alert' => DB::table('inventory_settings')->where('id', 1)->value('low_stock_alert') ?? 5];
    }

    public function update(Request $request): array
    {
        $data = $request->validate(['low_stock_alert' => ['required', 'integer', 'between:0,1000000']]);
        DB::table('inventory_settings')->upsert([['id' => 1] + $data], ['id'], ['low_stock_alert']);

        return $this->show();
    }
}
