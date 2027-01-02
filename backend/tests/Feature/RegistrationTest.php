<?php

namespace Tests\Feature;

use App\Mail\RegistrationCode;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use DatabaseTransactions;

    private array $form = [
        'name' => 'Test Shopper', 'phone' => '+85512345678', 'email' => 'shopper123@gmail.com',
        'password' => 'test-only-password', 'password_confirmation' => 'test-only-password',
        'role' => 'admin',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        if (DB::getDriverName() !== 'pgsql' || DB::scalar('select current_database()') !== 'pet_inventory_test_2812') {
            $this->markTestSkipped('Requires isolated PostgreSQL.');
        }
        Mail::fake();
    }

    private function requestCode(): array
    {
        $challenge = $this->postJson('/api/register', $this->form)->assertOk()
            ->assertJsonMissingPath('code')->json('challenge');
        $mail = Mail::sent(RegistrationCode::class)->last();
        $this->assertTrue($mail->hasTo($this->form['email']));
        $this->assertMatchesRegularExpression('/^[0-9]{4}$/', $mail->code);
        $mail->assertSeeInText($mail->code);

        return ['challenge' => $challenge, 'email' => $this->form['email'], 'code' => $mail->code];
    }

    public function test_only_verified_clients_are_created(): void
    {
        $payload = $this->requestCode();
        $this->assertDatabaseMissing('users', ['email' => $payload['email']]);
        $this->postJson('/api/register/verify', $payload + ['role' => 'admin'])->assertOk()
            ->assertJsonPath('user.role', 'client')->assertJsonStructure(['token']);
        $user = User::whereEmail($payload['email'])->firstOrFail();
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame($this->form['phone'], $user->phone);
        $this->postJson('/api/register/verify', $payload)->assertUnprocessable();
        $this->postJson('/api/register', $this->form)->assertJsonValidationErrors('email');
        $this->postJson('/api/login', $this->form)->assertOk();
    }

    public function test_resend_replaces_challenge_and_code_expires(): void
    {
        $old = $this->requestCode();
        $this->postJson('/api/register', $this->form)->assertUnprocessable();
        $this->travel(61)->seconds();
        $new = $this->requestCode();
        $this->postJson('/api/register/verify', $old)->assertUnprocessable();
        $this->travel(301)->seconds();
        $this->postJson('/api/register/verify', $new)->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => $old['email']]);
    }

    public function test_five_incorrect_attempts_invalidate_code(): void
    {
        $payload = $this->requestCode();
        $wrong = $payload['code'] === '0000' ? '1111' : '0000';
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/register/verify', ['code' => $wrong] + $payload)->assertUnprocessable();
        }
        $this->postJson('/api/register/verify', $payload)->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => $payload['email']]);
    }
}
