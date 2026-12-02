<?php
/**
 * Plugin Name: Portal Interno - Segurança
 * Description: Endurecimento básico do WordPress usado como backend do portal: bloqueia a enumeração de usuários, desativa o XML-RPC e oculta a versão.
 * Version: 1.0.0
 *
 * Instalação: copie este arquivo para wp-content/mu-plugins/.
 */

if (!defined('ABSPATH')) {
    exit;
}

/* Remove as rotas de usuários da API REST para visitantes não autenticados
   (evita a listagem de logins em /wp-json/wp/v2/users). */
add_filter('rest_endpoints', function ($endpoints) {
    if (is_user_logged_in()) {
        return $endpoints;
    }
    foreach (array_keys($endpoints) as $route) {
        if (preg_match('#^/wp/v2/users(/|$)#', $route)) {
            unset($endpoints[$route]);
        }
    }
    return $endpoints;
});

/* Bloqueia a enumeração por /?author=N, que redireciona para /author/<login>/. */
add_action('template_redirect', function () {
    if (!is_user_logged_in() && (isset($_GET['author']) || is_author())) {
        global $wp_query;
        $wp_query->set_404();
        status_header(404);
        nocache_headers();
    }
});

/* O portal não usa XML-RPC; ele é alvo frequente de força bruta. */
add_filter('xmlrpc_enabled', '__return_false');
add_filter('wp_headers', function ($headers) {
    unset($headers['X-Pingback']);
    return $headers;
});

/* Não divulga a versão do WordPress. */
remove_action('wp_head', 'wp_generator');
add_filter('the_generator', '__return_empty_string');
