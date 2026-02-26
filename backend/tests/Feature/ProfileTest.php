<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Illuminate\Support\Facades\Hash;
use Laravel\Passport\Passport; 


class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_update_profile()
    {
        $user = User::factory()->create();

        Passport::actingAs($user);

        $response = $this->putJson('/api/user', [
            'name' => 'Novo Nome',
            'email' => 'novo@email.com',
            'theme' => 'dark'
        ]);

        $response->assertStatus(200);
        
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Novo Nome',
            'email' => 'novo@email.com',
            'theme' => 'dark'
        ]);
    }

    public function test_user_can_delete_account()
    {
        $user = User::factory()->create();

        Passport::actingAs($user);

        $response = $this->deleteJson('/api/user');

        $response->assertStatus(200);
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }
}