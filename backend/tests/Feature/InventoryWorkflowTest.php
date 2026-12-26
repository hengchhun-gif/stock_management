<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class InventoryWorkflowTest extends TestCase
{
    use DatabaseTransactions;

    private User $admin;

    private array $product;

    protected function setUp(): void
    {
        parent::setUp();
        if (DB::getDriverName() !== 'pgsql' || DB::scalar('select current_database()') !== 'pet_inventory_test_2812') {
            $this->markTestSkipped('Requires the isolated PostgreSQL test database.');
        }

        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($this->admin, 'sanctum');
        $category = $this->postJson('/api/categories', ['name' => 'Cages'])->assertCreated()->json('category.id');
        $type = $this->postJson('/api/product-types', ['category_id' => $category, 'name' => 'Folding'])
            ->assertCreated()->json('product_type.id');
        $this->getJson("/api/categories/$category/types")->assertJsonPath('types.0.id', $type);
        $this->product = [
            'category_id' => $category, 'product_type_id' => $type,
            'name' => 'Dog cage', 'size' => 'M', 'sku' => 'M1',
            'selling_price' => '10.35', 'landed_cost' => '7.10',
        ];
    }

    private function product(string $sku = 'M1'): int
    {
        return $this->postJson('/api/products', ['sku' => $sku] + $this->product)
            ->assertCreated()->assertJsonPath('data.quantity', 0)->json('data.id');
    }

    public function test_only_admin_can_rename_public_store(): void
    {
        $this->putJson('/api/settings', ['low_stock_alert' => 17])->assertOk();
        $this->putJson('/api/settings', ['store_name' => '  '])->assertUnprocessable();
        $this->putJson('/api/settings', ['store_name' => str_repeat('a', 81)])->assertUnprocessable();
        $this->putJson('/api/settings', ['store_name' => 'Happy Paws'])
            ->assertOk()->assertJsonPath('low_stock_alert', 17);
        $this->putJson('/api/settings', ['low_stock_alert' => 10])->assertJsonPath('store_name', 'Happy Paws');
        foreach (['desk_manager', 'client'] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]), 'sanctum');
            $this->putJson('/api/settings', ['store_name' => 'Other'])->assertForbidden();
        }
        $this->app['auth']->forgetGuards();
        $this->putJson('/api/settings', ['store_name' => 'Other'])->assertUnauthorized();
        $this->getJson('/api/catalog')->assertOk()->assertJsonPath('store_name', 'Happy Paws')
            ->assertJsonMissingPath('low_stock_alert');
    }

    public function test_public_catalog_is_read_only_and_hides_inventory(): void
    {
        $id = $this->product();
        $hidden = $this->product('M2');
        $this->putJson("/api/products/$hidden", ['is_active' => false])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/products')->assertUnauthorized();
        $response = $this->getJson('/api/catalog?search=Dog&category_id='.$this->product['category_id'])
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $id)
            ->assertJsonPath('filters.types.0.name', 'Folding');
        $this->assertSame(['id', 'name', 'size', 'category', 'product_type', 'photo', 'selling_price'],
            array_keys($response->json('data.0')));
        foreach (['sort_by=quantity', 'stock_status=in_stock', 'is_active=0'] as $filter) {
            $this->getJson('/api/catalog?'.$filter)->assertForbidden();
        }
        $this->postJson('/api/products', $this->product)->assertUnauthorized();
    }

    public function test_catalog_and_product_rules(): void
    {
        $id = $this->product();
        $this->postJson('/api/products', $this->product)->assertUnprocessable();
        $other = $this->postJson('/api/categories', ['name' => 'Food'])->json('category.id');
        $this->postJson('/api/products', ['sku' => 'M2', 'category_id' => $other] + $this->product)
            ->assertJsonValidationErrors('product_type_id');
        $this->putJson("/api/products/$id", ['quantity' => 1])->assertUnprocessable();
        $this->putJson("/api/products/$id", ['size' => 'L'])->assertOk();
        $client = User::factory()->create(['role' => 'client']);
        $this->actingAs($client, 'sanctum');
        foreach (['/api/products?search=Dog', "/api/products/$id"] as $url) {
            $response = $this->getJson($url)->assertOk();
            $row = $response->json('data.0') ?? $response->json('data');
            $this->assertSame(['id', 'name', 'size', 'category', 'product_type', 'photo', 'selling_price'], array_keys($row));
        }
        foreach (['products?sort_by=quantity', 'products?stock_status=in_stock', 'stock/transactions', 'dashboard', 'reports/sales', 'users', 'sales'] as $url) {
            $this->getJson('/api/'.$url)->assertForbidden();
        }
        $this->actingAs($this->admin, 'sanctum')->putJson("/api/products/$id", ['is_active' => false])->assertOk();
        $this->actingAs($client, 'sanctum')->getJson("/api/products/$id")->assertNotFound();
        $this->actingAs($this->admin, 'sanctum')->deleteJson("/api/products/$id")->assertSuccessful();
        $this->assertSoftDeleted('products', ['id' => $id]);
    }

    public function test_inventory_and_invoice_are_atomic_and_private(): void
    {
        $a = $this->product();
        $b = $this->product('M2');
        $one = ['product_id' => $a, 'quantity' => 2];
        $two = ['product_id' => $b, 'quantity' => 1];
        $this->postJson('/api/stock/in', $one)->assertCreated();
        $this->postJson('/api/stock/out', ['quantity' => 3] + $one)->assertUnprocessable();
        $this->deleteJson("/api/products/$a")->assertConflict();
        $this->putJson("/api/products/$a", ['is_active' => false])->assertConflict();
        $this->postJson('/api/sales', ['items' => [$one, $two]])->assertUnprocessable();
        $this->assertDatabaseHas('products', ['id' => $a, 'quantity' => 2]);
        $this->assertDatabaseCount('sales', 0);
        $this->postJson('/api/stock/in', $two)->assertCreated();
        $manager = User::factory()->create(['role' => 'desk_manager']);
        $this->putJson("/api/users/$manager->id/permissions", ['permissions' => ['manage_stock' => false]])->assertOk();
        $this->actingAs($manager, 'sanctum')->postJson('/api/stock/out', $one)->assertForbidden();
        $sale = $this->postJson('/api/sales', ['items' => [$one, $two]])->assertCreated()
            ->assertJsonPath('data.total_amount', '31.05')->assertJsonMissingPath('data.total_cost')
            ->assertJsonMissingPath('data.items.0.product.landed_cost')->assertJsonMissingPath('data.items.0.profit')
            ->json('data.id');
        $this->assertDatabaseCount('stock_transactions', 4);
        $this->assertDatabaseHas('products', ['id' => $a, 'quantity' => 0]);
        $this->getJson('/api/reports/sales')->assertOk()->assertJsonPath('summary.total_sales', 1);
        $this->getJson('/api/reports/top-products')->assertOk()->assertJsonCount(2, 'products');
        $this->getJson('/api/dashboard')->assertOk()->assertJsonMissingPath('inventory');
        $this->actingAs(User::factory()->create(['role' => 'desk_manager']), 'sanctum');
        $this->getJson("/api/sales/$sale")->assertNotFound();
        $this->getJson('/api/sales')->assertJsonCount(0, 'data');
        $this->getJson('/api/reports/sales')->assertJsonPath('summary.total_sales', 0);
        $this->actingAs($this->admin, 'sanctum');
        $this->getJson("/api/sales/$sale")->assertJsonPath('data.total_profit', '9.75');
        $this->getJson('/api/reports/inventory')->assertOk();
        $this->getJson('/api/stock/low-stock')->assertJsonCount(2, 'data');
        $this->getJson("/api/products/$a/stock-history")->assertJsonCount(2, 'data');
    }

    public function test_settings_photos_and_manual_movements(): void
    {
        $this->postJson('/api/categories', ['name' => 'cAgEs'])->assertUnprocessable();
        $this->deleteJson('/api/categories/'.$this->product['category_id'])->assertConflict();
        $this->putJson('/api/settings', ['low_stock_alert' => 12])->assertOk();
        $id = $this->product();
        $this->getJson("/api/products/$id")->assertJsonPath('data.low_stock_alert', 12);
        $this->putJson('/api/settings', ['low_stock_alert' => 3])->assertOk();
        $this->getJson("/api/products/$id")->assertJsonPath('data.low_stock_alert', 12);
        Storage::fake('public');
        $photo = UploadedFile::fake()->createWithContent('example.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR5kAAAAASUVORK5CYII='));
        $this->postJson("/api/products/$id/photo", ['photo' => $photo])->assertOk()->assertJsonStructure(['data' => ['photo']]);
        $item = ['product_id' => $id, 'quantity' => 3];
        $this->postJson('/api/stock/in', $item)->assertCreated();
        $this->postJson('/api/stock/out', $item)->assertCreated()->assertJsonPath('data.new_quantity', 0);
        $this->assertDatabaseCount('sales', 0);
        $this->actingAs(User::factory()->create(['role' => 'desk_manager']), 'sanctum');
        $this->getJson('/api/settings')->assertForbidden();
        $this->postJson('/api/products', ['sku' => 'Z'] + $this->product)->assertForbidden();
    }

    public function test_phnom_penh_midnight_and_price_snapshots(): void
    {
        $this->travelTo(Carbon::parse('2026-12-25 17:30:00', 'UTC'));
        $id = $this->product();
        $line = ['product_id' => $id, 'quantity' => 1];
        $this->postJson('/api/stock/in', $line)->assertCreated();
        $sale = $this->postJson('/api/sales', ['items' => [$line]])->assertCreated()->json('data.id');
        $this->putJson("/api/products/$id", ['selling_price' => '11.11', 'landed_cost' => '8.50'])->assertOk();
        $this->getJson("/api/sales/$sale")->assertJsonPath('data.items.0.unit_price', '10.35')
            ->assertJsonPath('data.items.0.unit_cost', '7.10')->assertJsonPath('data.total_profit', '3.25');
        $range = '?date_from=2026-12-26&date_to=2026-12-26';
        $this->getJson('/api/stock/transactions'.$range)->assertJsonCount(2, 'data');
        $this->getJson('/api/sales'.$range)->assertJsonCount(1, 'data');
        $this->getJson('/api/reports/sales'.$range)->assertJsonPath('report.0.period', '2026-12-26');
        $this->getJson('/api/sales?date_to=2026-12-25')->assertJsonCount(0, 'data');
    }

    public function test_user_administration(): void
    {
        $password = Str::random(24);
        $id = $this->postJson('/api/users', ['role' => 'desk_manager', 'name' => 'Test', 'email' => 'staff@example.test',
            'password' => $password])->assertCreated()->json('user.id');
        $this->putJson("/api/users/$id", ['name' => 'Updated'])->assertOk();
        $this->patchJson("/api/users/$id/password", ['password' => $password, 'password_confirmation' => $password])->assertOk();
        $this->putJson("/api/users/$id/permissions", ['permissions' => ['manage_users' => true, 'create_sales' => false]])->assertOk();
        $this->actingAs(User::findOrFail($id), 'sanctum');
        $this->getJson('/api/users')->assertForbidden();
        $this->getJson('/api/sales')->assertForbidden();
    }
}
