<?php

namespace App\Policies;

use App\Models\Clip;
use App\Models\User;

class ClipPolicy
{
    public function view(User $user, Clip $clip): bool
    {
        return $user->id === $clip->user_id || ($clip->project && $user->id === $clip->project->user_id) || $user->isAdmin();
    }

    public function update(User $user, Clip $clip): bool
    {
        return $user->id === $clip->user_id || ($clip->project && $user->id === $clip->project->user_id) || $user->isAdmin();
    }

    public function delete(User $user, Clip $clip): bool
    {
        return $user->id === $clip->user_id || ($clip->project && $user->id === $clip->project->user_id) || $user->isAdmin();
    }
}
