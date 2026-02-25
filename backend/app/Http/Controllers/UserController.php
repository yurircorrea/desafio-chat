<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;

/**
     * Classe controladora de usuários.
     */
class UserController extends Controller
{
    /**
     * Busca usuários pelo nome ou email com Caching no Redis.
     * Exige ao menos 3 caracteres para realizar uma busva.
     * Cria uma chave única no Redis baseada no termo buscado.
     * Tenta pegar do cache por 10 minutos. Se falhar, busca no banco de dados.
     */
    public function search(Request $request)
    {
        $query = $request->query('q', '');

        if (strlen($query) < 3) {
            return response()->json(['data' => []]);
        }

        $cacheKey = 'users_search_' . strtolower($query);

        $users = Cache::remember($cacheKey, 600, function () use ($query) {
            return User::where('name', 'ILIKE', "%{$query}%")
                       ->orWhere('email', 'ILIKE', "%{$query}%")
                       ->select('id', 'name', 'email')
                       ->limit(20)
                       ->get();
        });

        return response()->json(['data' => $users]);
    }

    /**
     * Atualiza os dados do usuário logado
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'sometimes|string|min:8|confirmed',
        ]);

        if ($request->has('name')) $user->name = $validated['name'];
        if ($request->has('email')) $user->email = $validated['email'];
        if ($request->has('password')) $user->password = Hash::make($validated['password']);

        $user->save();

        return response()->json([
            'message' => 'Perfil atualizado com sucesso!',
            'user' => $user
        ]);
    }

    /**
     * Exclui a conta do usuário logado.
     * Revoga todos os tokens de acesso.
     * Apaga o usuário do banco (exclusão física).
     */
    public function destroy(Request $request)
    {
        $user = $request->user();
        
        $user->tokens()->delete(); 
        
        $user->delete();

        return response()->json(['message' => 'Conta excluída com sucesso!']);
    }
}