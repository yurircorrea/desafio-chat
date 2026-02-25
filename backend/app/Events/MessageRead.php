<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
     * Evento disparado quando uma mensagem é lida.
     * Disparado para o canal privado do usuário que enviou a mensagem.
     */
class MessageRead implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $receiverId;
    public $senderId;

    /**
     * Método construtor
     */
    public function __construct($receiverId, $senderId)
    {
        $this->receiverId = (int) $receiverId;
        $this->senderId = (int) $senderId;
    }

    /**
     *  Dispara o evento APENAS no canal privado de quem enviou as mensagens
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chat.' . $this->senderId),
        ];
    }

     /**
     * Define o nome do evento que o frontend vai escutar.
     */
    public function broadcastAs(): string
    {
        return 'messages.read';
    }
}