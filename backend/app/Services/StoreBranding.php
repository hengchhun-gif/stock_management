<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class StoreBranding
{
    public static function publicData(): array
    {
        $data = (array) DB::table('inventory_settings')->where('id', 1)
            ->first(['store_name', 'store_description', 'logo', 'cover']);
        foreach (['logo', 'cover'] as $key) {
            if ($data[$key]) {
                $data[$key] = url(Storage::disk('public')->url($data[$key]));
            }
        }

        return $data;
    }
}
