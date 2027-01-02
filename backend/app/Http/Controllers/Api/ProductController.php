<?php

namespace App\Http\Controllers\Api;

use App\Enums\PermissionType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductType;
use App\Services\StockTransactionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    // Get all products
    public function index(Request $request)
    {
        $public = $request->routeIs('public.catalog');
        $isClient = $public || $request->user()->isClient();

        $data = $request->validate([
            'product_id' => ['sometimes', 'integer', 'min:1'],
            'category_id' => [
                'sometimes',
                'integer',
                'exists:categories,id',
            ],

            'type_id' => [
                'sometimes',
                'integer',
                'exists:product_types,id',
            ],

            'size' => [
                'sometimes',
                'string',
                'max:100',
            ],

            'search' => [
                'sometimes',
                'string',
                'max:100',
            ],

            'min_price' => [
                'sometimes',
                'numeric',
                'min:0',
            ],

            'max_price' => [
                'sometimes',
                'numeric',
                'min:0',
            ],

            'stock_status' => [
                'sometimes',
                Rule::in([
                    'in_stock',
                    'out_of_stock',
                    'low_stock',
                ]),
            ],

            'is_active' => [
                'sometimes',
                'boolean',
            ],

            'sort_by' => [
                'sometimes',
                Rule::in([
                    'name',
                    'selling_price',
                    'quantity',
                    'created_at',
                ]),
            ],

            'sort_order' => [
                'sometimes',
                Rule::in(['asc', 'desc']),
            ],

            'per_page' => [
                'sometimes',
                'integer',
                'min:1',
                'max:100',
            ],

            'page' => [
                'sometimes',
                'integer',
                'min:1',
            ],
        ]);

        // Protect restricted Client filters
        if ($isClient) {

            abort_if(
                $request->hasAny([
                    'stock_status',
                    'is_active',
                ]),
                403,
                'You cannot use these filters.'
            );

            abort_if(
                in_array(
                    $data['sort_by'] ?? 'name',
                    ['quantity', 'created_at'],
                    true
                ),
                403,
                'You cannot use this sorting option.'
            );
        }

        // Validate price range
        if (
            isset($data['min_price'], $data['max_price'])
            && $data['min_price'] > $data['max_price']
        ) {
            throw ValidationException::withMessages([
                    'max_price' => [
                        'Maximum price must be greater than or equal to minimum price.',
                    ],
                ]);
        }

        $query = Product::with([
            'category',
            'productType',
        ]);

        // Client can only view active products
        if ($isClient) {
            $query->where('is_active', true);
            if (isset($data['product_id'])) {
                $query->whereKey($data['product_id']);
            }
        }

        // Filter by category
        if (isset($data['category_id'])) {
            $query->where(
                'category_id',
                $data['category_id']
            );
        }

        // Filter by product type
        if (isset($data['type_id'])) {
            $query->where(
                'product_type_id',
                $data['type_id']
            );
        }

        // Filter by size
        if (isset($data['size'])) {
            $query->where(
                'size',
                'ilike',
                $data['size']
            );
        }

        // Search product name, category and type
        if (isset($data['search'])) {

            $search = '%'.$data['search'].'%';

            $query->where(function ($q) use (
                $search,
                $isClient
            ) {
                $q->where('name', 'ilike', $search)

                    ->orWhereHas('category', function ($category) use ($search) {
                        $category->where(
                            'name', 'ilike', $search
                        );
                    })

                    ->orWhereHas('productType', function ($type) use ($search) {
                        $type->where(
                            'name', 'ilike', $search
                        );
                    });

                // Only staff can search by SKU
                if (! $isClient) {
                    $q->orWhere(
                        'sku', 'ilike', $search
                    );
                }
            });
        }

        // Minimum selling price
        if (isset($data['min_price'])) {
            $query->where(
                'selling_price',
                '>=',
                $data['min_price']
            );
        }

        // Maximum selling price
        if (isset($data['max_price'])) {
            $query->where(
                'selling_price',
                '<=',
                $data['max_price']
            );
        }

        // Stock filters for staff only
        if (! $isClient && isset($data['stock_status'])) {

            switch ($data['stock_status']) {

                case 'in_stock':
                    $query->where('quantity', '>', 0);
                    break;

                case 'out_of_stock':
                    $query->where('quantity', 0);
                    break;

                case 'low_stock':
                    $query->whereColumn(
                        'quantity',
                        '<=',
                        'low_stock_alert'
                    );
                    break;
            }
        }

        // Active or inactive products
        if (! $isClient && isset($data['is_active'])) {

            $query->where(
                'is_active',
                $request->boolean('is_active')
            );
        }

        // Sorting
        $sortBy = $data['sort_by'] ?? 'name';

        $sortOrder = $data['sort_order'] ?? 'asc';

        $query->orderBy($sortBy, $sortOrder)
            ->orderBy('id');

        // Pagination
        $perPage = $data['per_page'] ?? 20;

        $products = ProductResource::collection(
            $query->paginate($perPage)
                ->withQueryString()
        );

        if ($public) {
            $active = fn ($query) => $query->where('is_active', true);
            $products->additional([
                ...\App\Services\StoreBranding::publicData(),
                'filters' => [
                    'categories' => Category::whereHas('products', $active)
                        ->orderBy('name')->get(['id', 'name'])->toBase()->map->only(['id', 'name']),
                    'types' => ProductType::whereHas('products', $active)
                        ->orderBy('name')->get(['id', 'category_id', 'name'])->toBase()->map->only(['id', 'category_id', 'name']),
                ],
            ]);
        }

        return $products;
    }

    public function show(Request $request, Product $product)
    {
        abort_if($request->user()->isClient() && ! $product->is_active, 404);

        return new ProductResource($product->load(['category', 'productType']));
    }

    public function store(Request $request, StockTransactionService $stock)
    {
        $user = $request->user();
        abort_unless($user->hasPermission(PermissionType::VIEW_LANDED_COST)
            && $user->hasPermission(PermissionType::CHANGE_SELLING_PRICE), 403);

        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'product_type_id' => ['required', 'integer', Rule::exists('product_types', 'id')
                ->where('category_id', (int) $request->input('category_id'))],
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['required', 'string', 'max:100', 'unique:products,sku'],
            'size' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'landed_cost' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'selling_price' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'low_stock_alert' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
            'is_active' => ['sometimes', 'boolean'],
            'initial_stock' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
            'quantity' => ['prohibited'],
            'photo' => ['prohibited'],
        ]);

        $data['low_stock_alert'] ??= DB::table('inventory_settings')->where('id', 1)->value('low_stock_alert') ?? 5;
        $initial = (int) ($data['initial_stock'] ?? 0);
        unset($data['initial_stock']);
        if ($initial > 0 && ! ($data['is_active'] ?? true)) {
            throw ValidationException::withMessages(['initial_stock' => 'Activate the product before adding stock.']);
        }

        $product = DB::transaction(function () use ($data, $initial, $stock, $user) {
            $product = Product::create($data);
            if ($initial > 0) {
                $stock->create([
                    'product_id' => $product->id,
                    'type' => 'IN',
                    'quantity' => $initial,
                    'note' => 'Initial stock',
                ], $user);
            }

            return $product->refresh()->load(['category', 'productType']);
        });

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    // Update product
    public function update(
        Request $request,
        Product $product
    ) {
        $user = $request->user();

        if ($request->has('selling_price')) {
            abort_unless(
                $user->hasPermission(
                    PermissionType::CHANGE_SELLING_PRICE
                ),
                403,
                'You cannot change selling prices.'
            );
        }

        if ($request->has('landed_cost')) {
            abort_unless(
                $user->hasPermission(
                    PermissionType::VIEW_LANDED_COST
                ),
                403,
                'You cannot change landed costs.'
            );
        }

        $data = $request->validate([
            'category_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:categories,id',
            ],

            'product_type_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:product_types,id',
            ],

            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
            ],

            'sku' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('products', 'sku')
                    ->ignore($product->id),
            ],

            'size' => [
                'sometimes',
                'required',
                'string',
                'max:100',
            ],

            'description' => [
                'sometimes',
                'nullable',
                'string',
                'max:2000',
            ],

            'landed_cost' => [
                'sometimes',
                'required',
                'numeric',
                'min:0',
                'max:9999999999.99',
                'decimal:0,2',
            ],

            'selling_price' => [
                'sometimes',
                'required',
                'numeric',
                'min:0',
                'max:9999999999.99',
                'decimal:0,2',
            ],

            'low_stock_alert' => [
                'sometimes',
                'integer',
                'min:0',
                'max:1000000',
            ],

            'is_active' => [
                'sometimes', 'boolean',
            ],

            'quantity' => ['prohibited'],
            'initial_stock' => ['prohibited'],
            'photo' => ['prohibited'],
        ]);

        $product = DB::transaction(function () use (
            $product,
            $data
        ) {
            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($product->id);

            $categoryId = $data['category_id']
                ?? $product->category_id;

            $typeId = $data['product_type_id']
                ?? $product->product_type_id;

            $validType = DB::table('product_types')
                ->where('id', $typeId)
                ->where('category_id', $categoryId)
                ->exists();

            if (! $validType) {
                throw ValidationException::withMessages([
                        'product_type_id' => [
                            'Product type must belong to the selected category.',
                        ],
                    ]);
            }

            if (isset($data['is_active']) && ! $data['is_active'] && $product->quantity > 0) {
                abort(409, 'Clear remaining stock before deactivating this product.');
            }
            $product->update($data);

            return $product;
        });

        return new ProductResource(
            $product->load(['category', 'productType'])
        );
    }

    // Upload product photo
    public function uploadPhoto(
        Request $request,
        Product $product
    ) {
        $request->validate([
            'photo' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],
        ]);

        $path = $request->file('photo')
            ->store('products', 'public');

        abort_unless($path, 500, 'Photo upload failed.');

        try {
            $product = DB::transaction(function () use (
                $product,
                $path
            ) {
                $product = Product::query()
                    ->lockForUpdate()
                    ->findOrFail($product->id);

                $product->photo = $path;
                $product->save();

                return $product;
            });
        } catch (\Throwable $e) {
            Storage::disk('public')->delete($path);
            throw $e;
        }

        return new ProductResource(
            $product->load(['category', 'productType'])
        );
    }

    // Soft delete product
    public function destroy(Product $product)
    {
        return DB::transaction(function () use ($product) {

            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($product->id);

            if ($product->quantity > 0) {
                return response()->json([
                    'message' => 'Cannot delete product with remaining stock.',
                ], 409);
            }

            $product->delete();

            return response()->json([
                'message' => 'Product deleted successfully',
            ]);
        });
    }

    public function byCategory(
        Request $request,
        Category $category
    ) {
        $request->merge([
            'category_id' => $category->id,
        ]);

        return $this->index($request);
    }
}
