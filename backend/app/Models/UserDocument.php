<?php

namespace App\Models;

use App\Support\JalaliDate;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserDocument extends Model
{
    protected $fillable = [
        'user_id',
        'site',
        'tool_slug',
        'title',
        'payload',
        'payload_bytes',
    ];

    protected $appends = [
        'created_at_jalali',
        'updated_at_jalali',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
        ];
    }

    protected function createdAtJalali(): Attribute
    {
        return Attribute::get(fn () => JalaliDate::format($this->created_at));
    }

    protected function updatedAtJalali(): Attribute
    {
        return Attribute::get(fn () => JalaliDate::format($this->updated_at));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
