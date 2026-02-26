<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa o erro de validação no registro.
     */
    public function test_user_cannot_register_with_invalid_data()
    {
        $response = $this->postJson('/api/register', []);

        $response->assertStatus(422)
                 ->assertJsonStructure(['errors'])
                 ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    /**
     * Testa o bloqueio de login com senha errada ou usuário inexistente.
     */
    public function test_user_cannot_login_with_invalid_credentials()
    {
        $user = User::factory()->create([
            'password' => Hash::make('SenhaCerta123')
        ]);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'SenhaErrada123'
        ]);

        $response->assertStatus(401)
                 ->assertJson(['message' => 'Credenciais inválidas']);
    }

    /**
     * Testa a trava de segurança quando o usuário tem 2FA.
     */
    public function test_login_with_2fa_returns_user_but_no_token()
    {
        $user = User::factory()->create([
            'password' => Hash::make('SenhaCerta123'),
            'two_factor_enabled' => true,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'SenhaCerta123'
        ]);

        $response->assertStatus(200)
                 ->assertJsonStructure(['user'])
                 ->assertJsonMissing(['token']);
    }
}