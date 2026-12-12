<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Mail\OtpCodeMail;
use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class AuthOtpController extends Controller
{
    private const OTP_TTL_MINUTES = 10;
    private const MAX_ATTEMPTS = 5;
    private const RESEND_COOLDOWN_SECONDS = 60;

    public function requestOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:191'],
            'locale' => ['nullable', 'in:fa,en'],
        ]);

        $email = strtolower(trim($validated['email']));
        $locale = $validated['locale'] ?? 'fa';

        // Cooldown protection: prevent spamming the same email inbox
        $recent = OtpCode::where('email', $email)
            ->where('created_at', '>=', now()->subSeconds(self::RESEND_COOLDOWN_SECONDS))
            ->exists();

        if ($recent) {
            return response()->json([
                'message' => $locale === 'en'
                    ? 'Please wait 60 seconds before requesting a new code.'
                    : 'لطفاً ۶۰ ثانیه قبل از درخواست کد جدید صبر کنید.',
            ], 429);
        }

        // Invalidate previous unconsumed OTPs for this email
        OtpCode::where('email', $email)->whereNull('consumed_at')->delete();

        // Cryptographically secure 6-digit code
        $code = (string) random_int(100000, 999999);

        OtpCode::create([
            'email' => $email,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(self::OTP_TTL_MINUTES),
        ]);

        Mail::to($email)->send(new OtpCodeMail($code, $locale));

        return response()->json([
            'ok' => true,
            'expires_in_seconds' => self::OTP_TTL_MINUTES * 60,
        ]);
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:191'],
            'code' => ['required', 'string', 'regex:/^\d{6}$/'],
            'device_name' => ['nullable', 'string', 'max:80'],
        ]);

        $email = strtolower(trim($validated['email']));
        $otp = OtpCode::where('email', $email)
            ->whereNull('consumed_at')
            ->latest('id')
            ->first();

        if (! $otp || $otp->expires_at->isPast()) {
            return response()->json(['message' => 'Invalid or expired verification code.'], 422);
        }

        if ($otp->attempts >= self::MAX_ATTEMPTS) {
            $otp->delete();
            return response()->json(['message' => 'Too many failed attempts. Request a new code.'], 429);
        }

        if (! Hash::check($validated['code'], $otp->code_hash)) {
            $otp->increment('attempts');
            if ($otp->attempts >= self::MAX_ATTEMPTS) {
                $otp->delete();
            }
            return response()->json(['message' => 'Invalid or expired verification code.'], 422);
        }

        // Mark OTP consumed immediately (single-use)
        $otp->update(['consumed_at' => now()]);

        $user = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => Str::before($email, '@'),
                'password' => Hash::make(Str::random(40)),
                'email_verified_at' => now(),
            ]
        );

        if (! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        // Issue a Sanctum token expiring in 30 days
        $deviceName = $validated['device_name'] ?? 'zebracode-web';
        $token = $user->createToken($deviceName, ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'ok' => true,
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['ok' => true]);
    }
}
