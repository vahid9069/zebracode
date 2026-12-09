<?php
namespace OmniAI\Modules;

use OmniAI\Providers\Provider_Factory;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Article-to-Audio (TTS) Generator with ArvanCloud S3 Object Storage upload.
 */
class Audio_Generator {
    public const OPTION_SETTINGS = 'omni_ai_audio_settings';
    public const META_AUDIO_URL  = '_omni_ai_audio_url';
    public const META_DURATION   = '_omni_ai_audio_duration';
    public const META_GENERATED  = '_omni_ai_audio_generated_at';

    public static function get_settings(): array {
        $saved = get_option(self::OPTION_SETTINGS, []);
        if (!is_array($saved)) {
            $saved = [];
        }

        return wp_parse_args($saved, [
            'enabled'        => true,
            'tts_provider'   => 'gemini',
            'gemini_model'   => 'gemini-2.5-flash-preview-tts',
            'gemini_voice'   => 'Kore',
            'openai_model'   => 'tts-1',
            'openai_voice'   => 'nova',
            'openai_api_key' => '',
            's3_enabled'     => true,
            's3_endpoint'    => 'https://s3.ir-central1.arvanstorage.ir',
            's3_region'      => 'ir-central1',
            's3_bucket'      => 'zebracode-audio',
            's3_access_key'  => '',
            's3_secret_key'  => '',
            's3_public_base' => '',
        ]);
    }

    public static function save_settings(array $params): array {
        $current = self::get_settings();

        $new_secret = trim((string) ($params['s3_secret_key'] ?? ''));
        $new_tts_key = trim((string) ($params['openai_api_key'] ?? ''));

        $allowed_models = ['tts-1', 'tts-1-hd', 'gpt-4o-mini-tts'];
        $allowed_voices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
        $allowed_gemini_voices = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede'];

        $tts_provider = ($params['tts_provider'] ?? $current['tts_provider']) === 'openai' ? 'openai' : 'gemini';
        $gemini_voice = sanitize_text_field((string) ($params['gemini_voice'] ?? $current['gemini_voice']));
        if (!in_array($gemini_voice, $allowed_gemini_voices, true)) {
            $gemini_voice = 'Kore';
        }

        $model = sanitize_text_field((string) ($params['openai_model'] ?? $current['openai_model']));
        if (!in_array($model, $allowed_models, true)) {
            $model = 'tts-1';
        }

        $voice = sanitize_text_field((string) ($params['openai_voice'] ?? $current['openai_voice']));
        if (!in_array($voice, $allowed_voices, true)) {
            $voice = 'nova';
        }

        $clean = [
            'enabled'        => isset($params['enabled']) ? (bool) $params['enabled'] : (bool) $current['enabled'],
            'tts_provider'   => $tts_provider,
            'gemini_model'   => sanitize_text_field((string) ($params['gemini_model'] ?? $current['gemini_model'])) ?: 'gemini-2.5-flash-preview-tts',
            'gemini_voice'   => $gemini_voice,
            'openai_model'   => $model,
            'openai_voice'   => $voice,
            'openai_api_key' => $new_tts_key !== '' ? sanitize_text_field($new_tts_key) : $current['openai_api_key'],
            's3_enabled'     => isset($params['s3_enabled']) ? (bool) $params['s3_enabled'] : (bool) $current['s3_enabled'],
            's3_endpoint'    => rtrim(esc_url_raw(trim((string) ($params['s3_endpoint'] ?? $current['s3_endpoint']))), '/') ?: 'https://s3.ir-central1.arvanstorage.ir',
            's3_region'      => sanitize_text_field(trim((string) ($params['s3_region'] ?? $current['s3_region']))) ?: 'ir-central1',
            's3_bucket'      => sanitize_text_field(trim((string) ($params['s3_bucket'] ?? $current['s3_bucket']))),
            's3_access_key'  => sanitize_text_field(trim((string) ($params['s3_access_key'] ?? $current['s3_access_key']))),
            's3_secret_key'  => $new_secret !== '' ? sanitize_text_field($new_secret) : $current['s3_secret_key'],
            's3_public_base' => rtrim(esc_url_raw(trim((string) ($params['s3_public_base'] ?? $current['s3_public_base']))), '/'),
        ];

        update_option(self::OPTION_SETTINGS, $clean, false);

        return [
            'success' => true,
            'message' => 'تنظیمات صوتی‌سازی و فضای ابری با موفقیت ذخیره شد.',
        ];
    }

