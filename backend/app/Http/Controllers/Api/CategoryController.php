<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    // Get all categories
    public function index()
    {
        return response()->json(
            Category::select('id', 'name', 'description')
                ->orderBy('name')
                ->get()
        );
    }

    private function saveCategory(Category $category, array $data): Category
    {
        return DB::transaction(function () use ($category, $data) {
            if (isset($data['name']) && $data['name'] !== $category->name) {
                // Serialize name checks while preserving legacy case duplicates.
                DB::statement('LOCK TABLE categories IN SHARE ROW EXCLUSIVE MODE');
                if (Category::whereRaw('lower(trim(name)) = lower(?)', [$data['name']])
                    ->when($category->exists, fn ($q) => $q->whereKeyNot($category->id))->exists()) {
                    throw ValidationException::withMessages(['name' => 'This category name already exists.']);
                }
            }
            $category->fill($data)->save();

            return $category;
        });
    }

    // Create category
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                'unique:categories,name',
            ],
            'description' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $category = $this->saveCategory(new Category, $data);

        return response()->json([
            'message' => 'Category created successfully',
            'category' => $category,
        ], 201);
    }

    // Get one category
    public function show(Category $category)
    {
        return response()->json(
            $category->only([
                'id',
                'name',
                'description',
            ])
        );
    }

    // Update category
    public function update(
        Request $request,
        Category $category
    ) {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'name')
                    ->ignore($category->id),
            ],
            'description' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $this->saveCategory($category, $data);

        return response()->json([
            'message' => 'Category updated successfully',
            'category' => $category,
        ]);
    }

    // Delete category
    public function destroy(Category $category)
    {
        if ($category->productTypes()->exists()) {
            return response()->json(['message' => 'Cannot delete a category with product types.'], 409);
        }
        if ($category->products()->withTrashed()->exists()) {
            return response()->json([
                'message' => 'Cannot delete category with products.',
            ], 409);
        }

        try {
            $category->delete();
        } catch (QueryException $e) {
            if ((string) $e->getCode() === '23503') {
                return response()->json([
                    'message' => 'Category is being used by products.',
                ], 409);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Category deleted successfully',
        ]);
    }
}
