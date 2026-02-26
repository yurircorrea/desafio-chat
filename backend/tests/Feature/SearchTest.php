<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ElasticsearchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Passport\Passport;
use Tests\TestCase;
use Mockery;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa a regra de negócio: Bloqueia buscas com menos de 3 caracteres.
     */
    public function test_search_returns_empty_when_query_is_too_short()
    {
        $user = User::factory()->create();
        Passport::actingAs($user);

        $response = $this->getJson('/api/search?q=ab');

        $response->assertStatus(200)
                 ->assertExactJson([
                     'users' => [],
                     'messages' => []
                 ]);
    }

    /**
     * Testa a busca de usuários no banco e o Mock do Elasticsearch.
     */
    public function test_search_returns_users_and_mocks_elastic()
    {
        $user = User::factory()->create();
        Passport::actingAs($user);

        User::factory()->create([
            'name' => 'Yuri Reis',
            'email' => 'yurireisc@gmail.com'
        ]);


        $elasticMock = Mockery::mock(ElasticsearchService::class);
        $elasticMock->shouldReceive('searchMessages')
                    ->once()
                    ->with('yuri', $user->id)
                    ->andReturn([
                        ['id' => 99, 'content' => 'Mensagem do Yuri no Elastic']
                    ]);

        $this->app->instance(ElasticsearchService::class, $elasticMock);

        $response = $this->getJson('/api/search?q=yuri');

        $response->assertStatus(200)
                 ->assertJsonCount(1, 'users')
                 ->assertJsonFragment(['name' => 'Yuri Reis'])
                 ->assertJsonCount(1, 'messages')
                 ->assertJsonFragment(['content' => 'Mensagem do Yuri no Elastic']);
    }
}