    /**
     * Extract clean text from a WordPress post.
     * When $for_tts is true, applies phonetic mapping and Persian diacritics.
     */
    public static function extract_clean_text(\WP_Post $post, bool $for_tts = true): string {
        $html = (string) $post->post_content;

        // Strip image captions and non-text figures (preserving figures that wrap tables/quotes/paragraphs)
        $html = preg_replace('/<figcaption\b[^>]*>[\s\S]*?<\/figcaption>/i', '', $html);
        $html = preg_replace('/<figure\b[^>]*>(?:(?!<(?:table|blockquote|p)\b)[\s\S])*?<\/figure>/i', '', $html);

        // Replace code blocks, backtick code blocks, and tables with short spoken cues
        $html = preg_replace('/<pre\b[^>]*>[\s\S]*?<\/pre>/i', "\nدر ادامه یک نمونه کد قرار دارد.\n", $html);
        $html = preg_replace('/<table\b[^>]*>[\s\S]*?<\/table>/i', "\nدر ادامه یک جدول مقایسه قرار دارد.\n", $html);

        // Add pauses after headings and paragraphs
        $html = preg_replace('/<\/(h[1-6]|p|li|blockquote)>/i', ".\n", $html);

        $plain = html_entity_decode(wp_strip_all_tags($html), ENT_QUOTES, 'UTF-8');
        $plain = preg_replace('/```[\s\S]*?```/u', ' ', $plain);
        $plain = preg_replace('/`[^`]+`/u', ' ', $plain);
        $plain = preg_replace('/https?:\/\/\S+/i', '', $plain);
        $plain = preg_replace('/[ \t]+/', ' ', $plain);
        $plain = preg_replace('/\n{2,}/', "\n", $plain);
        $plain = trim($plain);

        $title = trim(wp_strip_all_tags((string) $post->post_title));

        if (!$for_tts) {
            return $title . ".\n\n" . $plain;
        }

        // Normalize Persian punctuation & replace common English tech terms with Persian phonetics for accurate TTS
        $phonetic_map = [
            '/\bHTTPS\b/i'      => 'اچ‌تی‌تی‌پی‌اس',
            '/\bHTTP\b/i'       => 'اچ‌تی‌تی‌پی',
            '/\bSSL\b/i'        => 'اس‌اس‌ال',
            '/\bTLS\b/i'        => 'تی‌ال‌اس',
            '/\bXSS\b/i'        => 'ایکس‌اس‌اس',
            '/\bCSRF\b/i'       => 'سی‌اس‌آراف',
            '/\bSQLi\b/i'       => 'اس‌کیو‌ال اینجکشن',
            '/\bSQL\b/i'        => 'اس‌کیو‌ال',
            '/\bCSP\b/i'        => 'سی‌اس‌پی',
            '/\bJWT\b/i'        => 'جِی‌دبلیو‌تی',
            '/\bJSON\b/i'       => 'جِیسون',
            '/\bAPI\b/i'        => 'ای‌پی‌آی',
            '/\bURL\b/i'        => 'آدرس اینترنتی',
            '/\bHTML\b/i'       => 'اچ‌تی‌ام‌ال',
            '/\bCSS\b/i'        => 'سی‌اس‌اس',
            '/\bDOM\b/i'        => 'دام',
            '/\bSEO\b/i'        => 'سئو',
            '/\bCPU\b/i'        => 'سی‌پی‌یو',
            '/\bOAuth\b/i'      => 'اُآث',
            '/\bNext\.js\b/i'   => 'نکست‌جی‌اس',
            '/\bReact\b/i'      => 'ری‌اکت',
            '/\bNginx\b/i'      => 'انجین‌ایکس',
            '/\bPHP\b/i'        => 'پی‌اچ‌پی',
            '/\bRegex\b/i'      => 'رجکس',
        ];
        $plain = preg_replace(array_keys($phonetic_map), array_values($phonetic_map), $plain);
        $plain = self::apply_persian_diacritics($plain);
        $plain = str_replace([',', ';', '?'], ['،', '؛', '؟'], $plain);
        $plain = preg_replace('/\.{2,}/', '.', $plain);

        $title = preg_replace(array_keys($phonetic_map), array_values($phonetic_map), $title);
        $title = self::apply_persian_diacritics($title);
        return $title . ".\n\n" . $plain;
    }

    /**
     * Extract clean, speakable Persian text from a WordPress post (replacing code blocks).
     */
    public static function extract_speech_text(\WP_Post $post): string {
        return self::extract_clean_text($post, true);
    }

