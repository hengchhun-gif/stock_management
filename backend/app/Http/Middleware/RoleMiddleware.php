<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(
        Request $request,
        Closure $next,
        string ...$roles  //allows middleware to accept multiple roles.
    ): Response {

        $user = $request->user();    //gets the currently authenticated user.

        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if (!in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Access denied.',
            ], 403);
        }

        return $next($request);  //Allows the request to continue to the next middleware or Controller.
    }
}