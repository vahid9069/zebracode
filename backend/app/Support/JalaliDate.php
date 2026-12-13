<?php

namespace App\Support;

use Carbon\CarbonInterface;
use IntlDateFormatter;

class JalaliDate
{
    public static function format(?CarbonInterface $date): ?string
    {
        if (! $date) {
            return null;
        }

        $tehran = $date->copy()->setTimezone('Asia/Tehran');

        if (class_exists(IntlDateFormatter::class)) {
            $formatter = new IntlDateFormatter(
                'fa_IR@calendar=persian',
                IntlDateFormatter::SHORT,
                IntlDateFormatter::SHORT,
                'Asia/Tehran',
                IntlDateFormatter::TRADITIONAL,
                'yyyy/MM/dd HH:mm'
            );
            $formatted = $formatter->format($tehran->getTimestamp());
            if ($formatted !== false) {
                return $formatted;
            }
        }

        return $tehran->format('Y/m/d H:i');
    }
}
