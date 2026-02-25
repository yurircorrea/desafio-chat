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
    public function enable(Request $request)
    {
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
            'secret' => $user->two_factor_secret,
            'qr_code_url' => $qrCodeUrl
        ]);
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
    }


    /**
     * Valida o código de 6 dígitos do app.
     */
    public function confirm(Request $request)
    {
        $request->validate([
            'code' => 'required|string|size:6'
        ]);

        $user = $request->user();
        $google2fa = new Google2FA();

        $isValid = $google2fa->verifyKey($user->two_factor_secret, $request->code);

        if ($isValid) {
            $user->two_factor_enabled = true;
            $user->save();

            return response()->json(['message' => 'Autenticação de Dois Fatores validada com sucesso!']);
        }

        return response()->json(['message' => 'Código inválido. Tente novamente.'], 400);
    }
}