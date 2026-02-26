<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use App\Services\ElasticsearchService;

/**
     * Classe controladora de busca.
     */
class SearchController extends Controller
{
    /**
     * Busca usuários pelo nome ou email com Caching
     * Busca mensagens via ElasticSearch
     * Exige ao menos 3 caracteres para realizar uma busva.
     */
    public function search(Request $request)
    {
        $query = $request->query('q', '');
        $my_id = auth()->id();

        if (strlen($query) < 3) {
            return response()->json([
                'users' => [], 
                'messages' => []
            ]);
        }

        $cacheKey = 'users_search_' . strtolower($query);

        $users = Cache::remember($cacheKey, 600, function () use ($query) {
            $searchTerm = '%' . strtolower($query) . '%';

            return User::whereRaw('LOWER(name) LIKE ?', [$searchTerm])
                       ->orWhereRaw('LOWER(email) LIKE ?', [$searchTerm])
                       ->select('id', 'name', 'email')
                       ->limit(20)
                       ->get();
        });


        $elasticService = app(ElasticSearchService::class);
        
        $messages = $elasticService->searchMessages($query, $my_id);

        return response()->json([
            'users' => $users,
            'messages' => $messages
        ]);
    }
}