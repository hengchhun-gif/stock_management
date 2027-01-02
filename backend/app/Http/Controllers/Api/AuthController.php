<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Enums\PermissionType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'regex:/@gmail\.com$/i'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9]{8,15}$/'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ]);
        $email = strtolower($data['email']);
        $logOnly = config('mail.default') === 'log';
        abort_if($logOnly && ! app()->isLocal(), 503, 'Email delivery is not configured.');
        $this->ensureAvailable($email);
        $key = 'signup:'.hash('sha256', $email);
        if (! Cache::add("$key:cooldown", true, 60)) {
            throw ValidationException::withMessages(['email' => 'Wait 60 seconds before requesting another code.']);
        }

        $code = sprintf('%04d', random_int(0, 9999));
        $challenge = Str::random(40);
        $pending = [
            'name' => $data['name'], 'phone' => $data['phone'],
            'password' => Hash::make($data['password']),
            'challenge' => $challenge, 'code' => Hash::make($code),
            'attempts' => 5, 'expires' => now()->addMinutes(5),
        ];
        try {
            Mail::to($email)->send(new \App\Mail\RegistrationCode($code));
        } catch (\Symfony\Component\Mailer\Exception\TransportExceptionInterface $exception) {
            Cache::forget("$key:cooldown");
            return response()->json(['message' => 'Email delivery failed. Please try again later.'], 503);
        }
        Cache::lock("$key:lock", 15)->block(5, fn () => Cache::put($key, $pending, $pending['expires']));

        return response()->json(['challenge' => $challenge, 'log_only' => $logOnly]);
    }

    public function verify(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'challenge' => ['required', 'string', 'size:40'],
            'code' => ['required', 'string', 'regex:/^[0-9]{4}$/'],
        ]);
        $email = strtolower($data['email']);
        $key = 'signup:'.hash('sha256', $email);

        return Cache::lock("$key:lock", 15)->block(5, function () use ($key, $data, $email) {
            $pending = Cache::get($key);
            if (! $pending || ! hash_equals($pending['challenge'], $data['challenge'])) {
                throw ValidationException::withMessages(['code' => 'Request a new code. This one is no longer valid.']);
            }
            if (! Hash::check($data['code'], $pending['code'])) {
                if (--$pending['attempts'] === 0) {
                    Cache::forget($key);
                    throw ValidationException::withMessages(['code' => 'Too many attempts. Request a new code.']);
                }
                Cache::put($key, $pending, $pending['expires']);
                throw ValidationException::withMessages(['code' => 'Incorrect code. Please try again.']);
            }
            $this->ensureAvailable($email);
            $response = DB::transaction(function () use ($pending, $email) {
                $user = new User();
                $user->name = $pending['name'];
                $user->email = $email;
                $user->email_verified_at = now();
                $user->phone = $pending['phone'];
                $user->password = $pending['password'];
                $user->role = 'client';
                $user->save();

                return $this->sessionResponse($user);
            });
            Cache::forget($key);

            return $response;
        });
    }

    private function ensureAvailable(string $email): void
    {
        if (User::whereRaw('lower(email) = ?', [$email])->exists()) {
            throw ValidationException::withMessages(['email' => 'This email is registered. Please sign in.']);
        }
    }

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

        return $this->sessionResponse($user);
    }

    private function sessionResponse(User $user)
    {
        $token = $user->createToken(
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

    public function photo(Request $request)
    {
        $path = $request->user()->profile_photo;
        $disk = Storage::disk('local');
        abort_unless($path && $disk->exists($path), 404);

        return $disk->response($path, null, ['Cache-Control' => 'private, no-store']);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user)],
            'current_password' => ['bail', Rule::requiredIf($request->email !== $user->email),
                'nullable', 'string', 'current_password:sanctum'],
            'photo' => ['sometimes', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=4096,max_height=4096'],
            'role' => ['missing'],
            'permissions' => ['missing'],
            'id' => ['missing'],
        ]);

        $user->name = $data['name'];
        if ($data['email'] !== $user->email) {
            $user->email = $data['email'];
            $user->email_verified_at = null;
        }

        $previous = $user->profile_photo;
        if (isset($data['photo'])) {
            $path = $data['photo']->store('profiles', 'local');
            abort_unless($path, 500);
            $user->profile_photo = $path;
        }
        try {
            $user->save();
        } catch (\Throwable $error) {
            if (isset($path)) {
                Storage::disk('local')->delete($path);
            }
            throw $error;
        }
        if (isset($path) && $previous) {
            Storage::disk('local')->delete($previous);
        }

        return $this->me($request);
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['bail', 'required', 'string', 'current_password:sanctum'],
            'password' => ['required', 'string', 'min:12', 'max:72', 'confirmed', 'different:current_password'],
        ]);
        $user = $request->user();
        DB::transaction(function () use ($user, $data) {
            $user->password = Hash::make($data['password']);
            $user->save();
            $token = $user->currentAccessToken();
            $tokens = $user->tokens();
            if ($token instanceof \Illuminate\Database\Eloquent\Model) {
                $tokens->whereKeyNot($token->getKey());
            }
            $tokens->delete();
        });

        return response()->noContent();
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
            'phone' => $user->phone,
            'photo_version' => $user->profile_photo ? hash('sha256', $user->profile_photo) : null,
            'role' => $user->role,
            'permissions' => $permissions,
        ];
    }
}
