<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

/**
     * Classe controladora de autenticação
     */
class AuthController extends Controller
{
    /**
     * Registra um novo usuário.
     * Realiza validações de entrada de dados.
     * Cria o usuário com senha criptografada e salva no banco de dados relacional (PostgreSQL).
     * Gera e salva o token OAuth para o usuário.
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ]);

        $token = $user->createToken('ChatAppToken')->accessToken;

        return response()->json([
            'message' => 'Usuário registrado com sucesso!',
            'user' => $user,
            'token' => $token
        ], 201);
    }

    /**
     * Realiza o login do usuário.
     * Verifica se o usuário existe e se a senha está correta
     * Gera um token para validação pelo 2FA
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Credenciais inválidas'], 401);
        }

        if ($user->two_factor_enabled) {
            return response()->json([
                'user'         => [
                    'id'           => $user->id,
                    'name'         => $user->name,
                    'email'        => $user->email,
                    'two_factor_enabled' => $user->two_factor_enabled,
                    'theme'        => $user->theme
                ],
            ]);
        }

        $token = $user->createToken('ChatAppToken')->accessToken;

        return response()->json([
            'message' => 'Login realizado com sucesso!',
            'user' =>  [
                    'id'           => $user->id,
                    'name'         => $user->name,
                    'email'        => $user->email,
                    'two_factor_enabled' => $user->two_factor_enabled,
                    'theme'        => $user->theme
            ],
            'token' => $token
        ], 200);
    }
}