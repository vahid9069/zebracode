<?php
namespace OmniAI\Api;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * REST API controller for Google Search Console (GSC) integration.
 */
class Gsc_Controller {
    private const NAMESPACE = 'omni-ai/v1';

    public function register_routes(): void {
        register_rest_route(self::NAMESPACE, '/gsc/status', [
            'methods'             => \WP_REST_Server::READABLE,
            'callback'            => [$this, 'handle_gsc_status'],
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/credentials', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_save_credentials'],
            'permission_callback' => function () {
                return current_user_can('manage_options');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/disconnect', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_disconnect'],
            'permission_callback' => function () {
                return current_user_can('manage_options');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/sites', [
            'methods'             => \WP_REST_Server::READABLE,
            'callback'            => [$this, 'handle_gsc_get_sites'],
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/add-site', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_add_site'],
            'permission_callback' => function () {
                return current_user_can('manage_options');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/remove-site', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_remove_site'],
            'permission_callback' => function () {
                return current_user_can('manage_options');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/performance', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_get_performance'],
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
        ]);

        register_rest_route(self::NAMESPACE, '/gsc/ai-diagnose', [
            'methods'             => \WP_REST_Server::CREATABLE,
            'callback'            => [$this, 'handle_gsc_ai_diagnose'],
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
        ]);
    }

    public function handle_gsc_status(): \WP_REST_Response {
        $is_configured = \OmniAI\Modules\Search_Console_Module::is_configured();
        $email = \OmniAI\Modules\Search_Console_Module::get_service_account_email();
        return new \WP_REST_Response([
            'configured'   => $is_configured,
            'client_email' => $email,
        ], 200);
    }

    public function handle_gsc_save_credentials(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $creds = $params['credentials'] ?? [];
        if (is_string($creds)) {
            $creds = json_decode($creds, true) ?: [];
        }

        $res = \OmniAI\Modules\Search_Console_Module::save_credentials($creds);
        return new \WP_REST_Response($res, $res['success'] ? 200 : 400);
    }

    public function handle_gsc_disconnect(): \WP_REST_Response {
        \OmniAI\Modules\Search_Console_Module::clear_credentials();
        return new \WP_REST_Response(['success' => true, 'message' => __('اتصال به سرچ کنسول قطع شد.', 'omni-ai-suite')], 200);
    }

    public function handle_gsc_get_sites(): \WP_REST_Response {
        $res = \OmniAI\Modules\Search_Console_Module::get_sites();
        return new \WP_REST_Response($res, isset($res['error']) ? 400 : 200);
    }

    public function handle_gsc_get_performance(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $site_url = sanitize_text_field($params['site_url'] ?? '');
        $date_range = sanitize_text_field($params['date_range'] ?? '28d');
        $dimension = sanitize_text_field($params['dimension'] ?? 'query');

        if (empty($site_url)) {
            return new \WP_REST_Response(['error' => 'missing_site', 'message' => __('پراپرتی سرچ کنسول انتخاب نشده است.', 'omni-ai-suite')], 400);
        }

        $end_time = strtotime('-3 days');
        switch ($date_range) {
            case '7d':
                $start_time = strtotime('-10 days');
                break;
            case '3m':
                $start_time = strtotime('-93 days');
                break;
            case '6m':
                $start_time = strtotime('-183 days');
                break;
            case '28d':
            default:
                $start_time = strtotime('-31 days');
                break;
        }

        $start_date = date('Y-m-d', $start_time);
        $end_date   = date('Y-m-d', $end_time);

        $res = \OmniAI\Modules\Search_Console_Module::get_search_analytics($site_url, $start_date, $end_date, $dimension, 100);

        if (isset($res['error'])) {
            return new \WP_REST_Response($res, 400);
        }

        if ($dimension === 'query' && !empty($res['rows'])) {
            $res['opportunities'] = \OmniAI\Modules\Search_Console_Module::analyze_opportunities($res['rows']);
        }

        return new \WP_REST_Response($res, 200);
    }

    public function handle_gsc_ai_diagnose(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $site_url = sanitize_text_field($params['site_url'] ?? '');
        $performance_data = $params['performance_data'] ?? [];

        if (empty($site_url) || empty($performance_data)) {
            return new \WP_REST_Response(['error' => 'missing_data', 'message' => __('اطلاعات عملکرد سرچ کنسول برای تحلیل هوش مصنوعی کافی نیست.', 'omni-ai-suite')], 400);
        }

        $diagnosis = \OmniAI\Modules\Search_Console_Module::generate_ai_diagnosis($performance_data, $site_url);
        return new \WP_REST_Response(['success' => true, 'diagnosis' => $diagnosis], 200);
    }

    public function handle_gsc_add_site(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $site_url = sanitize_text_field($params['site_url'] ?? '');

        if (empty($site_url)) {
            return new \WP_REST_Response(['error' => 'missing_url', 'message' => __('آدرس پراپرتی نمی‌تواند خالی باشد.', 'omni-ai-suite')], 400);
        }

        $res = \OmniAI\Modules\Search_Console_Module::add_custom_site($site_url);
        return new \WP_REST_Response($res, 200);
    }

    public function handle_gsc_remove_site(\WP_REST_Request $request): \WP_REST_Response {
        $params = $request->get_json_params() ?: $request->get_params();
        $site_url = sanitize_text_field($params['site_url'] ?? '');

        if (empty($site_url)) {
            return new \WP_REST_Response(['error' => 'missing_url', 'message' => __('آدرس پراپرتی مشخص نشده است.', 'omni-ai-suite')], 400);
        }

        $res = \OmniAI\Modules\Search_Console_Module::remove_custom_site($site_url);
        return new \WP_REST_Response($res, 200);
    }
}
