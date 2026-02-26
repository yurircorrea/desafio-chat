<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;
use Laravel\Passport\Passport; 

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa se o usuário consegue iniciar o processo de ativar 2FA.
     */
    public function test_user_can_request_2fa_enable()
    {
        $user = User::factory()->create(['two_factor_secret' => null]);

        Passport::actingAs($user);
        $response = $this->postJson('/api/2fa/enable');

        $response->assertStatus(200)
                 ->assertJsonStructure(['message', 'secret', 'qr_code_url']);

        $this->assertNotNull($user->fresh()->two_factor_secret);
    }

    /**
     * Testa a confirmação da ativação com um código válido.
     */
    public function test_user_can_confirm_2fa_with_valid_code()
    {
        $google2fa = new Google2FA();
        $secret = $google2fa->generateSecretKey();
        
        $user = User::factory()->create([
            'two_factor_secret' => $secret,
            'two_factor_enabled' => false
        ]);

        $validCode = $google2fa->getCurrentOtp($secret);

        Passport::actingAs($user);
        $response = $this->postJson('/api/2fa/confirm', [
            'code' => $validCode
        ]);

        $response->assertStatus(200)
                 ->assertJson(['message' => 'Autenticação em 2 Fatores ativada com sucesso!']);

        $this->assertTrue((bool) $user->fresh()->two_factor_enabled);
    }

    /**
     * Testa a falha ao tentar ativar com código inválido.
     */
    public function test_user_cannot_confirm_2fa_with_invalid_code()
    {
        $google2fa = new Google2FA();
        $user = User::factory()->create([
            'two_factor_secret' => $google2fa->generateSecretKey(),
            'two_factor_enabled' => false
        ]);

        Passport::actingAs($user);
        $response = $this->postJson('/api/2fa/confirm', [
            'code' => '000000' 
        ]);

        $response->assertStatus(400);
        $this->assertFalse((bool) $user->fresh()->two_factor_enabled);
    }

    /**
     * Testa desativar o 2FA.
     */
    public function test_user_can_disable_2fa()
    {
        $google2fa = new Google2FA();
        $user = User::factory()->create([
            'two_factor_enabled' => true,
            'two_factor_secret' => $google2fa->generateSecretKey()
        ]);

        Passport::actingAs($user);
        $response = $this->postJson('/api/2fa/disable');

        $response->assertStatus(200);
        
        $user->refresh();
        $this->assertFalse((bool) $user->two_factor_enabled);
        $this->assertNull($user->two_factor_secret);
    }
}