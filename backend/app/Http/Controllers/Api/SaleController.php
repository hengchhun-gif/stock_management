<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SaleResource;
use App\Models\Sale;
use App\Services\SaleService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
    public function __construct(
        private SaleService $saleService
    ) {}

    // Create new sale
    public function store(Request $request)
    {
        $data = $request->validate([
            'items' => [
                'required',
                'array',
                'min:1',
                'max:100',
            ],

            'items.*.product_id' => [
                'required',
                'integer',
                'distinct',

                Rule::exists('products', 'id')
                    ->where('is_active', true)
                    ->whereNull('deleted_at'),
            ],

            'items.*.quantity' => [
                'required',
                'integer',
                'min:1',
                'max:1000000',
            ],

            'note' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $sale = $this->saleService->create(
            $data,
            $request->user()
        );

        return (new SaleResource(
            $sale->load([
                'user',
                'items.product',
            ])
        ))->response()->setStatusCode(201);
    }

    // Get all sales
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => [
                'sometimes',
                'string',
                'max:255',
            ],

            'date_from' => [
                'sometimes',
                'date_format:Y-m-d',
            ],

            'date_to' => [
                'sometimes',
                'date_format:Y-m-d',
            ],

            'user_id' => [
                'sometimes',
                'integer',
                'exists:users,id',
            ],

            'per_page' => [
                'sometimes',
                'integer',
                'min:1',
                'max:100',
            ],
        ]);

        if (
            isset($data['date_from'], $data['date_to'])
            && $data['date_from'] > $data['date_to']
        ) {
            throw ValidationException::withMessages([
                'date_to' => [
                    'End date must not be before start date.',
                ],
            ]);
        }

        $query = Sale::with('user');

        // Desk Manager can view their own sales
        if (! $request->user()->isAdmin()) {
            $query->where(
                'user_id',
                $request->user()->id
            );
        }

        // Search invoice number
        if (isset($data['search'])) {
            $query->where(
                'invoice_number',
                'ilike',
                '%'.$data['search'].'%'
            );
        }

        // Filter by start date
        if (isset($data['date_from'])) {
            $query->where('sale_date', '>=',
                Carbon::parse($data['date_from'], 'Asia/Phnom_Penh')->utc());
        }

        // Filter by end date
        if (isset($data['date_to'])) {
            $query->where('sale_date', '<',
                Carbon::parse($data['date_to'], 'Asia/Phnom_Penh')->addDay()->utc());
        }

        // Admin can filter sales by employee
        if (
            $request->user()->isAdmin()
            && isset($data['user_id'])
        ) {
            $query->where(
                'user_id',
                $data['user_id']
            );
        }

        return SaleResource::collection(
            $query->orderByDesc('sale_date')
                ->orderByDesc('id')
                ->paginate($data['per_page'] ?? 20)
                ->withQueryString()
        );
    }

    // Get invoice details
    public function show(
        Request $request,
        Sale $sale
    ) {
        abort_unless(
            $request->user()->isAdmin()
            || $sale->user_id == $request->user()->id,
            404
        );

        return new SaleResource(
            $sale->load([
                'user',
                'items.product',
            ])
        );
    }
}