    /**
     * Add Persian diacritics (اعراب‌گذاری) to brand names and common technical words so TTS pronounces them accurately.
     */
    private static function apply_persian_diacritics(string $text): string {
        $map = [
            'زبراکد'     => 'زِبراکُد',
            'زبرا کد'    => 'زِبراکُد',
            'سرور'       => 'سِروِر',
            'کلاینت'     => 'کِلایِنت',
            'هدر'        => 'هِدِر',
            'متد'        => 'مِتُد',
            'توکن'       => 'تُکِن',
            'دیتابیس'    => 'دِیتابیس',
            'فایروال'    => 'فایِروال',
            'پروتکل'     => 'پُروتُکُل',
            'مرورگر'     => 'مُرورگَر',
            'اسکریپت'    => 'اِسکریپت',
            'پیکربندی'   => 'پِیکَربَندی',
            'استقرار'    => 'اِستِقرار',
            'نشست'       => 'نِشَست',
            'بستر'       => 'بَستَر',
            'دامنه'      => 'دامَنه',
            'هش'         => 'هَش',
            'نانس'       => 'نانْس',
            'ابزار'      => 'اَبزار',
            'اپلیکیشن'   => 'اَپلیکِیشن',
            'وبلاگ'      => 'وِبلاگ',
            'پادکست'     => 'پادکَست',
        ];
        return str_replace(array_keys($map), array_values($map), $text);
    }

    /**
     * Split long text into chunks <= $max_chars on sentence/line boundaries.
     */
    private static function split_text_chunks(string $text, int $max_chars = 3600): array {
        if (mb_strlen($text, 'UTF-8') <= $max_chars) {
            return [$text];
        }

        $sentences = preg_split('/(?<=[\.\!\؟\?\n])\s+/u', $text);
        $chunks = [];
        $current = '';

        foreach ($sentences as $sentence) {
            $sentence = trim($sentence);
            if ($sentence === '') {
                continue;
            }
            if (mb_strlen($current . ' ' . $sentence, 'UTF-8') > $max_chars) {
                if ($current !== '') {
                    $chunks[] = trim($current);
                    $current = '';
                }
                if (mb_strlen($sentence, 'UTF-8') > $max_chars) {
                    $chunks[] = mb_substr($sentence, 0, $max_chars, 'UTF-8');
                } else {
                    $current = $sentence;
                }
            } else {
                $current = $current === '' ? $sentence : ($current . ' ' . $sentence);
            }
        }

        if (trim($current) !== '') {
            $chunks[] = trim($current);
        }

        return $chunks;
    }

