<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    // Get all users
    public function index()
    {
        return response()->json(
            User::select('id', 'name', 'email', 'role', 'created_at')
                ->orderByDesc('id')
                ->paginate(20)
        );
    }

    // Get one user
    public function show(User $user)
    {
        return response()->json($user->only([
            'id', 'name', 'email', 'role', 'created_at'
        ]));
    }

    // Create user
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:7', 'max:39', 'confirmed'],
            'role' => ['required', Rule::in([
                'desk_manager',
                'client'
            ])],
        ]);

        $user = new User();

        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = Hash::make($data['password']);
        $user->role = $data['role'];

        $user->save();

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user->only([
                'id', 'name', 'email', 'role'
            ]),
        ], 201);
    }

    // Update user
    public function update(Request $request, User $user)
    {
        abort_if($user->isAdmin(), 403,
            'Admin account cannot be modified here.'
        );

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'role' => [
                'sometimes',
                'required',
                Rule::in(['desk_manager', 'client']),
            ],
        ]);

        DB::transaction(function () use ($user, $data) {

            $user->fill(
                collect($data)->except('role')->all()
            );

            if (isset($data['role']) &&
                $user->role !== $data['role']) {

                $user->role = $data['role'];

                $user->permissions()->delete();
                $user->tokens()->delete();
            }

            $user->save();
        });

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user->only([
                'id', 'name', 'email', 'role'
            ]),
        ]);
    }

    // Reset password
    public function resetPassword(Request $request, User $user)
    {
        abort_if($user->isAdmin(), 403,
            'Admin password cannot be reset here.'
        );

        $data = $request->validate([
            'password' => [
                'required',
                'string',
                'min:7',
                'max:32',
                'confirmed'
            ],
        ]);

        DB::transaction(function () use ($user, $data) {
            $user->password = Hash::make($data['password']);
            $user->save();

            $user->tokens()->delete();
        });

        return response()->json([
            'message' => 'Password reset successfully',
        ]);
    }

    // Get permissions
    public function permissions(User $user)
    {
        abort_unless($user->isDeskManager(), 422,
            'User must be a Desk Manager.'
        );

        $permissions = [];

        foreach (PermissionType::cases() as $permission) {
            $permissions[$permission->value] =
                $user->hasPermission($permission);
        }

        return response()->json([
            'user_id' => $user->id,
            'permissions' => $permissions,
        ]);
    }

    // Update permissions
    public function updatePermissions(
        Request $request,
        User $user
    ) {
        abort_unless($user->isDeskManager(), 422,
            'User must be a Desk Manager.'
        );

        $rules = [
            'permissions' => ['required', 'array'],
        ];

        foreach (PermissionType::cases() as $permission) {
            $rules['permissions.' . $permission->value] = [
                'sometimes', 'boolean'
            ];
        }

        $data = $request->validate($rules);

        DB::transaction(function () use ($data, $user) {

            foreach (PermissionType::cases() as $permission) {

                $key = $permission->value;

                if (array_key_exists($key, $data['permissions'])) {

                    $user->permissions()->updateOrCreate(
                        ['permission' => $key],
                        ['allowed' => $data['permissions'][$key]]
                    );
                }
            }
        });

        return $this->permissions($user);
    }
}