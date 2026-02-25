<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class Message extends Model
{
    protected $connection = 'mongodb';

    //Define o nome da collection (tabela)
    protected $collection = 'messages';

    protected $fillable = [
        'sender_id',   
        'receiver_id',
        'content',
        'is_read',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'encrypted',
            'is_read' => 'boolean',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }
}