    /**
     * Generate audio for a post (default: 3-minute summary), upload to ArvanCloud S3 (or local uploads), and save post meta.
     */
    public static function generate_for_post(int $post_id, string $mode = 'summary'): array {
        if (function_exists('set_time_limit')) {
            @set_time_limit(180);
        }
        if (function_exists('ignore_user_abort')) {
            @ignore_user_abort(true);
        }

        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $settings = self::get_settings();
        $provider_settings = Provider_Factory::get_settings();
        $tts_provider = ($settings['tts_provider'] ?? 'gemini') === 'openai' ? 'openai' : 'gemini';

        if ($mode !== 'full') {
            $prompt_res = self::build_audio_prompt($post_id);
            $speech_text = !empty($prompt_res['success']) && !empty($prompt_res['prompt'])
                ? (string) $prompt_res['prompt']
                : self::extract_speech_text($post);
        } else {
            $speech_text = self::extract_speech_text($post);
        }

        if (mb_strlen($speech_text, 'UTF-8') < 20) {
            return ['success' => false, 'message' => 'متن مقاله برای تبدیل به صوت بسیار کوتاه است.'];
        }

        $audio_binary = '';
        $file_ext     = 'mp3';
        $content_type = 'audio/mpeg';

        if ($tts_provider === 'gemini') {
            $gemini_key = trim((string) ($provider_settings['gemini_api_key'] ?? ''));
            if ($gemini_key === '') {
                return ['success' => false, 'message' => 'کلید API سرویس Google Gemini در تنظیمات پلاگین وارد نشده است.'];
            }

            $chunks = self::split_text_chunks($speech_text, 1400);
            $pcm_binary = '';
            $sample_rate = 24000;
            $model_id = $settings['gemini_model'] ?: 'gemini-2.5-flash-preview-tts';
            $voice_name = $settings['gemini_voice'] ?: 'Kore';

            foreach ($chunks as $chunk) {
                $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/{$model_id}:generateContent?key=" . rawurlencode($gemini_key);
                $res = wp_remote_post($endpoint, [
                    'timeout' => 90,
                    'headers' => ['Content-Type' => 'application/json'],
                    'body'    => wp_json_encode([
                        'contents' => [
                            [
                                'parts' => [
                                    ['text' => "متن زیر را با لحن طبیعی، شمرده و حرفه‌ای به زبان فارسی بخوان:\n\n" . $chunk],
                                ],
                            ],
                        ],
                        'generationConfig' => [
                            'responseModalities' => ['AUDIO'],
                            'speechConfig'       => [
                                'voiceConfig' => [
                                    'prebuiltVoiceConfig' => [
                                        'voiceName' => $voice_name,
                                    ],
                                ],
                            ],
                        ],
                    ]),
                ]);

                if (is_wp_error($res)) {
                    return ['success' => false, 'message' => 'خطا در ارتباط با Gemini TTS: ' . $res->get_error_message()];
                }

                $code = wp_remote_retrieve_response_code($res);
                $raw_body = wp_remote_retrieve_body($res);
                $json = json_decode($raw_body, true);

                if ($code >= 400) {
                    $err_msg = $json['error']['message'] ?? ("HTTP {$code}");
                    return ['success' => false, 'message' => 'خطای Gemini TTS: ' . $err_msg];
                }

                $inline = $json['candidates'][0]['content']['parts'][0]['inlineData'] ?? null;
                if (empty($inline['data'])) {
                    return ['success' => false, 'message' => 'پاسخ Gemini TTS فاقد داده صوتی بود.'];
                }

                $decoded = base64_decode((string) $inline['data'], true);
                if ($decoded === false) {
                    continue;
                }

                $mime = (string) ($inline['mimeType'] ?? '');
                if (preg_match('/rate=(\d+)/i', $mime, $m)) {
                    $sample_rate = (int) $m[1];
                }
                if (stripos($mime, 'wav') !== false && substr($decoded, 0, 4) === 'RIFF') {
                    // Strip 44-byte WAV header if multiple chunks
                    $decoded = substr($decoded, 44);
                }
                $pcm_binary .= $decoded;
            }

            if ($pcm_binary === '') {
                return ['success' => false, 'message' => 'فایل صوتی از Gemini دریافت نشد.'];
            }

            $pcm_len = strlen($pcm_binary);
            $byte_rate = $sample_rate * 2;
            $wav_header = pack(
                'a4Va4a4VvvVVvva4V',
                'RIFF',
                36 + $pcm_len,
                'WAVE',
                'fmt ',
                16,
                1,
                1,
                $sample_rate,
                $byte_rate,
                2,
                16,
                'data',
                $pcm_len
            );
            $audio_binary = $wav_header . $pcm_binary;
            $file_ext     = 'wav';
            $content_type = 'audio/wav';
        } else {
            $api_key = trim((string) ($settings['openai_api_key'] ?: ($provider_settings['openai_api_key'] ?? '')));
            if ($api_key === '') {
                return ['success' => false, 'message' => 'کلید API سرویس OpenAI تنظیم نشده است (در تنظیمات API یا تنظیمات صوت وارد کنید).'];
            }

            $chunks = self::split_text_chunks($speech_text, 3600);
            foreach ($chunks as $chunk) {
                $res = wp_remote_post('https://api.openai.com/v1/audio/speech', [
                    'timeout' => 60,
                    'headers' => [
                        'Authorization' => 'Bearer ' . $api_key,
                        'Content-Type'  => 'application/json',
                    ],
                    'body' => wp_json_encode([
                        'model'           => $settings['openai_model'],
                        'input'           => $chunk,
                        'voice'           => $settings['openai_voice'],
                        'response_format' => 'mp3',
                    ]),
                ]);

                if (is_wp_error($res)) {
                    return ['success' => false, 'message' => 'خطا در ارتباط با OpenAI TTS: ' . $res->get_error_message()];
                }

                $code = wp_remote_retrieve_response_code($res);
                $body = wp_remote_retrieve_body($res);

                if ($code >= 400 || empty($body)) {
                    $err_json = json_decode($body, true);
                    $err_msg = $err_json['error']['message'] ?? ("HTTP {$code}");
                    return ['success' => false, 'message' => 'خطای OpenAI TTS: ' . $err_msg];
                }

                $audio_binary .= $body;
            }
        }

        // Estimate MM:SS duration (~135 Persian words per minute)
        $word_count = count(preg_split('/\s+/u', $speech_text, -1, PREG_SPLIT_NO_EMPTY));
        $total_seconds = max(15, (int) round(($word_count / 135) * 60));
        $duration = sprintf('%02d:%02d', (int) floor($total_seconds / 60), $total_seconds % 60);

        $slug = sanitize_title($post->post_name) ?: ('post-' . $post_id);
        $filename = $slug . '-' . $post_id . '.' . $file_ext;

        $use_s3 = !empty($settings['s3_enabled'])
            && !empty($settings['s3_bucket'])
            && !empty($settings['s3_access_key'])
            && !empty($settings['s3_secret_key']);

        if ($use_s3) {
            $upload = self::upload_to_s3($settings, 'audio/' . $filename, $audio_binary, $content_type);
            if (empty($upload['success'])) {
                return $upload;
            }
            $audio_url = $upload['url'];
            $storage = 'arvan_s3';
        } else {
            $upload_dir = wp_upload_dir();
            $audio_dir = trailingslashit($upload_dir['basedir']) . 'omni-audio';
            if (!file_exists($audio_dir)) {
                wp_mkdir_p($audio_dir);
            }
            $file_path = trailingslashit($audio_dir) . $filename;
            if (file_put_contents($file_path, $audio_binary) === false) {
                return ['success' => false, 'message' => 'خطا در ذخیره فایل صوتی روی هاست وردپرس.'];
            }
            $audio_url = trailingslashit($upload_dir['baseurl']) . 'omni-audio/' . $filename;
            $storage = 'local';
        }

        update_post_meta($post_id, self::META_AUDIO_URL, esc_url_raw($audio_url));
        update_post_meta($post_id, self::META_DURATION, $duration);
        update_post_meta($post_id, self::META_GENERATED, current_time('mysql'));

        return [
            'success'        => true,
            'post_id'        => $post_id,
            'audio_url'      => $audio_url,
            'audio_duration' => $duration,
            'storage'        => $storage,
            'size_kb'        => (int) round(strlen($audio_binary) / 1024),
            'message'        => 'نسخه صوتی مقاله با موفقیت تولید و ذخیره شد.',
        ];
    }

