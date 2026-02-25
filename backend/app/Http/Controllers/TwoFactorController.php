<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use PragmaRX\Google2FA\Google2FA;

/**
     * Classe controladora da autenticação em dois fatores.
     */
class TwoFactorController extends Controller
{
    /**
     * Gera a chave secreta e a URL para o QR Code.
     * Verifica se o usuário já tem uma chave secreta.
     * Gera uma URL para o QR Code da configuração no telefone.
     */
    public function enable(Request $request){
        $user = $request->user();
        $google2fa = new Google2FA();

        if (!$user->two_factor_secret) {
            $user->two_factor_secret = $google2fa->generateSecretKey();
            $user->save();
        }

        $qrCodeUrl = $google2fa->getQRCodeUrl(
            'FofoKChat', 
            $user->email,
            $user->two_factor_secret
        );

        return response()->json([
            'message' => 'Token 2FA solicitado',
            'secret' => $user->two_factor_secret,
            'qr_code_url' => $qrCodeUrl
        ], 200);
    }

    /**
     * Desabilita o 2FA
     */
    public function disable(Request $request){
        $user = $request->user();
        $google2fa = new Google2FA();

        $google2fa->deleteKey($user->two_factor_secret);

        $user->two_factor_secret = null;
        $user->two_factor_enabled = false;

        $user->save();

        return response()->json([
            'message' => 'Autenticação em 2 Fatores desativada com sucesso!',
            'user' =>  [
                    'id'           => $user->id,
                    'name'         => $user->name,
                    'email'        => $user->email,
                    'two_factor_enabled' => $user->two_factor_enabled,
                    'theme'        => $user->theme
            ],
        ], 200);
    }


    /**
     * Valida o código de 6 dígitos do app.
     */
    public function confirmToEnable(Request $request){
        $request->validate([
            'code' => 'required|string|size:6'
        ]);

        $user = $request->user();
        $google2fa = new Google2FA();

        $isValid = $google2fa->verifyKey($user->two_factor_secret, $request->code);

        if ($isValid) {
            $user->two_factor_enabled = true;
            $user->save();

            return response()->json([
                'message' => 'Autenticação em 2 Fatores ativada com sucesso!',
                'user' =>  [
                        'id'           => $user->id,
                        'name'         => $user->name,
                        'email'        => $user->email,
                        'two_factor_enabled' => $user->two_factor_enabled,
                        'theme'        => $user->theme
                ],
            ], 200);
        }

        return response()->json(['message' => 'Código inválido. Tente novamente.'], 400);
    }


    /**
     * Valida o código de 6 dígitos do app para login.
     */
    public function confirmToLogin(Request $request){
        // 1. Recebe o ID do usuário que o frontend guardou no Passo 1
        $request->validate([
            'code' => 'required|string|size:6',
            'user_id' => 'required|integer|exists:users,id'
        ]);

        // 2. Busca o usuário pelo ID, não pelo Token
        $user = \App\Models\User::find($request->user_id);
        $google2fa = new \PragmaRX\Google2FA\Google2FA();

        $isValid = $google2fa->verifyKey($user->two_factor_secret, $request->code);

        if ($isValid) {
            // 3. Apenas gera o Token (não precisa setar two_factor_enabled = true de novo)
            $token = $user->createToken('ChatAppToken')->accessToken;

            return response()->json([
                'message' => 'Login com 2FA realizado com sucesso!',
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

        return response()->json(['message' => 'Código inválido. Tente novamente.'], 400);    
    }

}