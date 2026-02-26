<?php

namespace Tests\Feature;

use App\Events\MessageRead;
use App\Events\MessageSent;
use App\Models\Message;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessageEventsTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa o evento de visualização de mensagens (MessageRead).
     */
    public function test_message_read_event_configures_correct_channels_and_names()
    {
        $receiverId = 5; 
        $senderId = 10;  

        $event = new MessageRead($receiverId, $senderId);

        $channels = $event->broadcastOn();
        $this->assertIsArray($channels);
        $this->assertInstanceOf(PrivateChannel::class, $channels[0]);
        
        $this->assertEquals('private-chat.10', $channels[0]->name); 

        $this->assertEquals('messages.read', $event->broadcastAs());
    }

    /**
     * Testa o evento de envio de mensagens (MessageSent).
     */
    public function test_message_sent_event_configures_payload_and_channels()
    {
        $message = new Message([
            'sender_id' => 1,
            'receiver_id' => 2,
            'content' => 'Testando o Payload',
            'is_read' => false,
        ]);
        
        $message->id = 99; 
        $message->created_at = now();

        $event = new MessageSent($message);

        $channels = $event->broadcastOn();
        $this->assertIsArray($channels);
        $this->assertInstanceOf(PrivateChannel::class, $channels[0]);
        $this->assertEquals('private-chat.2', $channels[0]->name); 

        $this->assertEquals('message.sent', $event->broadcastAs());

        $payload = $event->broadcastWith();
        
        $this->assertArrayHasKey('message', $payload);
        $this->assertEquals(99, $payload['message']['id']);
        $this->assertEquals(1, $payload['message']['sender_id']);
        $this->assertEquals(2, $payload['message']['receiver_id']);
        $this->assertEquals('Testando o Payload', $payload['message']['content']);
        $this->assertFalse($payload['message']['is_read']);
    }
}