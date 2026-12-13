<?php

namespace Tests\Feature;

use App\Mail\OtpCodeMail;
use App\Models\OtpCode;
use App\Models\ToolReport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class CoreApiSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_otp_flow_hashes_code_issues_token_and_prevents_reuse(): void
    {
        Mail::fake();

        $res = $this->postJson('/api/v1/auth/request-otp', [
            'email' => 'Ali@Example.com',
            'locale' => 'fa',
        ]);
        $res->assertOk()->assertJson(['ok' => true]);
        $res->assertHeader('X-Content-Type-Options', 'nosniff');
        $res->assertHeader('X-Frame-Options', 'DENY');

        $sentCode = null;
        Mail::assertSent(OtpCodeMail::class, function (OtpCodeMail $mail) use (&$sentCode) {
            $sentCode = $mail->code;
            return $mail->hasTo('ali@example.com');
        });

        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $sentCode);

        // Ensure OTP is stored hashed, never plaintext
        $otpRow = OtpCode::firstOrFail();
        $this->assertNotSame($sentCode, $otpRow->code_hash);
        $this->assertTrue(Hash::check((string) $sentCode, $otpRow->code_hash));

        // Cooldown prevents immediate re-request
        $this->postJson('/api/v1/auth/request-otp', ['email' => 'ali@example.com'])
            ->assertStatus(429);

        // Verify OTP returns bearer token
        $verify = $this->postJson('/api/v1/auth/verify-otp', [
            'email' => 'ali@example.com',
            'code' => $sentCode,
        ]);
        $verify->assertOk()->assertJsonPath('ok', true)->assertJsonStructure(['token', 'user' => ['id', 'email']]);

        // Reusing the same OTP must fail
        $this->postJson('/api/v1/auth/verify-otp', [
            'email' => 'ali@example.com',
            'code' => $sentCode,
        ])->assertStatus(422);

        // Authenticated /me and /logout work
        $token = $verify->json('token');
        $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('user.email', 'ali@example.com');
        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();
    }

    public function test_otp_locks_out_after_five_wrong_attempts(): void
    {
        OtpCode::create([
            'email' => 'victim@example.com',
            'code_hash' => Hash::make('123456'),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(10),
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/verify-otp', [
                'email' => 'victim@example.com',
                'code' => '000000',
            ])->assertStatus(422);
        }

        // OTP must be deleted after 5 failed attempts (even correct code now fails)
        $this->assertDatabaseCount('otp_codes', 0);
        $this->postJson('/api/v1/auth/verify-otp', [
            'email' => 'victim@example.com',
            'code' => '123456',
        ])->assertStatus(422);
    }

    public function test_documents_crud_prevents_idor_and_enforces_size_limit(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $tokenA = $userA->createToken('test')->plainTextToken;
        $tokenB = $userB->createToken('test')->plainTextToken;

        $create = $this->withToken($tokenA)->postJson('/api/v1/documents', [
            'site' => 'kit',
            'tool_slug' => 'resume-builder',
            'title' => 'My Resume',
            'payload' => ['name' => 'Ali', 'skills' => ['PHP', 'Next.js']],
        ]);
        $create->assertCreated();
        $this->assertNotEmpty($create->json('document.created_at_jalali'));
        $this->assertNotEmpty($create->json('document.updated_at_jalali'));
        $docId = $create->json('document.id');

        // Switch guard context so Sanctum resolves tokenB fresh (simulating a separate HTTP request)
        $this->app['auth']->forgetGuards();

        // User B cannot update or delete User A's document (IDOR blocked)
        $this->withToken($tokenB)->putJson("/api/v1/documents/{$docId}", ['title' => 'Hacked'])->assertNotFound();
        $this->withToken($tokenB)->deleteJson("/api/v1/documents/{$docId}")->assertNotFound();

        $this->app['auth']->forgetGuards();

        // Payload > 100 KB is rejected
        $this->withToken($tokenA)->postJson('/api/v1/documents', [
            'site' => 'kit',
            'tool_slug' => 'quick-notes',
            'title' => 'Huge',
            'payload' => ['blob' => str_repeat('A', 110000)],
        ])->assertStatus(422);

        // User A can update and delete their own document
        $this->withToken($tokenA)->putJson("/api/v1/documents/{$docId}", ['title' => 'Updated Resume'])->assertOk();
        $this->withToken($tokenA)->deleteJson("/api/v1/documents/{$docId}")->assertOk();
    }

    public function test_tool_report_sanitizes_input_hashes_ip_and_blocks_honeypot(): void
    {
        // Honeypot filled by bot -> silently ignored (0 rows created)
        $this->postJson('/api/v1/reports', [
            'site' => 'kit',
            'tool_slug' => 'bmi-calculator',
            'type' => 'bug',
            'message' => 'Spam message here',
            'website' => 'https://spam.example',
        ])->assertOk();
        $this->assertDatabaseCount('tool_reports', 0);

        // Valid report
        $this->postJson('/api/v1/reports', [
            'site' => 'kit',
            'tool_slug' => 'bmi-calculator',
            'locale' => 'fa',
            'type' => 'calc',
            'message' => '<b>Formula check</b> please review.',
            'page_url' => 'https://kit.zebracode.ir/bmi-calculator/',
        ])->assertCreated()->assertJson(['ok' => true]);

        $report = ToolReport::firstOrFail();
        $this->assertSame('Formula check please review.', $report->message);
        $this->assertSame(64, strlen($report->ip_hash));
        $this->assertNotSame('127.0.0.1', $report->ip_hash);
    }
}
