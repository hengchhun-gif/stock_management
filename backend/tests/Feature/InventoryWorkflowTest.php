<?php

namespace Tests\Feature;

use App\Mail\OrderReceipt;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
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

    public function test_dashboard_subscription_is_staff_only(): void
    {
        config(['broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.key' => 'test',
            'broadcasting.connections.reverb.secret' => 'test',
            'broadcasting.connections.reverb.app_id' => 'test']);
        // PHPUnit boots with the null broadcaster. Register channels on the test driver.
        require base_path('routes/channels.php');
        $channel = ['socket_id' => '123.456', 'channel_name' => 'private-dashboard'];
        $this->postJson('/api/broadcasting/auth', $channel)->assertOk()->assertJsonStructure(['auth']);
        $this->actingAs(User::factory()->create(['role' => 'desk_manager']), 'sanctum');
        $this->postJson('/api/broadcasting/auth', $channel)->assertOk()->assertJsonStructure(['auth']);
        $this->actingAs(User::factory()->create(['role' => 'client']), 'sanctum');
        $this->postJson('/api/broadcasting/auth', $channel)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/broadcasting/auth', $channel)->assertUnauthorized();
    }

    public function test_dashboard_notification_follows_successful_writes_only(): void
    {
        $event = \App\Events\DashboardUpdated::class;
        \Illuminate\Support\Facades\Event::fake([$event]);
        $id = $this->product();
        $this->postJson('/api/stock/out', ['product_id' => $id, 'quantity' => 1])->assertUnprocessable();
        $this->getJson('/api/dashboard')->assertOk();
        \Illuminate\Support\Facades\Event::assertDispatchedTimes($event, 1);
        $this->postJson('/api/stock/in', ['product_id' => $id, 'quantity' => 1])->assertSuccessful();
        \Illuminate\Support\Facades\Event::assertDispatchedTimes($event, 2);
    }

    public function test_initial_stock_is_recorded_only_on_creation(): void
    {
        foreach ([-1, 1.5, 1000001] as $invalid) {
            $this->postJson('/api/products', $this->product + ['initial_stock' => $invalid])
                ->assertJsonValidationErrors('initial_stock');
        }
        $this->postJson('/api/products', $this->product + ['initial_stock' => 5, 'is_active' => false])
            ->assertJsonValidationErrors('initial_stock');
        $id = $this->postJson('/api/products', $this->product + ['initial_stock' => '10'])
            ->assertCreated()->assertJsonPath('data.quantity', 10)->json('data.id');
        $this->assertDatabaseHas('stock_transactions', [
            'product_id' => $id, 'user_id' => $this->admin->id, 'type' => 'IN',
            'quantity' => 10, 'previous_quantity' => 0, 'new_quantity' => 10,
        ]);
        $this->putJson("/api/products/$id", ['initial_stock' => 3])->assertJsonValidationErrors('initial_stock');
    }

    public function test_initial_stock_requires_stock_permission(): void
    {
        $manager = User::factory()->create(['role' => 'desk_manager']);
        $this->putJson("/api/users/$manager->id/permissions", ['permissions' => [
            'manage_products' => true, 'view_landed_cost' => true,
            'change_selling_price' => true, 'manage_stock' => false,
        ]])->assertOk();
        $this->actingAs($manager, 'sanctum');
        $this->postJson('/api/products', $this->product + ['initial_stock' => 5])->assertForbidden();
        $id = $this->product();
        $this->assertDatabaseMissing('stock_transactions', ['product_id' => $id]);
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

    public function test_private_profile_updates(): void
    {
        Storage::fake('local');
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/me')->assertUnauthorized();
        $this->getJson('/api/me/photo')->assertUnauthorized();
        $this->patchJson('/api/me/password')->assertUnauthorized();
        $password = Str::random(24);
        $client = User::factory()->create(['role' => 'client', 'password' => $password]);
        $this->actingAs($client, 'sanctum');
        $data = ['name' => 'Updated', 'email' => 'new@example.test'];
        $this->postJson('/api/me', $data)->assertJsonValidationErrors('current_password');
        $data['current_password'] = $password;
        $this->postJson('/api/me', ['role' => 'admin', 'permissions' => ['manage_users' => true],
            'id' => $this->admin->id] + $data)->assertJsonValidationErrors(['role', 'permissions', 'id']);
        $this->postJson('/api/me', ['email' => $this->admin->email] + $data)->assertJsonValidationErrors('email');
        $this->postJson('/api/me', ['photo' => UploadedFile::fake()->create('file.txt')] + $data)
            ->assertJsonValidationErrors('photo');
        $photo = UploadedFile::fake()->createWithContent('avatar.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR5kAAAAASUVORK5CYII='));
        $this->postJson('/api/me', ['photo' => $photo] + $data)->assertOk()
            ->assertJsonPath('user.role', 'client')->assertJsonPath('user.name', 'Updated')
            ->assertJsonMissingPath('user.password');
        $this->assertSame($data['email'], $client->fresh()->email);
        $this->getJson('/api/me/photo')->assertOk();
        foreach ([$this->admin, User::factory()->create(['role' => 'desk_manager'])] as $user) {
            $this->actingAs($user, 'sanctum');
            $this->getJson('/api/me/photo')->assertNotFound();
            $this->postJson('/api/me', ['email' => $user->email, 'name' => 'Updated'])->assertOk();
        }
    }

    public function test_password_change_preserves_only_current_token(): void
    {
        $old = Str::random(24);
        $new = Str::random(24);
        $user = User::factory()->create(['role' => 'client', 'password' => $old]);
        $user->createToken('other');
        $current = $user->createToken('current');
        $this->app['auth']->forgetGuards();
        $this->withToken($current->plainTextToken);
        $data = ['current_password' => $old, 'password' => $new, 'password_confirmation' => $new];
        $this->patchJson('/api/me/password', ['current_password' => 'wrong'] + $data)
            ->assertJsonValidationErrors('current_password');
        $this->patchJson('/api/me/password', ['password_confirmation' => 'wrong'] + $data)
            ->assertJsonValidationErrors('password');
        $this->patchJson('/api/me/password', $data)->assertNoContent();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check($new, $user->fresh()->password));
        $this->assertSame([$current->accessToken->id], $user->tokens()->pluck('id')->all());
    }

    public function test_store_branding_is_public_but_only_admin_can_edit(): void
    {
        Storage::fake('public');
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR5kAAAAASUVORK5CYII=');
        $this->putJson('/api/settings', ['logo' => UploadedFile::fake()->create('bad.txt')])
            ->assertJsonValidationErrors('logo');
        $this->putJson('/api/settings', [
            'store_name' => 'Pet House', 'store_description' => 'For happy pets',
            'logo' => UploadedFile::fake()->createWithContent('logo.png', $png),
            'cover' => UploadedFile::fake()->createWithContent('cover.png', $png),
        ])->assertOk();
        $before = DB::table('inventory_settings')->where('id', 1)->first();
        Storage::disk('public')->assertExists([$before->logo, $before->cover]);
        $saved = $this->putJson('/api/settings', [
            'logo' => UploadedFile::fake()->createWithContent('new.png', $png),
        ])->assertOk()->json();
        Storage::disk('public')->assertMissing($before->logo);
        Storage::disk('public')->assertExists($before->cover);
        $this->actingAs(User::factory()->create(['role' => 'desk_manager']), 'sanctum');
        $this->putJson('/api/settings', ['store_description' => 'Changed'])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/catalog')->assertOk()->assertJsonPath('store_description', 'For happy pets')
            ->assertJsonPath('logo', $saved['logo'])->assertJsonPath('cover', $saved['cover'])
            ->assertJsonMissingPath('low_stock_alert');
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
        $this->product('M2');
        $client = User::factory()->create(['role' => 'client']);
        $this->actingAs($client, 'sanctum');
        $this->getJson("/api/products?product_id=$id")->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id);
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

    public function test_pending_order_is_private_and_confirmed_exactly_once(): void
    {
        Mail::fake();
        $id = $this->product();
        $data = ['product_id' => $id, 'quantity' => 2, 'unit_price' => '10.35',
            'name' => 'Shopper', 'phone' => '012345678', 'address' => 'Phnom Penh',
            'user_id' => $this->admin->id, 'status' => 'confirmed', 'total' => '0.01'];
        $client = User::factory()->create(['role' => 'client']);
        $this->actingAs($client, 'sanctum');
        $this->postJson('/api/orders', ['unit_price' => '0.01'] + $data)->assertConflict();
        $this->postJson('/api/orders', ['quantity' => 0] + $data)->assertUnprocessable();
        $response = $this->postJson('/api/orders', $data)->assertCreated();
        $order = $response->json('id');
        $response->assertExactJson(['id' => $order, 'status' => 'pending', 'total' => '20.70']);
        $this->assertDatabaseHas('orders', ['id' => $order, 'user_id' => $client->id, 'status' => 'pending']);
        $this->assertDatabaseCount('stock_transactions', 0);
        $this->assertDatabaseCount('sales', 0);
        $confirm = ['status' => 'confirmed'];
        foreach ([$client, User::factory()->create(['role' => 'desk_manager'])] as $user) {
            $this->actingAs($user, 'sanctum')->getJson('/api/orders?status=pending')->assertForbidden();
            $this->patchJson("/api/orders/$order", $confirm)->assertForbidden();
        }
        $this->actingAs($this->admin, 'sanctum');
        $this->getJson('/api/orders?status=pending')->assertOk()->assertJsonPath('data.0.address', 'Phnom Penh');
        $this->patchJson("/api/orders/$order", $confirm)->assertUnprocessable();
        $this->assertDatabaseCount('sales', 0);
        $this->assertDatabaseHas('orders', ['id' => $order, 'status' => 'pending']);
        $this->postJson('/api/stock/in', ['product_id' => $id, 'quantity' => 3])->assertCreated();
        Mail::assertNothingSent();
        $sale = $this->patchJson("/api/orders/$order", $confirm)->assertOk()
            ->assertJsonPath('status', 'confirmed')->json('sale_id');
        $this->patchJson("/api/orders/$order", $confirm)->assertConflict();
        Mail::assertSent(OrderReceipt::class, 1);
        Mail::assertSent(OrderReceipt::class, function (OrderReceipt $mail) use ($client, $sale, $order) {
            $mail->assertSeeInHtml("Order #$order confirmed")
                ->assertSeeInHtml(DB::table('sales')->where('id', $sale)->value('invoice_number'))
                ->assertSeeInHtml('Dog cage')->assertSeeInHtml('Size M')
                ->assertSeeInHtml('2 × $10.35')->assertSeeInHtml('Total USD $20.70')
                ->assertDontSeeInHtml('7.10');

            return $mail->hasTo($client->email);
        });
        $this->assertDatabaseHas('sales', ['id' => $sale, 'total_amount' => '20.70']);
        $this->assertDatabaseCount('sales', 1);
        $this->assertDatabaseCount('stock_transactions', 2);
        $this->assertDatabaseHas('products', ['id' => $id, 'quantity' => 1]);
    }

    public function test_receipt_failure_preserves_confirmed_sale(): void
    {
        $id = $this->product();
        $this->postJson('/api/stock/in', ['product_id' => $id, 'quantity' => 1])->assertCreated();
        $client = User::factory()->create(['role' => 'client']);
        $order = $this->actingAs($client, 'sanctum')->postJson('/api/orders', [
            'product_id' => $id, 'quantity' => 1, 'unit_price' => '10.35',
            'name' => 'Shopper', 'phone' => '012345678', 'address' => 'Phnom Penh',
        ])->assertCreated()->json('id');

        Mail::shouldReceive('to')->once()->with($client->email)->andReturnSelf();
        Mail::shouldReceive('send')->once()->andThrow(new \RuntimeException('Simulated SMTP failure'));
        $sale = $this->actingAs($this->admin, 'sanctum')
            ->patchJson("/api/orders/$order", ['status' => 'confirmed'])
            ->assertOk()->assertJsonPath('status', 'confirmed')->json('sale_id');
        $this->assertDatabaseHas('sales', ['id' => $sale, 'total_amount' => '10.35']);
        $this->assertDatabaseHas('products', ['id' => $id, 'quantity' => 0]);
    }

    public function test_order_price_changes_require_review_and_rejection_preserves_stock(): void
    {
        Mail::fake();
        $id = $this->product();
        $this->postJson('/api/stock/in', ['product_id' => $id, 'quantity' => 4])->assertCreated();
        $this->actingAs(User::factory()->create(['role' => 'client']), 'sanctum');
        $order = $this->postJson('/api/orders', ['product_id' => $id, 'quantity' => 1, 'unit_price' => '10.35',
            'name' => 'Customer', 'phone' => '012345678', 'address' => 'Street 1'])->assertCreated()->json('id');
        $this->assertDatabaseHas('products', ['id' => $id, 'quantity' => 4]);
        $this->actingAs($this->admin, 'sanctum')->putJson("/api/products/$id", ['selling_price' => '20.00'])->assertOk();
        $this->patchJson("/api/orders/$order", ['status' => 'confirmed'])->assertConflict();
        $this->patchJson("/api/orders/$order", ['status' => 'rejected'])->assertOk()->assertJsonPath('status', 'rejected');
        Mail::assertNothingSent();
        $this->assertDatabaseCount('sales', 0);
        $this->assertDatabaseHas('products', ['id' => $id, 'quantity' => 4]);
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
