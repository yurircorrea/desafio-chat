<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Message;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithoutMiddleware;
use Illuminate\Support\Facades\Event; 
use Tests\TestCase;
use Laravel\Passport\Passport;  
use Mockery;
use App\Events\MessageRead;
use App\Events\MessageSent;


class ChatTest extends TestCase
{
    use RefreshDatabase;
    
    use WithoutMiddleware; 

    /**
     * Testa o envio de mensagem e o disparo do Websocket.
     */
    public function test_user_can_send_message()
    {
        // 1. A MÁGICA DO DEBUG: Isso vai forçar o terminal a mostrar a verdadeira causa do erro!
        $this->withoutExceptionHandling();

        Event::fake([\App\Events\MessageSent::class]);

        $elasticMock = \Mockery::mock(\App\Services\ElasticsearchService::class);
        $elasticMock->shouldReceive('indexMessage')->once();
        $this->app->instance(\App\Services\ElasticsearchService::class, $elasticMock);

        $sender = User::factory()->create();
        $receiver = User::factory()->create();

        // 2. Adeus Passport, usamos a autenticação nativa em memória do Laravel
        $response = $this->actingAs($sender)->postJson('/api/messages', [
            'receiver_id' => $receiver->id,
            'content' => 'Olá, teste de mensagem!'
        ]);

        $response->assertStatus(201);
    }

    /**
     * Testa a busca de mensagens via ElasticSearch.
     */
    public function test_user_can_search_messages_via_elastic()
    {
        $user = User::factory()->create();

        // Criamos o Mock
        $elasticMock = \Mockery::mock(\App\Services\ElasticsearchService::class);
        $elasticMock->shouldReceive('searchMessages')
                    ->once()
                    ->with('ola', $user->id)
                    ->andReturn([
                        ['id' => 99, 'content' => 'ola'] 
                    ]);
        
        $this->app->instance(\App\Services\ElasticsearchService::class, $elasticMock);

        $response = $this->actingAs($user)->getJson('/api/search?q=ola');

        $response->assertStatus(200)
                 ->assertJsonFragment([
                     'content' => 'ola' 
                 ]);
    }

    /**
     * Testa a recuperação de histórico de conversa paginado.
     */
    public function test_user_can_get_chat_history()
    {
        $user = User::factory()->create();
        $contact = User::factory()->create();

        Message::create([
            'sender_id' => $user->id,
            'receiver_id' => $contact->id,
            'content' => 'Oi!',
            'is_read' => true
        ]);

        $response = $this->actingAs($user)->getJson("/api/messages/{$contact->id}");

        $response->assertStatus(200)
                 ->assertJsonStructure(['data', 'current_page', 'last_page'])
                 ->assertJsonFragment(['content' => 'Oi!']);
    }

    /**
     * Testa a marcação de mensagens como lidas e o evento de "Visualizado".
     */
    public function test_user_can_mark_messages_as_read()
    {
        Event::fake([MessageRead::class]);

        $myUser = User::factory()->create();
        $sender = User::factory()->create();

        Message::create([
            'sender_id' => $sender->id,
            'receiver_id' => $myUser->id,
            'content' => 'Você precisa ler isso',
            'is_read' => false
        ]);

        $response = $this->actingAs($myUser)->postJson("/api/messages/read/{$sender->id}");

        $response->assertStatus(200)
                 ->assertJson(['status' => 'success']);

        Event::assertDispatched(MessageRead::class);
    }

    /**
     * Testa a listagem de conversas recentes (Filtro, Ordenação, Contagem e Cache).
     */
    public function test_user_can_list_recent_conversations_with_correct_sorting_and_cache()
    {
        $this->withoutExceptionHandling(); 

        $user = User::factory()->create();
        
        $contact1 = User::factory()->create(['name' => 'João (Mais Antigo)']);
        $contact2 = User::factory()->create(['name' => 'Maria (Mais Recente)']);
        $contactFantasma = User::factory()->create(['name' => 'Contato Sem Mensagem']);

        Message::create([
            'sender_id' => $contact1->id,
            'receiver_id' => $user->id,
            'content' => 'Oi sumido!',
            'is_read' => false,
            'created_at' => now()->subMinutes(10)
        ]);

        Message::create([
            'sender_id' => $user->id,
            'receiver_id' => $contact2->id,
            'content' => 'Tudo bem?',
            'is_read' => true,
            'created_at' => now()->subMinutes(2)
        ]);

        \Illuminate\Support\Facades\Cache::forget('recent_chats_user_' . $user->id);

        $response = $this->actingAs($user)->getJson('/api/conversations');

        $response->assertStatus(200)
                 ->assertJsonCount(2)
                 ->assertJsonFragment([
                     'name' => 'Maria (Mais Recente)',
                     'latest_message' => 'Tudo bem?',
                     'unread_count' => 0
                 ])
                 ->assertJsonFragment([
                     'name' => 'João (Mais Antigo)',
                     'latest_message' => 'Oi sumido!',
                     'unread_count' => 1 
                 ]);

        $this->assertEquals('Maria (Mais Recente)', $response->json()[0]['name']);
        $this->assertEquals('João (Mais Antigo)', $response->json()[1]['name']);

        $this->assertTrue(\Illuminate\Support\Facades\Cache::has('recent_chats_user_' . $user->id));
    }
}