<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])    //Searches for the user's email in PostgreSQL.
            ->first();

        if (!$user || !Hash::check(           //Compares the submitted password with the hashed password stored in the database.
            $data['password'],
            $user->password
        )) {
            throw ValidationException::withMessages([
                'email' => ['Invalid email or password.'],
            ]);
        }

        $token = $user->createToken(   //Creates an authentication token that expires after eight hours. The token identifies the authenticated user; it does not override role or permission checks.
            'stock-management',
            ['*'],
            now()->addHours(8)
        )->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->userData($user),
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => $this->userData($request->user()),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();    //Revokes the current Sanctum access token.

        return response()->json([
            'message' => 'Logout successful',
        ]);
    }

    private function userData(User $user): array
    {
        $permissions = [];

        foreach (PermissionType::cases() as $permission) {
            $permissions[$permission->value] =
                $user->hasPermission($permission);   //Uses the permission system we created in Step 14.
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'permissions' => $permissions,
        ];
    }
}