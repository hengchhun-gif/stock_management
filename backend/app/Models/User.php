<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Enums\PermissionType;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    protected $hidden = [
        'profile_photo',
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isDeskManager(): bool
    {
        return $this->role === 'desk_manager';
    }

    public function isClient(): bool
    {
        return $this->role === 'client';
    }

    public function stockTransactions(): HasMany
    {
       return $this->hasMany(StockTransaction::class);
    }

    public function sales(): HasMany
    {
       return $this->hasMany(Sale::class);
    }

    public function permissions(): HasMany
    {
        return $this->hasMany(Permission::class);
    }

    public function hasPermission(
          PermissionType $permission
    ): bool {

    if ($this->isAdmin()) {
        return true;
    }

    if (!$this->isDeskManager()) {
        return false;
    }

    $record = $this->permissions()
        ->where('permission', $permission->value)
        ->first();

    return $record?->allowed
        ?? $permission->defaultAllowed();
}
}
