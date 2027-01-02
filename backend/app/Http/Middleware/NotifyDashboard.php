<?php

namespace App\Http\Middleware;

use App\Events\DashboardUpdated;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class NotifyDashboard
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // One notification after the controller commits, even for multi-item sales.
        if ($response->isSuccessful() && ! $request->isMethodSafe()
            && (in_array($request->segment(2), ['categories', 'product-types', 'products', 'stock', 'sales'], true)
                || ($request->isMethod('PATCH') && $request->is('api/orders/*') && $request->input('status') === 'confirmed')
                || $request->is('api/users/*/permissions'))) {
            try {
                event(new DashboardUpdated);
            } catch (Throwable $error) {
                // A socket outage must never turn a committed sale into a failed request.
                report($error);
            }
        }

        return $response;
    }
}
