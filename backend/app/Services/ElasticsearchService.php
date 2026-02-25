<?php

namespace App\Services;

use Elastic\Elasticsearch\ClientBuilder;
use Elastic\Elasticsearch\Client;

 /**
     * Serviço para busca via ElasticSearch
     */
class ElasticsearchService
{
    protected Client $client;

    public function __construct()
    {
        $this->client = ClientBuilder::create()
            ->setHosts([env('ELASTICSEARCH_HOST', 'elasticsearch:9200')])
            ->build();
    }

    /**
     * Indexa uma nova mensagem no motor de busca.
     */
    public function indexMessage($message)
    {
        $params = [
            'index' => 'chat_messages',
            'id'    => (string) $message->_id,
            'refresh' => true,
            'body'  => [
                'sender_id'   => (int) $message->sender_id,
                'receiver_id' => (int) $message->receiver_id,
                'content'     => $message->content,
                'created_at'  => $message->created_at->toIso8601String()
            ]
        ];

        return $this->client->index($params);
    }

    /**
     * Busca mensagens pelo conteúdo textual.
     */
    public function searchMessages(string $query, int $userId)
    {
        $params = [
            'index' => 'chat_messages',
            'body'  => [
                'query' => [
                    'bool' => [
                        // O 'must' é para a busca textual (com score de relevância).
                        'must' => [
                            ['match' => ['content' => $query]]
                        ],
                        // O 'filter' é para correspondências exatas (sim/não) e é mais performático.
                        'filter' => [
                            ['bool' => [
                                'should' => [
                                    ['term' => ['sender_id' => $userId]],
                                    ['term' => ['receiver_id' => $userId]]
                                ]
                            ]]
                        ]
                    ]
                ]
            ]
        ];

        try {
            $response = $this->client->search($params);
            $body = $response->asArray();
            
            $hits = $response['hits']['hits'] ?? [];
            return array_column($hits, '_source');
        } catch (\Exception $e) {
            return [];
        }
    }
}