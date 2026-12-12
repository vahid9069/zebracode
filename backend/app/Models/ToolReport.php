<?php

namespace App\Models;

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
}
