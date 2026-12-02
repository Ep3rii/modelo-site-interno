<?php
/**
 * Plugin Name: Portal Interno - Aniversariantes
 * Description: Cadastro e importação em lote de aniversariantes e endpoint REST /wp-json/portal/v1/aniversariantes usado pelo portal interno.
 * Version: 2.0.0
 *
 * Instalação: copie este arquivo para wp-content/mu-plugins/ (ou wp-content/plugins/ e ative).
 * Uso: menu "Aniversariantes" > "Importar em lote" e "Como usar".
 */

if (!defined('ABSPATH')) {
    exit;
}

const PORTAL_BIRTHDAY_POST_TYPE = 'aniversariante';
const PORTAL_BIRTHDAY_META = 'data_nascimento';
const PORTAL_IMPORT_MAX_BYTES = 2 * 1024 * 1024;
const PORTAL_IMPORT_MAX_ROWS = 5000;

add_action('init', function () {
    register_post_type(PORTAL_BIRTHDAY_POST_TYPE, [
        'labels' => [
            'name' => 'Aniversariantes',
            'singular_name' => 'Aniversariante',
            'add_new_item' => 'Adicionar aniversariante',
        ],
        'public' => false,
        'show_ui' => true,
        'show_in_rest' => false,
        'menu_icon' => 'dashicons-buddicons-community',
        'supports' => ['title'],
    ]);
});

/* ---------- Utilitários ---------- */

/** Converte DD/MM/AAAA, AAAA-MM-DD ou DD/MM em AAAA-MM-DD (sem ano = 2000). */
function portal_parse_birth_date($value)
{
    $value = trim((string) $value);

    if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $value, $m)) {
        [$y, $mo, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
    } elseif (preg_match('/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/', $value, $m)) {
        [$d, $mo, $y] = [(int) $m[1], (int) $m[2], (int) $m[3]];
    } elseif (preg_match('/^(\d{1,2})[\/\-.](\d{1,2})$/', $value, $m)) {
        [$d, $mo, $y] = [(int) $m[1], (int) $m[2], 2000];
    } else {
        return null;
    }

    if (!checkdate($mo, $d, $y)) {
        return null;
    }

    return sprintf('%04d-%02d-%02d', $y, $mo, $d);
}

function portal_to_utf8($text)
{
    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text);
    if (!mb_check_encoding($text, 'UTF-8')) {
        $text = mb_convert_encoding($text, 'UTF-8', 'Windows-1252');
    }
    return $text;
}

function portal_detect_delimiter($line)
{
    foreach ([';', "\t", ','] as $delimiter) {
        if (strpos($line, $delimiter) !== false) {
            return $delimiter;
        }
    }
    return ';';
}

/** Mapa "nome minúsculo|data" => true dos aniversariantes já cadastrados. */
function portal_existing_birthdays()
{
    global $wpdb;
    $rows = $wpdb->get_results($wpdb->prepare(
        "SELECT p.post_title, m.meta_value FROM {$wpdb->posts} p
         JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = %s
         WHERE p.post_type = %s AND p.post_status IN ('publish','draft','pending','private')",
        PORTAL_BIRTHDAY_META,
        PORTAL_BIRTHDAY_POST_TYPE
    ));

    $map = [];
    foreach ($rows as $row) {
        $map[mb_strtolower(trim($row->post_title)) . '|' . $row->meta_value] = true;
    }
    return $map;
}

/**
 * Processa o texto/CSV. Retorna contagens e mensagens por linha.
 * Com $dry_run = true nada é gravado (apenas validação).
 */
