<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use App\Models\Message;

/**
     * Evento disparado quando uma mensagem é enviada.
     * Obtém o canal correto para disparo no Redis e define o nome de evento.
     */
class MessageSent implements ShouldBroadcast{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $message;

    /**
     * Método construtor
     */
    public function __construct(Message $message)
    {
        $this->message = $message;
    }

    /**
     * Obtendo os canais para disparo pelo Redis.
     * É criado um canal privado para o usuário (chat.ID) que é escutado pelo frontend.
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chat.' . $this->message->receiver_id),
        ];
    }

    /**
     * Define o nome do evento que o frontend vai escutar.
     */
    public function broadcastAs(): string
    {
        return 'message.sent';
    }
}