<?php

namespace Tests\Unit;

use App\Services\ElasticsearchService;
use Elastic\Elasticsearch\Client;
use PHPUnit\Framework\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;

class ElasticsearchServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    /**
     * Testa se a indexação monta os parâmetros corretamente e envia para o Client.
     */
    public function test_it_can_index_a_message()
    {
        $message = (object) [
            'id' => 99,
            'content' => 'Mensagem para o Elastic',
            'sender_id' => 1,
            'receiver_id' => 2,
            'created_at' => now()
        ];

        $clientMock = Mockery::mock();
        $clientMock->shouldReceive('index')
                   ->once()
                   ->with(Mockery::on(function ($params) {
                       return $params['index'] === 'chat_messages' &&
                              $params['id'] === '99' &&
                              $params['body']['content'] === 'Mensagem para o Elastic' &&
                              $params['body']['sender_id'] === 1;
                   }))
                   ->andReturn(['result' => 'created']);

        $service = new ElasticsearchService($clientMock);
        $result = $service->indexMessage($message);

        $this->assertIsArray($result);
        $this->assertEquals('created', $result['result']);
    }

    /**
     * Testa se a busca processa o retorno e extrai o '_source'.
     */
    public function test_it_can_search_messages_and_extract_sources()
    {
        $responseMock = Mockery::mock();
        $responseMock->shouldReceive('asArray')->once()->andReturn([
            'hits' => [
                'hits' => [
                    ['_source' => ['content' => 'Resultado 1']],
                    ['_source' => ['content' => 'Resultado 2']]
                ]
            ]
        ]);

        $clientMock = Mockery::mock();
        $clientMock->shouldReceive('search')
                   ->once()
                   ->andReturn($responseMock);

        $service = new ElasticsearchService($clientMock);
        
        $results = $service->searchMessages('Resultado', 1);

        $this->assertCount(2, $results);
        $this->assertEquals('Resultado 1', $results[0]['content']);
    }

    /**
     * Testa se o catch bloqueia a quebra do sistema quando o Elastic cai.
     */
    public function test_it_returns_empty_array_when_elasticsearch_throws_exception()
    {
        $clientMock = Mockery::mock();
        $clientMock->shouldReceive('search')
                   ->once()
                   ->andThrow(new \Exception('Connection refused'));

        $service = new ElasticsearchService($clientMock);
        
        $results = $service->searchMessages('Qualquer coisa', 1);

        $this->assertIsArray($results);
        $this->assertEmpty($results);
    }
}