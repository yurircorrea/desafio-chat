<?php

use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------

|
*/

Broadcast::channel('chat.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

//Envia o id do usuário que realiza login para o Reverb
Broadcast::channel('online', function ($user) {
    return ['id' => $user->id]; 
});