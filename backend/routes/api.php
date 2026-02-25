<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\TwoFactorController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\SearchController;
use App\Models\Message;
use App\Models\User;


// Rotas públicas
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/login/2fa', [TwoFactorController::class, 'confirmToLogin']);


// Rotas protegidas
Route::middleware('auth:api')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Rotas de Usuário
    Route::put('/user', [UserController::class, 'update']);
    Route::delete('/user', [UserController::class, 'destroy']);

    // Rotas para o 2FA Google
    Route::post('/2fa/enable', [TwoFactorController::class, 'enable']);
    Route::post('/2fa/disable', [TwoFactorController::class, 'disable']);
    Route::post('/2fa/confirm', [TwoFactorController::class, 'confirmToEnable']);

    // Rotas do Chat
    Route::post('/messages', [MessageController::class, 'sendMessage']);
    Route::get('/messages/{contactId}', [MessageController::class, 'getHistory']);
    Route::post('/messages/read/{sender_id}', [MessageController::class, 'markAsRead']);

    //Rotas de Busca
    Route::get('/search', [SearchController::class, 'search']);
    Route::get('/conversations', [ConversationController::class, 'getConversations']);
    
});

Broadcast::routes(['middleware' => ['auth:api']]);