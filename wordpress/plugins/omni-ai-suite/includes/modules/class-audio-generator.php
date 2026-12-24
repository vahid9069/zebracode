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
    public const OPTION_SETTINGS       = 'omni_ai_audio_settings';
    public const META_AUDIO_URL        = '_omni_ai_audio_url';
    public const META_DURATION         = '_omni_ai_audio_duration';
    public const META_GENERATED        = '_omni_ai_audio_generated_at';
    public const META_REVIEW_AUDIO_URL = '_omni_ai_review_audio_url';
    public const META_REVIEW_DURATION  = '_omni_ai_review_audio_duration';
    public const META_REVIEW_GENERATED = '_omni_ai_review_audio_generated_at';

    /**
     * Resolve post meta keys for a given audio track ('summary' or 'review').
     */
    public static function get_track_meta_keys(string $track = 'summary'): array {
        if ($track === 'review') {
            return [
                'track'     => 'review',
                'url'       => self::META_REVIEW_AUDIO_URL,
                'duration'  => self::META_REVIEW_DURATION,
                'generated' => self::META_REVIEW_GENERATED,
                'label'     => 'نقد و بررسی عمیق',
            ];
        }

        return [
            'track'     => 'summary',
            'url'       => self::META_AUDIO_URL,
            'duration'  => self::META_DURATION,
            'generated' => self::META_GENERATED,
            'label'     => 'خلاصه مقاله',
        ];
    }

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

        $plain = self::normalize_persian_speech($plain);
        $title = self::normalize_persian_speech($title);
        return $title . ".\n\n" . $plain;
    }

    /**
     * Extract clean, speakable Persian text from a WordPress post (replacing code blocks).
     */
    public static function extract_speech_text(\WP_Post $post): string {
        return self::extract_clean_text($post, true);
    }

    /**
     * Apply complete phonetic transcription (صامت‌گذاری / آوانویسی), Persian diacritics (اعراب‌گذاری),
     * and punctuation normalization for accurate TTS and NotebookLM pronunciation.
     */
    public static function normalize_persian_speech(string $text): string {
        $text = self::apply_phonetic_transcription($text);
        $text = self::apply_persian_diacritics($text);
        $text = str_replace([',', ';', '?'], ['،', '؛', '؟'], $text);
        $text = preg_replace('/\.{2,}/', '.', $text);
        return $text;
    }

    /**
     * Replace English technical terms, acronyms, and SQL/web keywords with accurate Persian phonetic spellings + diacritics.
     */
    public static function apply_phonetic_transcription(string $text): string {
        $phonetic_map = [
            // Multi-word & compound terms first
            '/\bPRIMARY\s+KEY\b/i'     => 'کِلیدِ اَصلی',
            '/\bFOREIGN\s+KEY\b/i'     => 'کِلیدِ خارِجی',
            '/\bType\s+Inference\b/i'  => 'اِستِنتاجِ نُوعِ داده',
            '/\bZero\s+Network\s+Round-?Trips?\b/i' => 'بِدونِ رَفت‌و‌بَرگَشتِ شَبَکه',
            '/\bCI\/CD\b/i'            => 'سی‌آی‌سی‌دی',
            '/\bNext\.js\b/i'          => 'نِکست‌جِی‌اِس',
            '/\bNode\.js\b/i'          => 'نُود‌جِی‌اِس',
            '/\bVue\.js\b/i'           => 'ویو‌جِی‌اِس',
            '/\bReact\.js\b/i'         => 'ری‌اَکت‌جِی‌اِس',
            '/\bSHA-?256\b/i'          => 'شا دویست‌وپَنجاه‌و‌شِش',
            '/\bUTF-?8\b/i'            => 'یو‌تی‌اِف هَشت',

            // Databases & SQL
            '/\bPostgreSQL\b/i'        => 'پُست‌گِرِس‌کیو‌اِل',
            '/\bMySQL\b/i'             => 'مای‌اِس‌کیو‌اِل',
            '/\bMongoDB\b/i'           => 'مُونگو‌دی‌بی',
            '/\bSQLite\b/i'            => 'اِس‌کیو‌لایت',
            '/\bNoSQL\b/i'             => 'نُو‌اِس‌کیو‌اِل',
            '/\bSQLi\b/i'              => 'اِس‌کیو‌اِل اینجِکشِن',
            '/\bRedis\b/i'             => 'رِدیس',
            '/\bSQL\b/i'               => 'اِس‌کیو‌اِل',
            '/\bDDL\b/i'               => 'دی‌دی‌اِل',
            '/\bDML\b/i'               => 'دی‌اِم‌اِل',
            '/\bORM\b/i'               => 'اُ‌آر‌اِم',
            '/\bCRUD\b/i'              => 'کِراد',
            '/\bVARCHAR\b/i'           => 'وَرکَر',
            '/\bDATETIME\b/i'          => 'دِیت‌تایم',
            '/\bTIMESTAMP\b/i'         => 'تایم‌اِستَمپ',
            '/\bBIGINT\b/i'            => 'بیگ‌اینت',
            '/\bDECIMAL\b/i'           => 'دِسیمال',
            '/\bBOOLEAN\b/i'           => 'بولین',
            '/\bINT\b/'                => 'اینت',
            '/\bNULL\b/'               => 'نال',
            '/\bINDEX\b/i'             => 'ایندِکس',
            '/\bSCHEMA\b/i'            => 'اِسکیما',

            // Web, Network & Protocols
            '/\bHTTPS\b/i'             => 'اِچ‌تی‌تی‌پی‌اِس',
            '/\bHTTP\b/i'              => 'اِچ‌تی‌تی‌پی',
            '/\bWebSocket\b/i'         => 'وِب‌سُوکِت',
            '/\bWebhook\b/i'           => 'وِب‌هُوک',
            '/\bGraphQL\b/i'           => 'گِراف‌کیو‌اِل',
            '/\bgRPC\b/i'              => 'جی‌آر‌پی‌سی',
            '/\bRESTful\b/i'           => 'رِست‌فول',
            '/\bREST\b/'               => 'رِست',
            '/\bCORS\b/i'              => 'کُورس',
            '/\bCDN\b/i'               => 'سی‌دی‌اِن',
            '/\bDNS\b/i'               => 'دی‌اِن‌اِس',
            '/\bTCP\b/i'               => 'تی‌سی‌پی',
            '/\bUDP\b/i'               => 'یو‌دی‌پی',
            '/\bSSH\b/i'               => 'اِس‌اِس‌اِچ',
            '/\bVPN\b/i'               => 'وی‌پی‌اِن',
            '/\bIPv4\b/i'              => 'آی‌پی وِرجِنِ چَهار',
            '/\bIPv6\b/i'              => 'آی‌پی وِرجِنِ شِش',
            '/\bIP\b/'                 => 'آی‌پی',

            // Security
            '/\bSSL\b/i'               => 'اِس‌اِس‌اِل',
            '/\bTLS\b/i'               => 'تی‌اِل‌اِس',
            '/\bXSS\b/i'               => 'ایکس‌اِس‌اِس',
            '/\bCSRF\b/i'              => 'سی‌اِس‌آر‌اِف',
            '/\bCSP\b/i'               => 'سی‌اِس‌پی',
            '/\bJWT\b/i'               => 'جِی‌دَبلیو‌تی',
            '/\bOAuth\b/i'             => 'اُ‌آث',
            '/\bHMAC\b/i'              => 'اِچ‌مَک',
            '/\bOWASP\b/i'             => 'اُواسپ',
            '/\bDDoS\b/i'              => 'دی‌داس',
            '/\bWAF\b/i'               => 'وَف',
            '/\bAES\b/'                => 'اِی‌ای‌اِس',
            '/\bRSA\b/'                => 'آر‌اِس‌اِی',
            '/\bMFA\b/i'               => 'اِم‌اِف‌اِی',
            '/\b2FA\b/i'               => 'اِحرازِ هُویَّتِ دو مَرحَله‌ای',
            '/\bRBAC\b/i'              => 'آر‌بَک',

            // Data Formats & Encoding
            '/\bJSON\b/i'              => 'جِیسون',
            '/\bYAML\b/i'              => 'یامِل',
            '/\bTOML\b/i'              => 'تامِل',
            '/\bXML\b/i'               => 'ایکس‌اِم‌اِل',
            '/\bCSV\b/i'               => 'سی‌اِس‌وی',
            '/\bBase64\b/i'            => 'بِیسِ شَصت‌و‌چَهار',
            '/\bUUID\b/i'              => 'یو‌یو‌آی‌دی',
            '/\bRegex\b/i'             => 'رِجِکس',
            '/\bRegExp\b/i'            => 'رِجِکس',
            '/\bMarkdown\b/i'          => 'مارک‌داون',

            // Frontend, Languages & Architecture
            '/\bJavaScript\b/i'        => 'جاوا‌اِسکریپت',
            '/\bTypeScript\b/i'        => 'تایپ‌اِسکریپت',
            '/\bHTML5?\b/i'            => 'اِچ‌تی‌اِم‌اِل',
            '/\bSCSS\b/i'              => 'اِس‌سی‌اِس‌اِس',
            '/\bCSS3?\b/i'             => 'سی‌اِس‌اِس',
            '/\bTailwind\b/i'          => 'تِیل‌ویند',
            '/\bReact\b/i'             => 'ری‌اَکت',
            '/\bAngular\b/i'           => 'اَنگولار',
            '/\bSvelte\b/i'            => 'اِسوِلت',
            '/\bPython\b/i'            => 'پایتون',
            '/\bPHP\b/i'               => 'پی‌اِچ‌پی',
            '/\bGolang\b/i'            => 'گُولَنگ',
            '/\bRust\b/i'              => 'راست',
            '/\bJava\b/i'              => 'جاوا',
            '/\bDOM\b/'                => 'دام',
            '/\bSSR\b/i'               => 'اِس‌اِس‌آر',
            '/\bCSR\b/i'               => 'سی‌اِس‌آر',
            '/\bSSG\b/i'               => 'اِس‌اِس‌جی',
            '/\bISR\b/i'               => 'آی‌اِس‌آر',
            '/\bPWA\b/i'               => 'پی‌دَبلیو‌اِی',
            '/\bSPA\b/i'               => 'اِس‌پی‌اِی',
            '/\bSEO\b/i'               => 'سِئو',
            '/\bLCP\b/i'               => 'اِل‌سی‌پی',
            '/\bCLS\b/i'               => 'سی‌اِل‌اِس',
            '/\bINP\b/i'               => 'آی‌اِن‌پی',
            '/\bAPI\b/i'               => 'اِی‌پی‌آی',
            '/\bSDK\b/i'               => 'اِس‌دی‌کِی',
            '/\bCLI\b/i'               => 'سی‌اِل‌آی',
            '/\bURL\b/i'               => 'آدرِسِ اینتِرنِتی',
            '/\bURI\b/i'               => 'یو‌آر‌آی',
            '/\bUI\/UX\b/i'            => 'یو‌آی و یو‌ایکس',
            '/\bUI\b/'                 => 'یو‌آی',
            '/\bUX\b/'                 => 'یو‌ایکس',

            // DevOps, Infra & AI
            '/\bKubernetes\b/i'        => 'کوبِرنِتیس',
            '/\bDocker\b/i'            => 'داکِر',
            '/\bNginx\b/i'             => 'اِنجین‌ایکس',
            '/\bApache\b/i'            => 'آپاچی',
            '/\bLinux\b/i'             => 'لینوکس',
            '/\bGitHub\b/i'            => 'گیت‌هاب',
            '/\bGitLab\b/i'            => 'گیت‌لَب',
            '/\bGit\b/'                => 'گیت',
            '/\bAWS\b/'                => 'اِی‌دَبلیو‌اِس',
            '/\bS3\b/'                 => 'اِس‌سِه',
            '/\bCPU\b/i'               => 'سی‌پی‌یو',
            '/\bGPU\b/i'               => 'جی‌پی‌یو',
            '/\bRAM\b/'                => 'رَم',
            '/\bSSD\b/i'               => 'اِس‌اِس‌دی',
            '/\bLLM\b/i'               => 'اِل‌اِل‌اِم',
            '/\bTTS\b/i'               => 'تی‌تی‌اِس',
            '/\bAI\b/'                 => 'هوشِ مَصنوعی',
            '/\bNotebookLM\b/i'        => 'نُوت‌بوک‌اِل‌اِم',
            '/\bWordPress\b/i'         => 'وُردپِرِس',
            '/\bZebraCode\b/i'         => 'زِبراکُد',
        ];

        return (string) preg_replace(array_keys($phonetic_map), array_values($phonetic_map), $text);
    }

    /**
     * Add comprehensive Persian diacritics (اعراب‌گذاری کامل) to brand names, technical loanwords,
     * and ambiguous Persian words using Unicode-safe word boundaries so substrings are never corrupted.
     */
    public static function apply_persian_diacritics(string $text): string {
        // Multi-word expressions first (exact safe match)
        $phrases = [
            'زبرا کد'      => 'زِبراکُد',
            'احراز هویت'   => 'اِحرازِ هُویَّت',
            'پایگاه داده'  => 'پایگاهِ داده',
            'نرم‌افزار'     => 'نَرم‌اَفزار',
            'نرم افزار'    => 'نَرم‌اَفزار',
            'کلاینت‌ساید'   => 'کِلایِنت‌ساید',
            'کلاینت ساید'  => 'کِلایِنت‌ساید',
            'سرورساید'     => 'سِروِرساید',
            'سرور ساید'    => 'سِروِرساید',
            'فرانت‌اند'     => 'فِرانت‌اِند',
            'فرانت اند'    => 'فِرانت‌اِند',
            'بک‌اند'        => 'بَک‌اِند',
            'بک اند'       => 'بَک‌اِند',
            'فول‌استک'      => 'فول‌اِستَک',
            'میدل‌ور'       => 'میدِل‌وِر',
            'فریم‌ورک'      => 'فِریم‌وُرک',
            'وب‌سوکت'       => 'وِب‌سُوکِت',
            'وب‌هوک'        => 'وِب‌هُوک',
            'چک‌لیست'       => 'چِک‌لیست',
            'بهینه‌سازی'    => 'بِهینه‌سازی',
            'فشرده‌سازی'    => 'فِشُرده‌سازی',
            'مدل‌سازی'      => 'مُدِل‌سازی',
            'مقیاس‌پذیری'   => 'مِقیاس‌پَذیری',
            'اعتبارسنجی'   => 'اِعتِبارسَنجی',
            'رمزنگاری'     => 'رَمزنِگاری',
            'اعراب‌گذاری'   => 'اِعراب‌گُذاری',
            'صامت‌گذاری'    => 'صامِت‌گُذاری',
            'برنامه‌نویسی'  => 'بَرنامه‌نِویسی',
            'برنامه‌نویس'   => 'بَرنامه‌نِویس',
        ];
        $text = str_replace(array_keys($phrases), array_values($phrases), $text);

        // Single-word dictionary with Persian-aware boundaries (allows common suffixes like ها، ی، ان، ش، ت، م)
        $words = [
            'زبراکد'      => 'زِبراکُد',
            'وردپرس'      => 'وُردپِرِس',
            'سرورلس'      => 'سِروِرلِس',
            'میکروسرویس'  => 'میکروسِرویس',
            'مونولیت'     => 'مُونولیت',
            'سرور'        => 'سِروِر',
            'کلاینت'      => 'کِلایِنت',
            'هدر'         => 'هِدِر',
            'متد'         => 'مِتُد',
            'توکن'        => 'تُکِن',
            'دیتابیس'     => 'دِیتابِیس',
            'اسکیما'      => 'اِسکیما',
            'کوئری'       => 'کُوئِری',
            'پرامپت'      => 'پِرامپت',
            'رندر'        => 'رِندِر',
            'کوکی'        => 'کُوکی',
            'سشن'         => 'سِشِن',
            'اسکریپت'     => 'اِسکریپت',
            'پلاگین'      => 'پِلاگین',
            'اندپوینت'    => 'اِندپُوینت',
            'پیلود'       => 'پِی‌لُود',
            'ترافیک'      => 'تِرافیک',
            'پروکسی'      => 'پُروکسی',
            'دپلوی'       => 'دِپلُوی',
            'پرفورمنس'    => 'پِرفورمَنس',
            'کامپوننت'    => 'کامپونِنت',
            'استیت'       => 'اِستِیت',
            'هوک'         => 'هُوک',
            'پراپ'        => 'پِراپ',
            'روتر'        => 'رُوتِر',
            'کرون'        => 'کِرُون',
            'بافر'        => 'بافِر',
            'استریم'      => 'اِستریم',
            'سوکت'        => 'سُوکِت',
            'کانتینر'     => 'کانتِینِر',
            'کلاستر'      => 'کِلاستِر',
            'متریک'       => 'مِتریک',
            'پارسر'       => 'پارسِر',
            'اینترفیس'    => 'اینتِرفِیس',
            'جنریک'       => 'جِنِریک',
            'آبجکت'       => 'آبجِکت',
            'کلاس'        => 'کِلاس',
            'اینستنس'     => 'اینستَنس',
            'فایروال'     => 'فایِروال',
            'پروتکل'      => 'پُروتُکُل',
            'مرورگر'      => 'مُرورگَر',
            'پیکربندی'    => 'پِیکَربَندی',
            'استقرار'     => 'اِستِقرار',
            'نشست'        => 'نِشَست',
            'بستر'        => 'بَستَر',
            'دامنه'       => 'دامَنه',
            'هش'          => 'هَش',
            'کش'          => 'کَش',
            'تست'         => 'تِست',
            'لاگ'         => 'لاگ',
            'نانس'        => 'نانْس',
            'ابزار'       => 'اَبزار',
            'اپلیکیشن'    => 'اَپلیکِیشن',
            'وبلاگ'       => 'وِبلاگ',
            'پادکست'      => 'پادکَست',
            'معماری'      => 'مِعماری',
            'امنیت'       => 'اَمنیَت',
            'مجوز'        => 'مُجَوِّز',
            'کلید'        => 'کِلید',
            'امضا'        => 'اِمضا',
            'گواهی'       => 'گَواهی',
            'متغیر'       => 'مُتِغَیِّر',
            'تابع'        => 'تابِع',
            'خطا'         => 'خَطا',
            'استثنا'      => 'اِستِثنا',
            'مقایسه'      => 'مُقایِسه',
            'بررسی'       => 'بَررِسی',
            'تحلیل'       => 'تَحلیل',
            'انتقادی'     => 'اِنتِقادی',
            'نقد'         => 'نَقد',
            'عمیق'        => 'عَمیق',
            'مسئله'       => 'مَسئَله',
            'چالش'        => 'چالِش',
            'نتیجه'       => 'نَتیجه',
            'مهاجرت'      => 'مُهاجِرَت',
            'مستندات'     => 'مُستَنَدات',
            'تولید'       => 'تُولید',
            'پروداکشن'    => 'پُروداکشِن',
            'الگوریتم'    => 'اَلگوریتم',
            'ساختار'      => 'ساختار',
            'فرآیند'      => 'فَرآیَند',
            'فرایند'      => 'فَرایَند',
            'استنتاج'     => 'اِستِنتاج',
            'تلفظ'        => 'تَلَفُّظ',
            'محدودیت'     => 'مَحدودیَّت',
            'مزایا'       => 'مَزایا',
            'معایب'       => 'مَعایِب',
            'جایگزین'     => 'جایگُزین',
            'عملیاتی'     => 'عَمَلیاتی',
            'کاربردی'     => 'کاربُردی',
            'مقاله'       => 'مَقاله',
            'خلاصه'       => 'خُلاصه',
        ];

        $patterns = [];
        $replacements = [];
        foreach ($words as $plain_word => $diacritized) {
            $patterns[] = '/(?<![\p{L}\p{N}\x{200C}])' . preg_quote($plain_word, '/') . '(?=(?:های|ها|ی|ای|ش|ت|م|شان|تان|مان)?(?![\p{L}\p{N}]))/u';
            $replacements[] = $diacritized;
        }

        return (string) preg_replace($patterns, $replacements, $text);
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
            $upload = self::upload_to_s3($settings, 'audio/summary/' . $filename, $audio_binary, $content_type);
            if (empty($upload['success'])) {
                return $upload;
            }
            $audio_url = $upload['url'];
            $storage = 'arvan_s3';
        } else {
            $upload_dir = wp_upload_dir();
            $audio_dir = trailingslashit($upload_dir['basedir']) . 'omni-audio/summary';
            if (!file_exists($audio_dir)) {
                wp_mkdir_p($audio_dir);
            }
            $file_path = trailingslashit($audio_dir) . $filename;
            if (file_put_contents($file_path, $audio_binary) === false) {
                return ['success' => false, 'message' => 'خطا در ذخیره فایل صوتی روی هاست وردپرس.'];
            }
            $audio_url = trailingslashit($upload_dir['baseurl']) . 'omni-audio/summary/' . $filename;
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

    public static function delete_for_post(int $post_id, string $track = 'summary'): array {
        if ($track === 'all') {
            delete_post_meta($post_id, self::META_AUDIO_URL);
            delete_post_meta($post_id, self::META_DURATION);
            delete_post_meta($post_id, self::META_GENERATED);
            delete_post_meta($post_id, self::META_REVIEW_AUDIO_URL);
            delete_post_meta($post_id, self::META_REVIEW_DURATION);
            delete_post_meta($post_id, self::META_REVIEW_GENERATED);
            return ['success' => true, 'message' => 'تمام نسخه‌های صوتی مقاله حذف شدند.'];
        }

        $meta = self::get_track_meta_keys($track);
        delete_post_meta($post_id, $meta['url']);
        delete_post_meta($post_id, $meta['duration']);
        delete_post_meta($post_id, $meta['generated']);

        $msg = $meta['track'] === 'review'
            ? 'نسخه صوتی «نقد و بررسی عمیق» از مقاله حذف شد.'
            : 'نسخه صوتی «خلاصه مقاله» از مقاله حذف شد.';
        return ['success' => true, 'message' => $msg];
    }

    /**
     * Build full clean source text (natural Persian without dense diacritics to prevent choppy NotebookLM speech,
     * with targeted brand pronunciation fix for «زِبراکُد») and two Focus prompts tailored for Google NotebookLM:
     * 1) Short Summary (Deep Dive / Short)
     * 2) Deep Dive critical review (Deep Dive / Long ~20-22 min)
     */
    public static function build_notebooklm_payload(int $post_id): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        // Keep source text clean & natural for NotebookLM (dense diacritics cause choppy/stuttering speech),
        // and only apply targeted pronunciation diacritics to the brand name «زِبراکُد».
        $source_text = self::extract_clean_text($post, false);
        $source_text = self::apply_brand_pronunciation($source_text);

        $raw_title   = trim(wp_strip_all_tags((string) $post->post_title));
        $clean_title = self::apply_brand_pronunciation($raw_title);

        $focus_prompt = "بر اساس مقاله «{$clean_title}»، یک خلاصه صوتی کوتاه، روان و کاربردی (حالت Brief، حدود ۲ تا ۳ دقیقه) به زبان فارسی محاوره‌ای و پیوسته بسازید.\n"
            . "موارد الزامی:\n"
            . "- در همان شروع کوتاه، صریح اعلام کنید که این خلاصه صوتیِ مقاله «{$clean_title}» از وبلاگ زِبراکُد است.\n"
            . "- بدون مقدمه‌چینی طولانی و حاشیه‌روی، مستقیم سراغ اصل موضوع، راهکارهای کلیدی، اشتباهات رایج و چک‌لیست اجرایی مقاله بروید.\n"
            . "- نام برند «زِبراکُد» (ZebraCode) را دقیق و به صورت «زِبرا-کُد» تلفظ کنید.\n"
            . "- در پایان، شنوندگان را به مطالعه متن کامل مقاله «{$clean_title}» و بررسی مثال‌ها، کدها و ابزارهای مرتبط در وبلاگ زِبراکُد دعوت کنید.";

        $deep_dive_focus_prompt = "بر اساس متن کامل مقاله «{$clean_title}»، یک پادکست تحلیلی و نقد و بررسی عمیق (حالت Deep Dive با طول Long، حدود ۲۰ تا ۲۲ دقیقه) به زبان فارسی روان، محاوره‌ای، پیوسته و تخصصی بسازید.\n"
            . "محورهای الزامی گفت‌وگو:\n"
            . "- در همان ابتدای گفت‌وگو، صریح اعلام کنید که این قسمت، نقد و بررسی عمیقِ مقاله «{$clean_title}» از وبلاگ زِبراکُد است.\n"
            . "- به‌جای خلاصه‌گویی ساده یا تکرار متن مقاله، موضوع را به‌طور عمیق نقد و بررسی کنید و چرایی اهمیت آن را در پروژه‌های واقعی پروداکشن بشکافید.\n"
            . "- مزایا، محدودیت‌ها، نقاط ضعف احتمالی، ریسک‌های امنیتی یا کارایی، و تله‌های رایج پیاده‌سازی را با نگاه انتقادی بررسی کنید.\n"
            . "- رویکرد مقاله را با روش‌ها و ابزارهای جایگزین مقایسه کنید و بگویید چه زمانی استفاده از این روش تصمیم درستی است و چه زمانی نباید سراغ آن رفت.\n"
            . "- دو گوینده با هم چالش‌کشی فنی، پرسش و پاسخ و مثال‌های ملموس عملی داشته باشند تا شنونده دید مهندسی عمیق‌تری بگیرد.\n"
            . "- نام برند «زِبراکُد» (ZebraCode) را دقیق و به صورت «زِبرا-کُد» تلفظ کنید.\n"
            . "- در جمع‌بندی پایانی، نکات کلیدی تصمیم‌گیری را مرور کنید و شنوندگان را به مطالعه متن کامل مقاله «{$clean_title}» و استفاده از مثال‌ها و ابزارهای وبلاگ زِبراکُد دعوت کنید.";

        return [
            'success'                => true,
            'source_text'            => $source_text,
            'focus_prompt'           => $focus_prompt,
            'deep_dive_focus_prompt' => $deep_dive_focus_prompt,
        ];
    }

    /**
     * Apply targeted diacritics ONLY to the brand name so NotebookLM pronounces «زِبراکُد» accurately
     * without introducing dense diacritics that cause choppy audio synthesis.
     */
    public static function apply_brand_pronunciation(string $text): string {
        $text = preg_replace('/\bZebraCode\b/i', 'زِبراکُد', $text);
        return str_replace(['زبراکد', 'زبرا کد'], 'زِبراکُد', (string) $text);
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

        $ai_prompt = "تو گویَنده و نِویسَنده پادکَست‌هایِ کوتاهِ فَنّاوری بَرایِ وِبلاگِ زِبراکُد هَستی.\n"
            . "مَقاله زیر را بِه یِک **خُلاصه صُوتی ۳ دَقیقه‌ای (حُدودِ ۳۸۰ تا ۴۵۰ کَلَمه)** بِه زَبانِ فارسیِ رَوان، طَبیعی و شِنیداری تَبدیل کُن.\n"
            . "قَوانینِ بِسیار مُهِم بَرایِ اِعراب‌گُذاری و صامِت‌گُذاریِ کامِل جَهَتِ تَلَفُّظِ دَقیق تَوَسُّطِ هوشِ مَصنوعی:\n"
            . "- تَمامِ کَلَماتِ فارسیِ حَسّاس، وَصفی، کَسره‌هایِ اِضافه و اِصطِلاحاتِ فَنّی را بِه‌طورِ کامِل اِعراب‌گُذاری کُن (فَتحه، کَسره، ضَمّه، تَشدید و سُکون) تا هیچ کَلَمه‌ای اِشتِباه خوانده نَشَوَد (مَثَلاً: «زِبراکُد»، «وِبلاگ»، «سِروِر»، «کِلایِنت»، «هِدِر»، «دِیتابِیس»، «اِسکیما»، «تَحلیل»، «بَررِسی»، «اَمنیَّت»).\n"
            . "- تَمامِ عَلائِمِ نِگارِشیِ فارسی (ویرگول «،»، نُقطه «.»، نُقطه‌ویرگول «؛» و عَلامَتِ سُؤال «؟») و نیم‌فاصِله‌ها (مِثلِ «می‌شَوَد»، «نِمی‌کُنَد»، «بَرنامه‌نِویسی»، «های») را کامِلاً رِعایَت کُن.\n"
            . "- تَمامِ کَلَمات و اِصطِلاحاتِ اِنگلیسی را بِه‌صورَتِ صامِت‌گُذاری و آوانِویسیِ دَقیقِ فارسی هَمراه با اِعراب بِنِویس (مَثَلاً: مای‌اِس‌کیو‌اِل، جِیسون، ایکس‌اِس‌اِس، سی‌اِس‌آر‌اِف، اِس‌کیو‌اِل، اِچ‌تی‌تی‌پی‌اِس، جِی‌دَبلیو‌تی، نِکست‌جِی‌اِس) و هیچ کَلَمه اِنگلیسی یا کُد یا لینک دَر مَتن نَگُذار.\n"
            . "- بِدونِ عُنوانِ مارک‌داون، بِدونِ سِتاره *، بِدونِ بولِت و بِدونِ ایموجی بِنِویس.\n"
            . "- دَر هَمان شُروعِ کوتاه، صَریح بِگو کِه این خُلاصه صُوتیِ مَقاله «" . self::normalize_persian_speech(trim(wp_strip_all_tags((string) $post->post_title))) . "» اَز وِبلاگِ زِبراکُد اَست و دَر پایان، شِنَوَنده را بِه مُطالِعه مَتنِ کامِلِ هَمین مَقاله دَر وِبلاگِ زِبراکُد دَعوَت کُن.\n\n"
            . "مَتنِ مَقاله:\n" . $trimmed;

        try {
            $res = $provider->generate($ai_prompt, ['max_tokens' => 1800, 'temperature' => 0.35]);
            $script = trim((string) ($res['text'] ?? ''));
            $script = preg_replace('/[*#`_]+/u', '', $script);
            $script = self::normalize_persian_speech(trim($script));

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
    public static function save_manual_audio(int $post_id, string $audio_url, string $duration = '', string $track = 'summary'): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        $clean_url = esc_url_raw(trim($audio_url));
        if ($clean_url === '') {
            return ['success' => false, 'message' => 'آدرس فایل صوتی نامعتبر است.'];
        }

        $meta = self::get_track_meta_keys($track);
        if ($meta['track'] === 'review') {
            $fallback_dur = '22:00';
        } else {
            $speech_text = self::extract_speech_text($post);
            $word_count  = count(preg_split('/\s+/u', $speech_text, -1, PREG_SPLIT_NO_EMPTY));
            $total_sec   = max(15, (int) round(($word_count / 135) * 60));
            $fallback_dur = sprintf('%02d:%02d', (int) floor($total_sec / 60), $total_sec % 60);
        }

        $clean_dur = preg_match('/^\d{1,3}:\d{2}$/', trim($duration)) ? trim($duration) : $fallback_dur;

        update_post_meta($post_id, $meta['url'], $clean_url);
        update_post_meta($post_id, $meta['duration'], $clean_dur);
        update_post_meta($post_id, $meta['generated'], current_time('mysql'));

        return [
            'success'        => true,
            'track'          => $meta['track'],
            'audio_url'      => $clean_url,
            'audio_duration' => $clean_dur,
            'message'        => sprintf('لینک صوتی «%s» با موفقیت ثبت شد.', $meta['label']),
        ];
    }

    /**
     * Upload a manual audio file (e.g. NotebookLM MP3/WAV/M4A) directly to ArvanCloud S3 (or local uploads) and save meta.
     */
    public static function upload_manual_file(int $post_id, array $file, string $duration = '', string $track = 'summary'): array {
        $post = get_post($post_id);
        if (!($post instanceof \WP_Post) || $post->post_type !== 'post') {
            return ['success' => false, 'message' => 'مقاله مورد نظر پیدا نشد.'];
        }

        if (empty($file) || !isset($file['error']) || (int) $file['error'] !== UPLOAD_ERR_OK || empty($file['tmp_name'])) {
            return ['success' => false, 'message' => 'آپلود فایل با خطا مواجه شد یا فایلی ارسال نشده است.'];
        }

        $max_bytes = 100 * 1024 * 1024; // 100 MB (supports ~22-min Deep Dive podcasts)
        $size_bytes = (int) ($file['size'] ?? filesize($file['tmp_name']));
        if ($size_bytes <= 0 || $size_bytes > $max_bytes) {
            return ['success' => false, 'message' => 'حجم فایل صوتی باید بین ۱ بایت تا ۱۰۰ مگابایت باشد.'];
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

        $meta = self::get_track_meta_keys($track);
        $settings = self::get_settings();
        $slug = sanitize_title($post->post_name) ?: ('post-' . $post_id);
        $suffix = $meta['track'] === 'review' ? '-review' : '';
        $filename = $slug . '-' . $post_id . $suffix . '-' . time() . '.' . $ext;
        $content_type = $mime_map[$ext];

        $use_s3 = !empty($settings['s3_enabled'])
            && !empty($settings['s3_bucket'])
            && !empty($settings['s3_access_key'])
            && !empty($settings['s3_secret_key']);

        $folder = $meta['track'] === 'review' ? 'review' : 'summary';

        if ($use_s3) {
            $upload = self::upload_to_s3($settings, "audio/{$folder}/" . $filename, $binary, $content_type);
            if (empty($upload['success'])) {
                return $upload;
            }
            $audio_url = $upload['url'];
            $storage   = 'arvan_s3';
        } else {
            $upload_dir = wp_upload_dir();
            $audio_dir  = trailingslashit($upload_dir['basedir']) . "omni-audio/{$folder}";
            if (!file_exists($audio_dir)) {
                wp_mkdir_p($audio_dir);
            }
            $file_path = trailingslashit($audio_dir) . $filename;
            if (file_put_contents($file_path, $binary) === false) {
                return ['success' => false, 'message' => 'خطا در ذخیره فایل صوتی روی هاست وردپرس.'];
            }
            $audio_url = trailingslashit($upload_dir['baseurl']) . "omni-audio/{$folder}/" . $filename;
            $storage   = 'local';
        }

        $clean_dur = trim($duration);
        if (!preg_match('/^\d{1,3}:\d{2}$/', $clean_dur)) {
            $clean_dur = $meta['track'] === 'review' ? '22:00' : '03:00';
        }

        update_post_meta($post_id, $meta['url'], esc_url_raw($audio_url));
        update_post_meta($post_id, $meta['duration'], $clean_dur);
        update_post_meta($post_id, $meta['generated'], current_time('mysql'));

        return [
            'success'        => true,
            'post_id'        => $post_id,
            'track'          => $meta['track'],
            'audio_url'      => $audio_url,
            'audio_duration' => $clean_dur,
            'storage'        => $storage,
            'size_kb'        => (int) round(strlen($binary) / 1024),
            'message'        => sprintf('فایل صوتی «%s» با موفقیت آپلود و به مقاله متصل شد.', $meta['label']),
        ];
    }
}
