<?php

namespace App\Http\Middleware;

use App\Enums\PermissionType;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PermissionMiddleware
{
    public function handle(
        Request $request,
        Closure $next,
        string ...$permissions
    ): Response {

        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        foreach ($permissions as $permission) {

            $type = PermissionType::tryFrom($permission);

            if (!$type || !$user->hasPermission($type)) {
                return response()->json([
                    'message' => 'Permission denied.',
                ], 403);
            }
        }

        return $next($request);
    }
}