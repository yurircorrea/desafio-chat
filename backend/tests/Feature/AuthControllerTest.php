<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AuthControllerTest extends TestCase
{
    use DatabaseTransactions; 

    /**
     * Testa o Registo de um novo usuário.
     */
    public function test_user_can_register_and_receive_token(): void
    {
        $payload = [
            'name' => 'Usuário de Teste',
            'email' => 'teste@teste.com',
            'password' => 'SenhaForte123!',
            'password_confirmation' => 'SenhaForte123!'
        ];

        $response = $this->postJson('/api/register', $payload);

        $response->assertStatus(201)
                 ->assertJsonStructure([
                     'message',
                     'user' => ['id', 'name', 'email'],
                     'token'
                 ]);

        $this->assertDatabaseHas('users', [
            'email' => 'teste@teste.com'
        ]);
    }

    /**
     * Testa a proteção contra logins inválidos.
     */
    public function test_user_cannot_login_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'admin@teste.com',
            'password' => bcrypt('senhaCorreta123')
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'admin@teste.com',
            'password' => 'senhaERRADA'
        ]);

        $response->assertStatus(401);
    }
}