function portal_import_birthdays($text, $dry_run)
{
    $lines = preg_split('/\r\n|\n|\r/', portal_to_utf8($text));
    $lines = array_values(array_filter($lines, fn ($line) => trim($line) !== ''));

    $result = ['created' => 0, 'skipped' => 0, 'errors' => [], 'total' => 0];
    if (!$lines) {
        return $result;
    }

    $delimiter = portal_detect_delimiter($lines[0]);
    $existing = portal_existing_birthdays();

    foreach ($lines as $index => $line) {
        $number = $index + 1;
        $cols = array_map('trim', str_getcsv($line, $delimiter));
        $name = sanitize_text_field($cols[0] ?? '');

        // Ignora o cabeçalho ("nome;data").
        if ($index === 0 && mb_strtolower($name) === 'nome') {
            continue;
        }

        $result['total']++;
        if ($result['total'] > PORTAL_IMPORT_MAX_ROWS) {
            $result['errors'][] = "Limite de " . PORTAL_IMPORT_MAX_ROWS . " linhas excedido; o restante foi ignorado.";
            break;
        }

        $date = portal_parse_birth_date($cols[1] ?? '');
        if ($name === '' || $date === null) {
            $result['errors'][] = "Linha $number: nome ou data inválidos ({$line}).";
            continue;
        }

        $key = mb_strtolower($name) . '|' . $date;
        if (isset($existing[$key])) {
            $result['skipped']++;
            continue;
        }
        $existing[$key] = true;

        if (!$dry_run) {
            $post_id = wp_insert_post([
                'post_type' => PORTAL_BIRTHDAY_POST_TYPE,
                'post_status' => 'publish',
                'post_title' => $name,
                'meta_input' => [PORTAL_BIRTHDAY_META => $date],
            ], true);

            if (is_wp_error($post_id)) {
                $result['errors'][] = "Linha $number: " . $post_id->get_error_message();
                continue;
            }
        }
        $result['created']++;
    }

    return $result;
}

/* ---------- Cadastro individual ---------- */

add_action('add_meta_boxes', function () {
    add_meta_box('portal_birth_date', 'Data de nascimento', function ($post) {
        $value = get_post_meta($post->ID, PORTAL_BIRTHDAY_META, true);
        wp_nonce_field('portal_birth_date', 'portal_birth_date_nonce');
        printf('<input type="date" name="data_nascimento" value="%s" required>', esc_attr($value));
    }, PORTAL_BIRTHDAY_POST_TYPE, 'normal', 'high');
});

add_action('save_post_' . PORTAL_BIRTHDAY_POST_TYPE, function ($post_id) {
    if (
        !isset($_POST['portal_birth_date_nonce'])
        || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['portal_birth_date_nonce'])), 'portal_birth_date')
        || !current_user_can('edit_post', $post_id)
    ) {
        return;
    }

    $date = portal_parse_birth_date(sanitize_text_field(wp_unslash($_POST['data_nascimento'] ?? '')));
    if ($date !== null) {
        update_post_meta($post_id, PORTAL_BIRTHDAY_META, $date);
    }
});

add_filter('manage_' . PORTAL_BIRTHDAY_POST_TYPE . '_posts_columns', function ($columns) {
    $columns['data_nascimento'] = 'Aniversário';
    unset($columns['date']);
    return $columns;
});

add_action('manage_' . PORTAL_BIRTHDAY_POST_TYPE . '_posts_custom_column', function ($column, $post_id) {
    if ($column === 'data_nascimento') {
        $value = get_post_meta($post_id, PORTAL_BIRTHDAY_META, true);
        echo esc_html($value ? wp_date('d/m/Y', strtotime($value . ' 12:00:00')) : '—');
    }
}, 10, 2);

/* ---------- Páginas de administração ---------- */

add_action('admin_menu', function () {
    $parent = 'edit.php?post_type=' . PORTAL_BIRTHDAY_POST_TYPE;
    add_submenu_page($parent, 'Importar em lote', 'Importar em lote', 'edit_others_posts', 'portal-import-birthdays', 'portal_render_import_page');
    add_submenu_page($parent, 'Como usar', 'Como usar', 'edit_posts', 'portal-birthdays-help', 'portal_render_help_page');
});

