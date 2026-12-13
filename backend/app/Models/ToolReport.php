<?php

namespace App\Models;

use App\Support\JalaliDate;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class ToolReport extends Model
{
    protected $fillable = [
        'user_id',
        'site',
        'tool_slug',
        'locale',
        'type',
        'message',
        'page_url',
        'user_agent',
        'ip_hash',
        'status',
    ];

    protected $hidden = [
        'ip_hash',
    ];

    protected $appends = [
        'created_at_jalali',
    ];

    protected function createdAtJalali(): Attribute
    {
        return Attribute::get(fn () => JalaliDate::format($this->created_at));
    }
}
