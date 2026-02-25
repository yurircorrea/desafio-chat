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
     * Atualiza os dados do usuário logado
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'theme' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'sometimes|string|min:8|confirmed',
        ]);

        if ($request->has('name')) $user->name = $validated['name'];
        if ($request->has('email')) $user->email = $validated['email'];
        if ($request->has('theme')) $user->theme = $validated['theme'];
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