add_action('admin_post_portal_birthdays_template', function () {
    if (!current_user_can('edit_others_posts')) {
        wp_die('Sem permissão.');
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="modelo-aniversariantes.csv"');
    echo "\xEF\xBB\xBF" . "nome;data\r\nMARIA DA SILVA;15/03/1985\r\nJOAO SANTOS;02/11\r\n";
    exit;
});

function portal_render_import_page()
{
    if (!current_user_can('edit_others_posts')) {
        wp_die('Sem permissão.');
    }

    $result = null;
    $dry_run = false;
    $error = '';

    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'POST') {
        check_admin_referer('portal_import_birthdays');
        $dry_run = !empty($_POST['dry_run']);
        $text = '';

        if (!empty($_FILES['csv_file']['tmp_name']) && ($_FILES['csv_file']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK && is_uploaded_file($_FILES['csv_file']['tmp_name'])) {
            if ((int) $_FILES['csv_file']['size'] > PORTAL_IMPORT_MAX_BYTES) {
                $error = 'O arquivo excede 2 MB.';
            } else {
                $text = (string) file_get_contents($_FILES['csv_file']['tmp_name']);
            }
        } elseif (!empty($_POST['pasted'])) {
            $text = (string) wp_unslash($_POST['pasted']);
        }

        if ($error === '' && trim($text) === '') {
            $error = 'Envie um arquivo CSV ou cole a lista de aniversariantes.';
        }
        if ($error === '') {
            $result = portal_import_birthdays($text, $dry_run);
        }
    }

    echo '<div class="wrap"><h1>Importar aniversariantes em lote</h1>';
    printf(
        '<p>Formato: <code>nome;data</code>, um por linha (datas <code>DD/MM/AAAA</code>, <code>AAAA-MM-DD</code> ou apenas <code>DD/MM</code>). <a href="%s">Baixar modelo CSV</a> · <a href="%s">Como usar</a></p>',
        esc_url(admin_url('admin-post.php?action=portal_birthdays_template')),
        esc_url(admin_url('edit.php?post_type=' . PORTAL_BIRTHDAY_POST_TYPE . '&page=portal-birthdays-help'))
    );

    if ($error !== '') {
        printf('<div class="notice notice-error"><p>%s</p></div>', esc_html($error));
    }

    if ($result) {
        $class = $result['errors'] ? 'notice-warning' : 'notice-success';
        printf(
            '<div class="notice %s"><p><strong>%s</strong> %d linha(s) lida(s): %d %s, %d já existente(s) ignorado(s), %d com erro.</p>',
            esc_attr($class),
            $dry_run ? 'Simulação (nada foi gravado):' : 'Importação concluída:',
            (int) $result['total'],
            (int) $result['created'],
            $dry_run ? 'seriam importado(s)' : 'importado(s)',
            (int) $result['skipped'],
            count($result['errors'])
        );
        if ($result['errors']) {
            echo '<ul style="list-style:disc;margin-left:20px">';
            foreach (array_slice($result['errors'], 0, 100) as $message) {
                echo '<li>' . esc_html($message) . '</li>';
            }
            echo '</ul>';
        }
        echo '</div>';
    }

    echo '<form method="post" enctype="multipart/form-data">';
    wp_nonce_field('portal_import_birthdays');
    echo '<table class="form-table" role="presentation">';
    echo '<tr><th scope="row"><label for="csv_file">Arquivo CSV</label></th><td><input type="file" id="csv_file" name="csv_file" accept=".csv,.txt"></td></tr>';
    echo '<tr><th scope="row"><label for="pasted">Ou cole a lista</label></th><td><textarea id="pasted" name="pasted" rows="10" class="large-text code" placeholder="MARIA DA SILVA;15/03/1985"></textarea></td></tr>';
    echo '<tr><th scope="row">Simulação</th><td><label><input type="checkbox" name="dry_run" value="1" checked> Apenas validar, sem gravar (recomendado na primeira vez)</label></td></tr>';
    echo '</table>';
    submit_button('Processar');
    echo '</form></div>';
}

function portal_render_help_page()
{
    $import_url = admin_url('edit.php?post_type=' . PORTAL_BIRTHDAY_POST_TYPE . '&page=portal-import-birthdays');
    $list_url = admin_url('edit.php?post_type=' . PORTAL_BIRTHDAY_POST_TYPE);
    $add_url = admin_url('post-new.php?post_type=' . PORTAL_BIRTHDAY_POST_TYPE);
    ?>
    <div class="wrap">
        <h1>Aniversariantes — como usar</h1>
        <p>Os aniversariantes do dia aparecem automaticamente no portal interno. Basta manter o cadastro atualizado; a lista muda sozinha a cada dia.</p>

        <h2>1. Cadastrar uma pessoa</h2>
        <ol>
            <li>Acesse <a href="<?php echo esc_url($add_url); ?>">Aniversariantes &gt; Adicionar novo</a>.</li>
            <li>Digite o nome completo no título e escolha a data de nascimento.</li>
            <li>Clique em <strong>Publicar</strong>. Rascunhos não aparecem no portal.</li>
        </ol>

        <h2>2. Importar várias pessoas de uma vez</h2>
        <ol>
            <li>Abra <a href="<?php echo esc_url($import_url); ?>">Aniversariantes &gt; Importar em lote</a> e baixe o <strong>modelo CSV</strong>.</li>
            <li>Preencha no Excel ou Bloco de Notas, uma pessoa por linha, no formato <code>nome;data</code>:
                <pre>nome;data
MARIA DA SILVA;15/03/1985
JOAO SANTOS;02/11</pre>
            </li>
            <li>Datas aceitas: <code>DD/MM/AAAA</code>, <code>AAAA-MM-DD</code> ou só <code>DD/MM</code>. Separadores aceitos: <code>;</code>, tabulação ou vírgula. A primeira linha pode ser o cabeçalho <code>nome;data</code>.</li>
            <li>Envie o arquivo (ou cole o conteúdo) com <strong>Simulação</strong> marcada e confira o resultado e os erros por linha.</li>
            <li>Desmarque a simulação e processe novamente para gravar.</li>
        </ol>
        <p>Pessoas já cadastradas com o mesmo nome e data são ignoradas, então reenviar o mesmo arquivo não cria duplicatas. Limites: 2 MB e 5.000 linhas por importação.</p>

        <h2>3. Corrigir ou remover</h2>
        <p>Na <a href="<?php echo esc_url($list_url); ?>">lista de aniversariantes</a> edite uma pessoa para corrigir a data ou envie-a para a lixeira para removê-la do portal.</p>

        <h2>4. Verificar no portal</h2>
        <p>O endpoint <code><?php echo esc_html(home_url('/wp-json/portal/v1/aniversariantes')); ?></code> retorna apenas as pessoas que fazem aniversário hoje. Sem resultados, o portal exibe "Nenhum aniversariante hoje".</p>
    </div>
    <?php
}

/* ---------- API REST ---------- */

add_action('rest_api_init', function () {
    register_rest_route('portal/v1', '/aniversariantes', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function () {
            $today = current_time('m-d');
            $posts = get_posts([
                'post_type' => PORTAL_BIRTHDAY_POST_TYPE,
                'post_status' => 'publish',
                'posts_per_page' => -1,
                'orderby' => 'title',
                'order' => 'ASC',
                'meta_query' => [
                    [
                        'key' => PORTAL_BIRTHDAY_META,
                        'value' => '-' . $today . '$',
                        'compare' => 'REGEXP',
                    ],
                ],
            ]);

            $response = rest_ensure_response(array_map(function ($post) {
                return [
                    'id' => $post->ID,
                    'name' => html_entity_decode(
                        get_the_title($post),
                        ENT_QUOTES | ENT_HTML5,
                        get_bloginfo('charset')
                    ),
                ];
            }, $posts));
            $response->header('Cache-Control', 'no-store');
            return $response;
        },
    ]);
});
