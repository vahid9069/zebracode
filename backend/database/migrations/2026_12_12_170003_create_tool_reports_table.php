<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tool_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('site', 20); // 'main' | 'kit'
            $table->string('tool_slug', 100)->index();
            $table->string('locale', 10)->default('fa');
            $table->string('type', 30)->default('bug'); // 'bug' | 'calc' | 'ui' | 'suggestion'
            $table->text('message');
            $table->string('page_url', 500)->nullable();
            $table->string('user_agent', 300)->nullable();
            $table->string('ip_hash', 64)->index();
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tool_reports');
    }
};
