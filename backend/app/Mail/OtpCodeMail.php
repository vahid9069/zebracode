<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OtpCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $code,
        public readonly string $localeCode = 'fa',
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->localeCode === 'en'
            ? "Your ZebraCode Login Code: {$this->code}"
            : "کد ورود شما به زبراکد: {$this->code}";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->localeCode === 'en'
                ? "<div style='font-family:sans-serif;padding:24px'><h2>ZebraCode Login Code</h2><p>Use this one-time code to sign in (valid for 10 minutes):</p><div style='font-size:32px;font-weight:bold;letter-spacing:6px;padding:16px;background:#f1f5f9;border-radius:12px;display:inline-block'>{$this->code}</div><p style='color:#64748b;font-size:12px;margin-top:16px'>If you did not request this code, you can safely ignore this email.</p></div>"
                : "<div dir='rtl' style='font-family:Tahoma,sans-serif;padding:24px'><h2>کد ورود به زبراکد</h2><p>کد یک‌بارمصرف شما (معتبر تا ۱۰ دقیقه):</p><div dir='ltr' style='font-size:32px;font-weight:bold;letter-spacing:6px;padding:16px;background:#f1f5f9;border-radius:12px;display:inline-block'>{$this->code}</div><p style='color:#64748b;font-size:12px;margin-top:16px'>اگر شما درخواست ورود نداده‌اید، این ایمیل را نادیده بگیرید.</p></div>"
        );
    }
}
