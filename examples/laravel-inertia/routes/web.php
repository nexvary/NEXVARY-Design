<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', static fn () => Inertia::render('Console', [
    'title' => 'Laravel workspace',
    'section' => 'workspace',
]));
Route::get('/reports', static fn () => Inertia::render('Console', [
    'title' => 'Laravel reports',
    'section' => 'reports',
]));