    /**
     * Upload binary file to S3-compatible Object Storage (ArvanCloud) using AWS Signature v4.
     */
    private static function upload_to_s3(array $settings, string $object_key, string $binary, string $content_type): array {
        $endpoint = rtrim((string) $settings['s3_endpoint'], '/');
        $parsed = wp_parse_url($endpoint);
        $scheme = strtolower((string) ($parsed['scheme'] ?? 'https'));
        $endpoint_host = $parsed['host'] ?? '';
        $bucket = trim((string) $settings['s3_bucket']);
        $region = trim((string) ($settings['s3_region'] ?: 'ir-central1'));
        $access_key = trim((string) $settings['s3_access_key']);
        $secret_key = trim((string) $settings['s3_secret_key']);

        if ($scheme !== 'https' || $endpoint_host === '' || $bucket === '') {
            return ['success' => false, 'message' => 'آدرس Endpoint (باید https باشد) یا نام صندوقچه S3 نامعتبر است.'];
        }

        $object_key = ltrim($object_key, '/');
        $host = "{$bucket}.{$endpoint_host}";
        $url = "{$scheme}://{$host}/{$object_key}";

        $amz_date = gmdate('Ymd\THis\Z');
        $date_stamp = gmdate('Ymd');
        $payload_hash = hash('sha256', $binary);

        $canonical_uri = '/' . str_replace('%2F', '/', rawurlencode($object_key));
        $canonical_headers = "content-type:{$content_type}\n"
            . "host:{$host}\n"
            . "x-amz-acl:public-read\n"
            . "x-amz-content-sha256:{$payload_hash}\n"
            . "x-amz-date:{$amz_date}\n";
        $signed_headers = 'content-type;host;x-amz-acl;x-amz-content-sha256;x-amz-date';

        $canonical_request = "PUT\n{$canonical_uri}\n\n{$canonical_headers}\n{$signed_headers}\n{$payload_hash}";
        $credential_scope = "{$date_stamp}/{$region}/s3/aws4_request";
        $string_to_sign = "AWS4-HMAC-SHA256\n{$amz_date}\n{$credential_scope}\n" . hash('sha256', $canonical_request);

        $k_date = hash_hmac('sha256', $date_stamp, 'AWS4' . $secret_key, true);
        $k_region = hash_hmac('sha256', $region, $k_date, true);
        $k_service = hash_hmac('sha256', 's3', $k_region, true);
        $k_signing = hash_hmac('sha256', 'aws4_request', $k_service, true);
        $signature = hash_hmac('sha256', $string_to_sign, $k_signing);

        $authorization = "AWS4-HMAC-SHA256 Credential={$access_key}/{$credential_scope}, SignedHeaders={$signed_headers}, Signature={$signature}";

        $res = wp_safe_remote_request($url, [
            'method'  => 'PUT',
            'timeout' => 45,
            'headers' => [
                'Host'                 => $host,
                'Content-Type'         => $content_type,
                'x-amz-acl'            => 'public-read',
                'x-amz-content-sha256' => $payload_hash,
                'x-amz-date'           => $amz_date,
                'Authorization'        => $authorization,
            ],
            'body' => $binary,
        ]);

        if (is_wp_error($res)) {
            return ['success' => false, 'message' => 'خطا در آپلود به فضای ابری آروان: ' . $res->get_error_message()];
        }

        $code = wp_remote_retrieve_response_code($res);
        if ($code < 200 || $code >= 300) {
            return ['success' => false, 'message' => "خطای فضای ابری آروان (HTTP {$code}): " . wp_strip_all_tags(wp_remote_retrieve_body($res))];
        }

        $public_base = trim((string) ($settings['s3_public_base'] ?? ''));
        $public_url = $public_base !== '' ? (rtrim($public_base, '/') . '/' . $object_key) : $url;

        return [
            'success' => true,
            'url'     => $public_url,
        ];
    }

