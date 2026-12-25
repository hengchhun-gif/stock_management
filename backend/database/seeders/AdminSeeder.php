<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('admin.password');

        if (!$password || strlen($password) < 12) {
            throw new \RuntimeException(
                'Set a strong ADMIN_PASSWORD first.'
            );
        }

        $user = User::firstOrNew([
            'email' => config('admin.email'),
        ]);

        if (!$user->exists) {
            $user->name = 'Administrator';
            $user->password = Hash::make($password);
            $user->role = 'admin';
            $user->save();
        }
    }
}