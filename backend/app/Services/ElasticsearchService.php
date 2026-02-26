<?php

namespace App\Services;

use Elastic\Elasticsearch\ClientBuilder;
use Elastic\Elasticsearch\Client;

 /**
     * Serviço para busca via ElasticSearch
     */
class ElasticsearchService
{
    protected $client; 

    public function __construct($client = null)
    {
        $this->client = $client ?? ClientBuilder::create()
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
            'id' => (string) ($message->id ?? $message->_id), 
            'body' => [
                'content' => $message->content, 
                
                'sender_id' => (int) $message->sender_id,
                'receiver_id' => (int) $message->receiver_id,
                
                'created_at'  => $message->created_at->toIso8601String(), 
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
                        'must' => [
                            [
                                'wildcard' => [
                                    'content' => '*' . $query . '*'
                                ]
                            ]
                        ],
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
            
            $hits = $body['hits']['hits'] ?? []; 
            return array_column($hits, '_source');
        } catch (\Exception $e) {
            return [];
        }
    }
}