    public static function delete_for_post(int $post_id): array {
        delete_post_meta($post_id, self::META_AUDIO_URL);
        delete_post_meta($post_id, self::META_DURATION);
        delete_post_meta($post_id, self::META_GENERATED);
        return ['success' => true, 'message' => 'نسخه صوتی از مقاله حذف شد.'];
    }

    /**
     * Build full clean source text and focus prompt tailored for Google NotebookLM Audio Overview.
     */
    public static function build_notebooklm_payload(int $post_id): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $source_text = self::extract_clean_text($post, false);
        $title       = trim(wp_strip_all_tags((string) $post->post_title));

        $focus_prompt = "بر اساس مقاله «{$title}»، یک پادکست کوتاه و کاربردی (حداکثر ۵ دقیقه، فرمت Brief و طول Short) به زبان فارسی روان و حرفه‌ای بساز.\n"
            . "موارد الزامی:\n"
            . "- بدون مقدمه‌چینی طولانی و حاشیه‌روی، مستقیم سراغ اصل موضوع و نکات عملی برو.\n"
            . "- روی راهکارهای کلیدی، اشتباهات رایج و چک‌لیست اجرایی مقاله تمرکز کن.\n"
            . "- در پایان، شنوندگان را به مطالعه متن کامل و بررسی مثال‌ها و ابزارها در وبلاگ زبراکد دعوت کن.";

