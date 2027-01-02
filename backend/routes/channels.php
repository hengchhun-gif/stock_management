<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('dashboard', fn (User $user) => $user->isAdmin() || $user->isDeskManager());
