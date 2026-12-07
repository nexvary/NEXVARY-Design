<?php

declare(strict_types=1);

use Illuminate\Http\Request;

require __DIR__.'/vendor/autoload.php';

$app = require __DIR__.'/bootstrap/app.php';
$request = Request::create('/reports', 'GET', server: ['HTTP_X_INERTIA' => 'true', 'HTTP_ACCEPT' => 'application/json']);
$response = $app->make(Illuminate\Contracts\Http\Kernel::class)->handle($request);
$page = json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR);

if ($response->getStatusCode() !== 200
    || $page['component'] !== 'Console'
    || $page['props']['title'] !== 'Laravel reports'
    || $page['props']['section'] !== 'reports') {
    throw new RuntimeException('Laravel did not return the expected Inertia page.');
}

fwrite(STDOUT, "Laravel Inertia report response verified.\n");