        return [
            'success'      => true,
            'source_text'  => $source_text,
            'focus_prompt' => $focus_prompt,
        ];
    }

    /**
     * Build a ready-to-use ~3-minute summary TTS script with proper Persian punctuation & phonetics.
     */
    public static function build_audio_prompt(int $post_id): array {
        $summary = self::build_summary_script($post_id);
        if (!empty($summary['success'])) {
            return $summary;
        }

        // Fallback if AI provider is unreachable: build an extractive ~3-minute summary (~2100 chars)
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $speech_text = self::extract_speech_text($post);
        $lines = array_values(array_filter(array_map('trim', explode("\n", $speech_text))));
        $excerpt = '';
        foreach ($lines as $line) {
            if (mb_strlen($excerpt . "\n" . $line, 'UTF-8') > 2100) {
                break;
            }
            $excerpt = $excerpt === '' ? $line : ($excerpt . "\n" . $line);
        }
        if ($excerpt === '') {
            $excerpt = mb_substr($speech_text, 0, 2100, 'UTF-8');
        }

        $intro = "دَر این خُلاصه صُوتی اَز وِبلاگِ زِبراکُد، بِه بَررِسیِ مَوضوعِ زیر می‌پَردازیم:\n\n";
        $outro = "\n\nبَرایِ مُطالِعه جُزئیاتِ کامِل و مُشاهِده مِثال‌ها، می‌توانید مَتنِ کامِلِ مَقاله را دَر وِبلاگِ زِبراکُد بِخوانید.";
        $final_text = self::apply_persian_diacritics($intro . trim($excerpt) . $outro);

        $word_count = count(preg_split('/\s+/u', $final_text, -1, PREG_SPLIT_NO_EMPTY));
        $total_sec  = max(15, (int) round(($word_count / 135) * 60));
        $duration   = sprintf('%02d:%02d', (int) floor($total_sec / 60), $total_sec % 60);

        return [
            'success'            => true,
            'post_id'            => $post_id,
            'title'              => $post->post_title,
            'estimated_duration' => $duration,
            'word_count'         => $word_count,
            'prompt'             => $final_text,
        ];
    }

    /**
     * Use the default AI provider to create a concise ~3-minute podcast-style Persian spoken summary.
     */
    public static function build_summary_script(int $post_id): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $speech_text = self::extract_speech_text($post);
        $trimmed     = mb_substr($speech_text, 0, 10000, 'UTF-8');

        $provider = Provider_Factory::get_default();
        if (!$provider) {
            return ['success' => false, 'message' => 'هیچ ارائه‌دهنده هوش مصنوعی فعالی در پلاگین تنظیم نشده است.'];
        }

        $ai_prompt = "تو گوینده و نویسنده پادکست‌های کوتاه فناوری برای وبلاگ زبراکد هستی.\n"
            . "مقاله زیر را به یک **خلاصه صوتی ۳ دقیقه‌ای (حدود ۳۸۰ تا ۴۵۰ کلمه)** به زبان فارسی روان، طبیعی و شنیداری تبدیل کن.\n"
            . "قوانین بسیار مهم برای تلفظ صحیح توسط هوش مصنوعی:\n"
            . "- تمام علائم نگارشی فارسی (ویرگول «،»، نقطه «.»، نقطه‌ویرگول «؛» و علامت سؤال «؟») و اعراب‌گذاریِ کلماتِ حساس (مثل «زِبراکُد»، «وِبلاگ»، «سِروِر»، «کِلایِنت»، «هِدِر») را دقیق بگذار تا هوش مصنوعی آن‌ها را اشتباه تلفظ نکند.\n"
            . "- نیم‌فاصله‌ها (مثل «می‌شود»، «نمی‌کند»، «برنامه‌نویسی»، «های») را کاملاً رعایت کن.\n"
            . "- کلمات و اصطلاحات انگلیسی را به صورت آوایی و خوانا به فارسی بنویس (مثلاً: ایکس‌اس‌اس، سی‌اس‌آراف، اس‌کیو‌ال، اچ‌تی‌تی‌پی‌اس، جِی‌دبلیو‌تی، نکست‌جی‌اس) و هیچ کلمه انگلیسی یا کد یا لینک در متن نگذار.\n"
            . "- بدون عنوان مارک‌داون، بدون ستاره *، بدون بولت و بدون ایموجی بنویس.\n"
            . "- با یک جمله خوشامدگویی کوتاه شروع کن و با یک جمع‌بندی کوتاه تمام کن.\n\n"
            . "متن مقاله:\n" . $trimmed;

        try {
            $res = $provider->generate($ai_prompt, ['max_tokens' => 1500, 'temperature' => 0.4]);
            $script = trim((string) ($res['text'] ?? ''));
            $script = preg_replace('/[*#`_]+/u', '', $script);
            $script = self::apply_persian_diacritics(trim($script));

            if ($script === '') {
                return ['success' => false, 'message' => 'پاسخی از هوش مصنوعی دریافت نشد.'];
            }

            $word_count = count(preg_split('/\s+/u', $script, -1, PREG_SPLIT_NO_EMPTY));
            $total_sec  = max(15, (int) round(($word_count / 135) * 60));
            $duration   = sprintf('%02d:%02d', (int) floor($total_sec / 60), $total_sec % 60);

            return [
                'success'            => true,
                'post_id'            => $post_id,
                'title'              => $post->post_title,
                'estimated_duration' => $duration,
                'word_count'         => $word_count,
                'prompt'             => $script,
            ];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => 'خطا در تولید خلاصه صوتی: ' . $e->getMessage()];
        }
    }

    /**
     * Save a manually uploaded audio file (to ArvanCloud S3 or local uploads) or external audio URL.
     */
    public static function save_manual_audio(int $post_id, string $audio_url, string $duration = ''): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $clean_url = esc_url_raw(trim($audio_url));
        if ($clean_url === '') {
            return ['success' => false, 'message' => 'آدرس فایل صوتی نامعتبر است.'];
        }

        $speech_text = self::extract_speech_text($post);
        $word_count  = count(preg_split('/\s+/u', $speech_text, -1, PREG_SPLIT_NO_EMPTY));
        $total_sec   = max(15, (int) round(($word_count / 135) * 60));
        $fallback_dur = sprintf('%02d:%02d', (int) floor($total_sec / 60), $total_sec % 60);

        $clean_dur = preg_match('/^\d{1,2}:\d{2}$/', trim($duration)) ? trim($duration) : $fallback_dur;

        update_post_meta($post_id, self::META_AUDIO_URL, $clean_url);
        update_post_meta($post_id, self::META_DURATION, $clean_dur);
        update_post_meta($post_id, self::META_GENERATED, current_time('mysql'));

        return [
            'success'        => true,
            'audio_url'      => $clean_url,
            'audio_duration' => $clean_dur,
            'message'        => 'لینک صوتی مقاله با موفقیت ثبت شد.',
        ];
    }

    /**
     * Upload a manual audio file (e.g. NotebookLM MP3/WAV/M4A) directly to ArvanCloud S3 (or local uploads) and save meta.
     */
    public static function upload_manual_file(int $post_id, array $file, string $duration = ''): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        if (empty($file) || !isset($file['error']) || (int) $file['error'] !== UPLOAD_ERR_OK || empty($file['tmp_name'])) {
            return ['success' => false, 'message' => 'آپلود فایل با خطا مواجه شد یا فایلی ارسال نشده است.'];
        }

        $max_bytes = 25 * 1024 * 1024; // 25 MB
        $size_bytes = (int) ($file['size'] ?? filesize($file['tmp_name']));
        if ($size_bytes <= 0 || $size_bytes > $max_bytes) {
            return ['success' => false, 'message' => 'حجم فایل صوتی باید بین ۱ بایت تا ۲۵ مگابایت باشد.'];
        }

        $orig_name = (string) ($file['name'] ?? 'audio.mp3');
        $ext = strtolower(pathinfo($orig_name, PATHINFO_EXTENSION));
        $mime_map = [
            'mp3' => 'audio/mpeg',
            'wav' => 'audio/wav',
            'm4a' => 'audio/mp4',
            'ogg' => 'audio/ogg',
        ];
        if (!isset($mime_map[$ext])) {
            return ['success' => false, 'message' => 'فرمت مجاز فقط MP3، WAV، M4A یا OGG است.'];
        }

        if (empty($file['tmp_name']) || !is_uploaded_file((string) $file['tmp_name'])) {
            return ['success' => false, 'message' => 'فایل آپلودشده معتبر نیست.'];
        }

        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo) {
                $detected_mime = (string) finfo_file($finfo, (string) $file['tmp_name']);
                finfo_close($finfo);
                $allowed_mimes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mp4', 'audio/x-m4a', 'audio/ogg', 'application/ogg', 'application/octet-stream'];
                if ($detected_mime !== '' && !in_array($detected_mime, $allowed_mimes, true)) {
                    return ['success' => false, 'message' => 'نوع محتوای فایل صوتی معتبر نیست (' . $detected_mime . ').'];
                }
            }
        }

        $binary = file_get_contents($file['tmp_name']);
        if ($binary === false || $binary === '') {
            return ['success' => false, 'message' => 'خطا در خواندن فایل آپلودشده.'];
        }

        $settings = self::get_settings();
        $slug = sanitize_title($post->post_name) ?: ('post-' . $post_id);
        $filename = $slug . '-' . $post_id . '-' . time() . '.' . $ext;
        $content_type = $mime_map[$ext];

        $use_s3 = !empty($settings['s3_enabled'])
            && !empty($settings['s3_bucket'])
            && !empty($settings['s3_access_key'])
            && !empty($settings['s3_secret_key']);

        if ($use_s3) {
            $upload = self::upload_to_s3($settings, 'audio/' . $filename, $binary, $content_type);
            if (empty($upload['success'])) {
                return $upload;
            }
            $audio_url = $upload['url'];
            $storage   = 'arvan_s3';
        } else {
            $upload_dir = wp_upload_dir();
            $audio_dir  = trailingslashit($upload_dir['basedir']) . 'omni-audio';
            if (!file_exists($audio_dir)) {
                wp_mkdir_p($audio_dir);
            }
            $file_path = trailingslashit($audio_dir) . $filename;
            if (file_put_contents($file_path, $binary) === false) {
                return ['success' => false, 'message' => 'خطا در ذخیره فایل صوتی روی هاست وردپرس.'];
            }
            $audio_url = trailingslashit($upload_dir['baseurl']) . 'omni-audio/' . $filename;
            $storage   = 'local';
        }

        $clean_dur = trim($duration);
        if (!preg_match('/^\d{1,2}:\d{2}$/', $clean_dur)) {
            $clean_dur = '03:00';
        }

        update_post_meta($post_id, self::META_AUDIO_URL, esc_url_raw($audio_url));
        update_post_meta($post_id, self::META_DURATION, $clean_dur);
        update_post_meta($post_id, self::META_GENERATED, current_time('mysql'));

        return [
            'success'        => true,
            'post_id'        => $post_id,
            'audio_url'      => $audio_url,
            'audio_duration' => $clean_dur,
            'storage'        => $storage,
            'size_kb'        => (int) round(strlen($binary) / 1024),
            'message'        => 'فایل صوتی با موفقیت آپلود و به مقاله متصل شد.',
        ];
    }
}
