<?php
namespace OmniAI\Api;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * REST API controller for Article-to-Audio (TTS & ArvanCloud S3) management.
 */
class Audio_Controller {
    private const NAMESPACE = 'omni-ai/v1';

    public function register_routes(): void {
        register_rest_route(self::NAMESPACE, '/audio', [
            [
                'methods'             => \WP_REST_Server::READABLE,
                'callback'            => [$this, 'handle_get_audio'],
                'permission_callback' => function () {
                    return current_user_can('edit_posts');
                },
            ],
            [
                'methods'             => \WP_REST_Server::CREATABLE,
                'callback'            => [$this, 'handle_post_audio'],
                'permission_callback' => function () {
                    return current_user_can('edit_posts');
                },
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/audio/upload', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_upload_audio'],
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
        ]);
    }

    public function handle_get_audio(\WP_REST_Request $request): \WP_REST_Response {
        $settings = \OmniAI\Modules\Audio_Generator::get_settings();
        $secret = $settings['s3_secret_key'] ?? '';
        $tts_key = $settings['openai_api_key'] ?? '';

        $posts = get_posts([
            'post_type'      => 'post',
            'post_status'    => ['publish', 'draft'],
            'posts_per_page' => 50,
            'orderby'        => 'date',
            'order'          => 'DESC',
        ]);

        $posts_data = [];
        foreach ($posts as $p) {
            $audio_url        = get_post_meta($p->ID, \OmniAI\Modules\Audio_Generator::META_AUDIO_URL, true);
            $duration         = get_post_meta($p->ID, \OmniAI\Modules\Audio_Generator::META_DURATION, true);
            $review_audio_url = get_post_meta($p->ID, \OmniAI\Modules\Audio_Generator::META_REVIEW_AUDIO_URL, true);
            $review_duration  = get_post_meta($p->ID, \OmniAI\Modules\Audio_Generator::META_REVIEW_DURATION, true);
            $posts_data[] = [
                'id'                    => (int) $p->ID,
                'title'                 => $p->post_title,
                'status'                => $p->post_status,
                'audio_url'             => $audio_url ?: '',
                'audio_duration'        => $duration ?: '',
                'review_audio_url'      => $review_audio_url ?: '',
                'review_audio_duration' => $review_duration ?: '',
            ];
        }

        return new \WP_REST_Response([
            'success'  => true,
            'settings' => [
                'enabled'        => !empty($settings['enabled']),
                'tts_provider'   => $settings['tts_provider'] ?? 'gemini',
                'gemini_model'   => $settings['gemini_model'] ?? 'gemini-2.5-flash-preview-tts',
                'gemini_voice'   => $settings['gemini_voice'] ?? 'Kore',
                'openai_model'   => $settings['openai_model'],
                'openai_voice'   => $settings['openai_voice'],
                'has_tts_key'    => !empty($tts_key),
                's3_enabled'     => !empty($settings['s3_enabled']),
                's3_endpoint'    => $settings['s3_endpoint'],
                's3_region'      => $settings['s3_region'],
                's3_bucket'      => $settings['s3_bucket'],
                's3_access_key'  => current_user_can('manage_options') ? $settings['s3_access_key'] : '',
                'has_s3_secret'  => !empty($secret),
                's3_secret_mask' => !empty($secret) ? (substr($secret, 0, 4) . '••••' . substr($secret, -4)) : '',
                's3_public_base' => $settings['s3_public_base'],
            ],
            'posts' => $posts_data,
        ], 200);
    }

    public function handle_post_audio(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $action = sanitize_text_field($params['action'] ?? 'save_settings');

        if ($action === 'save_settings') {
            if (!current_user_can('manage_options')) {
                return new \WP_REST_Response(['success' => false, 'message' => __('Unauthorized.', 'omni-ai-suite')], 403);
            }
            $res = \OmniAI\Modules\Audio_Generator::save_settings($params);
            return new \WP_REST_Response($res, 200);
        }

        $post_id = absint($params['post_id'] ?? 0);
        if ($post_id <= 0) {
            return new \WP_REST_Response(['success' => false, 'message' => 'شناسه مقاله نامعتبر است.'], 400);
        }
        if (!current_user_can('edit_post', $post_id)) {
            return new \WP_REST_Response(['success' => false, 'message' => __('Unauthorized.', 'omni-ai-suite')], 403);
        }

        if ($action === 'delete_audio') {
            $track = sanitize_text_field((string) ($params['track'] ?? 'summary'));
            if (!in_array($track, ['summary', 'review', 'all'], true)) {
                $track = 'summary';
            }
            $res = \OmniAI\Modules\Audio_Generator::delete_for_post($post_id, $track);
            return new \WP_REST_Response($res, 200);
        }

        if ($action === 'get_prompt') {
            $res = \OmniAI\Modules\Audio_Generator::build_audio_prompt($post_id);
            $nlm = \OmniAI\Modules\Audio_Generator::build_notebooklm_payload($post_id);
            if (!empty($nlm['success'])) {
                $res['notebook_source']           = $nlm['source_text'];
                $res['notebook_focus_prompt']     = $nlm['focus_prompt'];
                $res['notebook_deep_dive_prompt'] = $nlm['deep_dive_focus_prompt'];
            }
            return new \WP_REST_Response($res, !empty($res['success']) ? 200 : 400);
        }

        if ($action === 'get_summary_script') {
            $res = \OmniAI\Modules\Audio_Generator::build_summary_script($post_id);
            return new \WP_REST_Response($res, !empty($res['success']) ? 200 : 400);
        }

        if ($action === 'save_manual_audio') {
            $audio_url = (string) ($params['audio_url'] ?? '');
            $duration  = (string) ($params['duration'] ?? '');
            $track     = sanitize_text_field((string) ($params['track'] ?? 'summary'));
            if (!in_array($track, ['summary', 'review'], true)) {
                $track = 'summary';
            }
            $res = \OmniAI\Modules\Audio_Generator::save_manual_audio($post_id, $audio_url, $duration, $track);
            return new \WP_REST_Response($res, !empty($res['success']) ? 200 : 400);
        }

        $mode = ($params['mode'] ?? 'summary') === 'full' ? 'full' : 'summary';
        $res = \OmniAI\Modules\Audio_Generator::generate_for_post($post_id, $mode);
        return new \WP_REST_Response($res, !empty($res['success']) ? 200 : 400);
    }

    public function handle_upload_audio(\WP_REST_Request $request): \WP_REST_Response {
        $post_id  = absint($request->get_param('post_id') ?? ($_POST['post_id'] ?? 0));
        $duration = sanitize_text_field((string) ($request->get_param('duration') ?? ($_POST['duration'] ?? '')));
        $track    = sanitize_text_field((string) ($request->get_param('track') ?? ($_POST['track'] ?? 'summary')));
        if (!in_array($track, ['summary', 'review'], true)) {
            $track = 'summary';
        }
        $files    = $request->get_file_params();
        $file     = $files['audio_file'] ?? ($_FILES['audio_file'] ?? []);

        if ($post_id <= 0) {
            return new \WP_REST_Response(['success' => false, 'message' => 'شناسه مقاله نامعتبر است.'], 400);
        }
        if (!current_user_can('edit_post', $post_id)) {
            return new \WP_REST_Response(['success' => false, 'message' => __('Unauthorized.', 'omni-ai-suite')], 403);
        }

        $res = \OmniAI\Modules\Audio_Generator::upload_manual_file($post_id, is_array($file) ? $file : [], $duration, $track);
        return new \WP_REST_Response($res, !empty($res['success']) ? 200 : 400);
    }
}
