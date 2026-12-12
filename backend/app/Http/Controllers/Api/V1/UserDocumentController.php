<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\UserDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserDocumentController extends Controller
{
    private const MAX_DOCS_PER_USER = 25;
    private const MAX_PAYLOAD_BYTES = 102400; // 100 KB

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'site' => ['nullable', 'in:main,kit'],
            'tool_slug' => ['nullable', 'string', 'max:100', 'regex:/^[a-z0-9-]+$/'],
        ]);

        $query = $request->user()->documents()->latest('updated_at');

        if (! empty($validated['site'])) {
            $query->where('site', $validated['site']);
        }
        if (! empty($validated['tool_slug'])) {
            $query->where('tool_slug', $validated['tool_slug']);
        }

        return response()->json([
            'documents' => $query->get(['id', 'site', 'tool_slug', 'title', 'payload', 'payload_bytes', 'updated_at']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'site' => ['required', 'in:main,kit'],
            'tool_slug' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9-]+$/'],
            'title' => ['required', 'string', 'min:1', 'max:160'],
            'payload' => ['required', 'array'],
        ]);

        $encoded = json_encode($validated['payload'], JSON_UNESCAPED_UNICODE);
        $bytes = strlen((string) $encoded);
        if ($bytes > self::MAX_PAYLOAD_BYTES) {
            return response()->json(['message' => 'Document payload exceeds 100 KB limit.'], 422);
        }

        if ($request->user()->documents()->count() >= self::MAX_DOCS_PER_USER) {
            return response()->json(['message' => 'Maximum saved documents limit (25) reached.'], 422);
        }

        $doc = $request->user()->documents()->create([
            'site' => $validated['site'],
            'tool_slug' => $validated['tool_slug'],
            'title' => trim($validated['title']),
            'payload' => $validated['payload'],
            'payload_bytes' => $bytes,
        ]);

        return response()->json(['document' => $doc], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        // Strictly scoped to the authenticated user (prevents IDOR)
        $doc = $request->user()->documents()->findOrFail($id);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'min:1', 'max:160'],
            'payload' => ['sometimes', 'required', 'array'],
        ]);

        $updates = [];
        if (array_key_exists('title', $validated)) {
            $updates['title'] = trim($validated['title']);
        }
        if (array_key_exists('payload', $validated)) {
            $encoded = json_encode($validated['payload'], JSON_UNESCAPED_UNICODE);
            $bytes = strlen((string) $encoded);
            if ($bytes > self::MAX_PAYLOAD_BYTES) {
                return response()->json(['message' => 'Document payload exceeds 100 KB limit.'], 422);
            }
            $updates['payload'] = $validated['payload'];
            $updates['payload_bytes'] = $bytes;
        }

        $doc->update($updates);

        return response()->json(['document' => $doc->fresh()]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $doc = $request->user()->documents()->findOrFail($id);
        $doc->delete();

        return response()->json(['ok' => true]);
    }
}
