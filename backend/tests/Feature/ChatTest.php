<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Message; // Assumindo que este model existe
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Laravel\Passport\Passport; 


class ChatTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa o envio de mensagens.
     * Rota inferida: POST /messages
     */
    public function test_user_can_send_message()
    {
        $sender = User::factory()->create();
        $receiver = User::factory()->create();

        Passport::actingAs($sender);

        $response = $this->postJson('/api/messages', [
            'receiver_id' => $receiver->id,
            'content' => 'Olá, teste de mensagem!'
        ]);

        $response->assertStatus(201);
    }

    /**
     * Testa a listagem de conversas recentes.
     * Rota inferida: GET /conversations
     */
    public function test_user_can_list_recent_conversations()
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        Passport::actingAs($user);

        $response = $this->getJson('/api/conversations');

        $response->assertStatus(200);
        // Verifica se retorna uma estrutura de array/lista
        $response->assertJsonStructure([
            '*' => ['id', 'name', 'latest_message', 'unread_count']
        ]);
    }

    /**
     * Testa o histórico de mensagens com um usuário.
     * Rota inferida: GET /messages/{id}
     */
    public function test_user_can_fetch_message_history()
    {
        $user = User::factory()->create();
        $contact = User::factory()->create();

        Passport::actingAs($user);

        $response = $this->getJson("/api/messages/{$contact->id}");

        $response->assertStatus(200)
                 ->assertJsonStructure(['data', 'current_page']); // Assumindo paginação do Laravel
    }

    /**
     * Testa marcar mensagens como lidas.
     * Rota inferida: POST /messages/read/{id}
     */
    public function test_user_can_mark_messages_as_read()
    {
        $user = User::factory()->create();
        $contact = User::factory()->create();

        Passport::actingAs($user);

        $response = $this->postJson("/api/messages/read/{$contact->id}");

        $response->assertStatus(200);
    }
    
    /**
     * Testa a busca de usuários/mensagens.
     * Rota inferida: GET /search?q=...
     */
    /*public function test_search_functionality()
    {
        $user = User::factory()->create();
        $targetUser = User::factory()->create(['name' => 'Alvo do Teste']);

        Passport::actingAs($user);

        $response = $this->getJson('/api/search?q=Alvo');

        $response->assertStatus(200)
                 ->assertJsonFragment(['name' => 'Alvo do Teste']);
    }*/
}
