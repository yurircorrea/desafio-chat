<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use OpenApi\Annotations as OA;

/**
     * Classe controladora de conversas.
     */
class ConversationController extends Controller
{
    
    public function getConversations(Request $request){
        $my_id = (int) auth()->id();

        $cacheKey = 'recent_chats_user_' . $my_id;

        $chats = Cache::remember($cacheKey, 3600, function() use ($my_id) {
            
            $users = User::where('id', '!=', $my_id)->get();

            return $users->map(function($user) use ($my_id) {
                $contact_id = (int) $user->id;

                $lastMsg = Message::where(function ($q) use ($my_id, $contact_id) {
                    $q->where('sender_id', $my_id)->where('receiver_id', $contact_id);
                })->orWhere(function ($q) use ($my_id, $contact_id) {
                    $q->where('sender_id', $contact_id)->where('receiver_id', $my_id);
                })->orderBy('created_at', 'desc')->first();

                if (!$lastMsg) return null;

                $unreadCount = Message::where('sender_id', $contact_id)
                                                  ->where('receiver_id', $my_id)
                                                  ->where('is_read', false)
                                                  ->count();

                $user->latest_message = $lastMsg->content;
                $user->last_activity = $lastMsg->created_at; 
                $user->unread_count = $unreadCount;

                return $user;
            })->filter()->sortByDesc('last_activity')->values();
            
        });

        return response()->json($chats);
    }
    
}