<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Passport\Client;
use Illuminate\Support\Facades\DB;
use Laravel\Passport\Passport;

abstract class TestCase extends BaseTestCase
{
    /**
     * Prepara o ambiente ANTES de cada teste rodar.
     */
    protected function setUp(): void
    {
        parent::setUp();

    
        $client = Client::forceCreate([
            'id' => 1,
            'name' => 'Test Personal Access Client',
            'secret' => 'secret123',
            'redirect_uris' => 'http://localhost',
            'grant_types' => [],
            'provider' => 'users',
            'revoked' => false,
        ]);

        DB::table('personal_access_tokens')->insert([
            'id' => $client->id,
            'name' => 'Test Personal Access Token',
            'token' => 'secret123',
            'tokenable_type' => 'App\\Models\\User',
            'tokenable_id' => 1,
        ]);

        DB::table('oauth_clients')->insert([
            'id' => $client->id + 3,
            'name' => 'Test Personal Access Token',
            'secret' => 'secret123',
            'provider' => 'users',
            'revoked' => false,
            'redirect_uris' => 'http://localhost',
            'grant_types' => '[]',
        ]);
        
    }
}