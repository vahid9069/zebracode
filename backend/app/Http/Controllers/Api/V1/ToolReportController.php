<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ToolReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ToolReportController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // Honeypot check: bots often fill hidden 'website' field
        if ($request->filled('website')) {
            return response()->json(['ok' => true], 200);
        }

        $validated = $request->validate([
            'site' => ['required', 'in:main,kit'],
            'tool_slug' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9-]+$/'],
            'locale' => ['nullable', 'in:fa,en'],
            'type' => ['required', 'in:bug,calc,ui,suggestion'],
            'message' => ['required', 'string', 'min:6', 'max:1500'],
            'page_url' => ['nullable', 'url', 'max:500'],
        ]);

        // Privacy-preserving hashed IP (never store raw IP)
        $ipHash = hash('sha256', (string) $request->ip().config('app.key'));

        $report = ToolReport::create([
            'user_id' => $request->user('sanctum')?->id,
            'site' => $validated['site'],
            'tool_slug' => $validated['tool_slug'],
            'locale' => $validated['locale'] ?? 'fa',
            'type' => $validated['type'],
            'message' => strip_tags(trim($validated['message'])),
            'page_url' => $validated['page_url'] ?? null,
            'user_agent' => substr((string) $request->userAgent(), 0, 300),
            'ip_hash' => $ipHash,
            'status' => 'open',
        ]);

        // Optional instant webhook notification (Telegram / Bale / Discord)
        $webhookUrl = env('REPORT_WEBHOOK_URL');
        if (is_string($webhookUrl) && str_starts_with($webhookUrl, 'https://')) {
            try {
                Http::timeout(4)->post($webhookUrl, [
                    'text' => "[ZebraCode {$report->site}] ({$report->type}) /{$report->tool_slug}\n{$report->message}\n{$report->page_url}",
                ]);
            } catch (\Throwable $e) {
                Log::warning('Tool report webhook failed: '.$e->getMessage());
            }
        }

        return response()->json([
            'ok' => true,
            'id' => $report->id,
        ], 201);
    }
}
