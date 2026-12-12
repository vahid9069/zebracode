<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('site', 20); // 'main' | 'kit'
            $table->string('tool_slug', 100);
            $table->string('title', 160);
            $table->json('payload');
            $table->unsignedInteger('payload_bytes')->default(0);
            $table->timestamps();

            $table->index(['user_id', 'site', 'tool_slug']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_documents');
    }
};
