<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ProductType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Database\QueryException;

class ProductTypeController extends Controller
{
    // Get all product types
    public function index()
    {
        return response()->json(
            ProductType::with('category:id,name')
                ->orderBy('name')
                ->get()
        );
    }

    // Get product types by category
    public function byCategory(Category $category)
    {
        return response()->json([
            'category' => $category->only(['id', 'name']),

            'types' => $category->productTypes()
                ->select('id', 'category_id', 'name', 'description')
                ->orderBy('name')
                ->get(),
        ]);
    }

    // Get one product type
    public function show(ProductType $productType)
    {
        return response()->json(
            $productType->load('category:id,name')
        );
    }

    // Create product type
    public function store(Request $request)
    {
        $data = $request->validate([
            'category_id' => [
                'required',
                'integer',
                'exists:categories,id',
            ],

            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('product_types', 'name')
                    ->where('category_id', $request->category_id),
            ],

            'description' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $productType = ProductType::create($data);

        return response()->json([
            'message' => 'Product type created successfully',
            'product_type' => $productType,
        ], 201);
    }

    // Update product type
    public function update(
        Request $request,
        ProductType $productType
    ) {
        $data = $request->validate([
            'category_id' => ['prohibited'],

            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('product_types', 'name')
                    ->where('category_id', $productType->category_id)
                    ->ignore($productType->id),
            ],

            'description' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $productType->update($data);

        return response()->json([
            'message' => 'Product type updated successfully',
            'product_type' => $productType,
        ]);
    }

    // Delete product type
    public function destroy(ProductType $productType)
    {
        if ($productType->products()->withTrashed()->exists()) {
            return response()->json([
                'message' => 'Cannot delete product type with products.',
            ], 409);
        }

        try {
            $productType->delete();

        } catch (QueryException $e) {

            if ((string) $e->getCode() === '23503') {
                return response()->json([
                    'message' => 'Product type is being used.',
                ], 409);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Product type deleted successfully',
        ]);
    }
}