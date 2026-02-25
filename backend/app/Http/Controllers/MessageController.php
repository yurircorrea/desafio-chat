<?php

namespace App\Http\Controllers;


use Illuminate\Http\Request;
use App\Models\Message;
use App\Models\Mesage;
use App\Events\MessageSent;
use App\Events\MessageRead;
use App\Services\ElasticsearchService;
use Illuminate\Support\Facades\Cache;

/**
     * Classe controladora de Mensagens.
     */
class MessageController extends Controller
{
    /**
     * Envia uma nova mensagem e salva no banco não relacioal (MongoDB)..
     * Realiza broadcast da mensagem para o destinatário.
     */
    public function sendMessage(Request $request, ElasticsearchService $elasticService)
    {
        $message = Message::create([
            'sender_id' => auth()->id(),
            'receiver_id' => $request->receiver_id,
            'content' => $request->content,
            'is_read' => false,
        ]);

        $message = Message::find($message->id);

        //Indexa no ElasticSearch
        app(ElasticSearchService::class)->indexMessage($message);
    
        //Invalidação do cache das conversas recentes
        Cache::forget('recent_chats_user_' . auth()->id());
        Cache::forget('recent_chats_user_' . $request->receiver_id);


        try {
            broadcast(new MessageSent($message))->toOthers();
        } catch (\Throwable $e) {
            error_log('Reverb offline ou inacessível: ' . $e->getMessage());
        }

        return response()->json([
            'id'          => $message->id,
            'sender_id'   => $message->sender_id,
            'receiver_id' => $message->receiver_id,
            'content'     => $message->content,
            'is_read'     => $message->is_read,
            'created_at'  => $message->created_at,
        ], 201);
    }

    /**
     * Busca mensagens, usando o ElasticSearch.
     */
    public function search(Request $request, ElasticsearchService $elasticService)
    {
        $request->validate(['q' => 'required|string|min:3']);

        $results = $elasticService->searchMessages($request->q, $request->user()->id);

        return response()->json(['data' => $results]);
    }

    /**
     * Recupera o histórico de conversas com paginação.
     * Garante a ordem cronológica (mais recentes aparecem ao final do chat).
     */
    public function getHistory(Request $request, $contactId)
    {
        $my_id = (int) auth()->id();
        $contactId = (int) $contactId;

        $messages = Message::where(function ($query) use ($my_id, $contactId) {
            $query->where('sender_id', $my_id)
                  ->where('receiver_id', $contactId);
        })->orWhere(function ($query) use ($my_id, $contactId) {
            $query->where('sender_id', $contactId)
                  ->where('receiver_id', $my_id);
        })
        ->orderBy('created_at', 'desc')
        ->paginate(20);

        return response()->json($messages);
    }    

    /**
     * Marca todas as mensagens não lidas de uma conversa como lida toda vez que a conversa é aberta
     * Avisa ao remetente que as mensagens foram lidas
     */
    public function markAsRead($sender_id)
    {
        $my_id = (int) auth()->id();
        $sender_id = (int) $sender_id;

        Message::where('sender_id', $sender_id)
            ->where('receiver_id', $my_id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        Cache::forget('recent_chats_user_' . $my_id);

        broadcast(new MessageRead($my_id, $sender_id))->toOthers();

        return response()->json(['status' => 'success']);
    }
}