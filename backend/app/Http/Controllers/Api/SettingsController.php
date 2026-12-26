<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingsController extends Controller
{
    public function show(): array
    {
        return (array) DB::table('inventory_settings')->where('id', 1)
            ->first(['low_stock_alert', 'store_name']);
    }

    public function update(Request $request): array
    {
        $data = $request->validate([
            'low_stock_alert' => ['required_without:store_name', 'integer', 'between:0,1000000'],
            'store_name' => ['sometimes', 'required', 'string', 'max:80'],
        ]);
        DB::table('inventory_settings')->where('id', 1)->update($data);

        return $this->show();
    }
}
