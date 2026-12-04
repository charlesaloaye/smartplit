<?php

namespace App\Policies;

use App\Models\Split;
use App\Models\User;

class SplitPolicy
{
    public function view(User $user, Split $split): bool
    {
        return $user->id === $split->user_id || $user->isAdmin();
    }

    public function delete(User $user, Split $split): bool
    {
        return $user->id === $split->user_id || $user->isAdmin();
    }
}
