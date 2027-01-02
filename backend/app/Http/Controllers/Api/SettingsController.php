<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use App\Services\StoreBranding;

class SettingsController extends Controller
{
    public function show(): array
    {
        return StoreBranding::publicData() + [
            'low_stock_alert' => DB::table('inventory_settings')->where('id', 1)->value('low_stock_alert'),
        ];
    }

    public function update(Request $request): array
    {
        $image = ['sometimes', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=6000,max_height=6000'];
        $data = $request->validate([
            'low_stock_alert' => ['required_without_all:store_name,store_description,logo,cover', 'integer', 'between:0,1000000'],
            'store_name' => ['sometimes', 'required', 'string', 'max:80'],
            'store_description' => ['nullable', 'string', 'max:160'],
            'logo' => $image,
            'cover' => $image,
        ]);
        $uploads = [];
        $disk = Storage::disk('public');
        try {
            foreach (['logo', 'cover'] as $key) {
                if (isset($data[$key])) {
                    $path = $data[$key]->store('branding', 'public');
                    abort_unless($path, 500);
                    $uploads[$key] = $path;
                }
            }
            $old = DB::transaction(function () use ($data, $uploads) {
                $settings = DB::table('inventory_settings')->where('id', 1);
                $previous = (array) $settings->lockForUpdate()->first(['logo', 'cover']);
                $settings->update($uploads + $data);
                return array_filter(array_intersect_key($previous, $uploads));
            });
        } catch (\Throwable $error) {
            $disk->delete(array_values($uploads));
            throw $error;
        }
        $disk->delete(array_values($old));

        return $this->show();
    }
}
