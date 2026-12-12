<?php

use App\Http\Controllers\Api\V1\AuthOtpController;
use App\Http\Controllers\Api\V1\ToolReportController;
use App\Http\Controllers\Api\V1\UserDocumentController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    // Public health check
    Route::get('/health', fn () => response()->json(['ok' => true, 'service' => 'zebracode-core']));

    // Optional passwordless OTP authentication (strict rate limits)
    Route::post('/auth/request-otp', [AuthOtpController::class, 'requestOtp'])
        ->middleware('throttle:5,1');
    Route::post('/auth/verify-otp', [AuthOtpController::class, 'verifyOtp'])
        ->middleware('throttle:10,1');

    // Public tool bug/suggestion report (anti-spam rate limit + honeypot)
    Route::post('/reports', [ToolReportController::class, 'store'])
        ->middleware('throttle:5,1');

    // Authenticated user routes (Sanctum bearer token)
    Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function (): void {
        Route::get('/auth/me', [AuthOtpController::class, 'me']);
        Route::post('/auth/logout', [AuthOtpController::class, 'logout']);

        Route::get('/documents', [UserDocumentController::class, 'index']);
        Route::post('/documents', [UserDocumentController::class, 'store']);
        Route::put('/documents/{id}', [UserDocumentController::class, 'update'])->whereNumber('id');
        Route::delete('/documents/{id}', [UserDocumentController::class, 'destroy'])->whereNumber('id');
    });
});
