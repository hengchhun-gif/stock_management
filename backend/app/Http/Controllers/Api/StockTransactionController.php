<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StockTransactionResource;
use App\Models\Product;
use App\Models\StockTransaction;
use App\Services\StockTransactionService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class StockTransactionController extends Controller
{
    public function __construct(
        private StockTransactionService $stockService
    ) {}

    // Stock IN
    public function stockIn(Request $request)
    {
        return $this->createTransaction($request, 'IN');
    }

    // Stock OUT
    public function stockOut(Request $request)
    {
        return $this->createTransaction($request, 'OUT');
    }

    // Create stock transaction
    private function createTransaction(
        Request $request,
        string $type
    ) {
        $data = $request->validate([
            'product_id' => [
                'required',
                'integer',
                Rule::exists('products', 'id')
                    ->where('is_active', true)
                    ->whereNull('deleted_at'),
            ],

            'quantity' => [
                'required',
                'integer',
                'min:1',
                'max:1000000',
            ],

            'reference' => [
                'nullable',
                'string',
                'max:255',
            ],

            'note' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $data['type'] = $type;

        $transaction = $this->stockService->create(
            $data,
            $request->user()
        );

        return (new StockTransactionResource(
            $transaction->load(['product', 'user'])
        ))->response()->setStatusCode(201);
    }

    // Get all stock transactions
    public function index(Request $request)
    {
        $data = $request->validate([
            'product_id' => [
                'sometimes', 'integer',
            ],

            'type' => [
                'sometimes',
                Rule::in(['IN', 'OUT']),
            ],

            'date_from' => [
                'sometimes',
                'date_format:Y-m-d',
            ],

            'date_to' => [
                'sometimes',
                'date_format:Y-m-d',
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

        $query = StockTransaction::with([
            'product',
            'user',
        ]);

        if (isset($data['product_id'])) {
            $query->where(
                'product_id',
                $data['product_id']
            );
        }

        if (isset($data['type'])) {
            $query->where('type', $data['type']);
        }

        if (isset($data['date_from'])) {
            $query->where('transaction_date', '>=',
                Carbon::parse($data['date_from'], 'Asia/Phnom_Penh')->utc());
        }

        if (isset($data['date_to'])) {
            $query->where('transaction_date', '<',
                Carbon::parse($data['date_to'], 'Asia/Phnom_Penh')->addDay()->utc());
        }

        return StockTransactionResource::collection(
            $query->orderByDesc('transaction_date')
                ->orderByDesc('id')
                ->paginate($data['per_page'] ?? 20)
                ->withQueryString()
        );
    }

    // Get one stock transaction
    public function show(StockTransaction $transaction)
    {
        return new StockTransactionResource(
            $transaction->load(['product', 'user'])
        );
    }

    // Get stock history by product
    public function byProduct(
        Request $request,
        Product $product
    ) {
        $request->merge([
            'product_id' => $product->id,
        ]);

        return $this->index($request);
    }

    // Get low-stock products
    public function lowStock()
    {
        $products = Product::with([
            'category',
            'productType',
        ])
            ->where('is_active', true)
            ->whereColumn(
                'quantity',
                '<=',
                'low_stock_alert'
            )
            ->orderBy('quantity')
            ->orderBy('id')
            ->paginate(20);

        return ProductResource::collection($products);
    }
}
