<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Passport\Client;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

abstract class TestCase extends BaseTestCase
{
    /**
     * Prepara o ambiente ANTES de cada teste rodar.
     */
    protected function setUp(): void
    {
        parent::setUp();

        if (!Schema::hasColumn('oauth_clients', 'personal_access_client')) {
            Schema::table('oauth_clients', function (Blueprint $table) {
                $table->boolean('personal_access_client')->default(false);
                $table->boolean('password_client')->default(false);
            });
        }

        $client = Client::forceCreate([
            'id' => 1,
            'name' => 'Test Personal Access Client',
            'secret' => 'secret123',
            'redirect_uris' => 'http://localhost',
            'grant_types' => [],
            'revoked' => false,
        ]);

        config([
            'passport.personal_access_clients.users.id' => $client->id,
            'passport.personal_access_clients.users.secret' => $client->secret,
            'passport.personal_access_client.id' => $client->id,
            'passport.personal_access_client.secret' => $client->secret,
        ]);
    }
}