<?php
/**
 * Plugin Name: Portal Interno - Datas Comemorativas
 * Description: Cadastro, importação em lote e endpoint REST /wp-json/portal/v1/comemoracoes com as datas comemorativas exibidas no portal interno.
 * Version: 1.1.0
 *
 * Instalação: copie este arquivo para wp-content/mu-plugins/ (ou wp-content/plugins/ e ative).
 * Uso: menu "Datas comemorativas" > "Importar em lote" e "Como usar".
 */

if (!defined('ABSPATH')) {
    exit;
}

const PORTAL_CM_POST_TYPE = 'comemoracao';
/** Abrangências em ordem de escala (menor → maior); define a ordem do seletor e do portal. */
const PORTAL_CM_SCOPES = [
    'institucional' => 'Institucional',
    'municipal' => 'Municipal',
    'estadual' => 'Estadual',
    'nacional' => 'Nacional',
    'internacional' => 'Internacional',
    'global' => 'Global',
];
const PORTAL_CM_MAX_BYTES = 2 * 1024 * 1024;
const PORTAL_CM_MAX_ROWS = 2000;
const PORTAL_CM_MAX_DAYS_BEFORE = 30;

/** Datas base (fixas, anuais). Entram como rascunho para revisão e publicação. */
const PORTAL_CM_BASE_CALENDAR = [
    ['08/03', 'Dia Internacional da Mulher', 'internacional'],
    ['21/04', 'Tiradentes', 'nacional'],
    ['01/05', 'Dia do Trabalhador', 'nacional'],
    ['07/09', 'Independência do Brasil', 'nacional'],
    ['12/10', 'Dia das Crianças', 'nacional'],
    ['15/10', 'Dia do Professor', 'nacional'],
    ['19/10', 'Dia do Profissional de Tecnologia da Informação', 'nacional'],
    ['28/10', 'Dia do Servidor Público', 'nacional'],
    ['15/11', 'Proclamação da República', 'nacional'],
    ['20/11', 'Dia da Consciência Negra', 'nacional'],
];

add_action('init', function () {
    register_post_type(PORTAL_CM_POST_TYPE, [
        'labels' => [
            'name' => 'Datas comemorativas',
            'singular_name' => 'Data comemorativa',
            'add_new_item' => 'Adicionar data comemorativa',
            'featured_image' => 'Imagem da data',
            'set_featured_image' => 'Definir imagem da data',
        ],
        'public' => false,
        'show_ui' => true,
        'show_in_rest' => false,
        'menu_icon' => 'dashicons-calendar-alt',
        'supports' => ['title', 'thumbnail'],
    ]);
});

/* ---------- Utilitários ---------- */

/** Converte DD/MM/AAAA, AAAA-MM-DD ou DD/MM. Retorna [data Y-m-d, tipo] ou null. */
function portal_cm_parse_date($value)
{
    $value = trim((string) $value);

    if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $value, $m)) {
        [$y, $mo, $d, $type] = [(int) $m[1], (int) $m[2], (int) $m[3], 'unica'];
    } elseif (preg_match('/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/', $value, $m)) {
        [$d, $mo, $y, $type] = [(int) $m[1], (int) $m[2], (int) $m[3], 'unica'];
    } elseif (preg_match('/^(\d{1,2})[\/\-.](\d{1,2})$/', $value, $m)) {
        [$d, $mo, $y, $type] = [(int) $m[1], (int) $m[2], 2000, 'fixa'];
    } else {
        return null;
    }

    if (!checkdate($mo, $d, $y)) {
        return null;
    }

    return [sprintf('%04d-%02d-%02d', $y, $mo, $d), $type];
}

function portal_cm_scope($value)
{
    $value = remove_accents(mb_strtolower(trim((string) $value)));
    return isset(PORTAL_CM_SCOPES[$value]) ? $value : 'nacional';
}

function portal_cm_meta($post_id)
{
    return [
        'data' => (string) get_post_meta($post_id, 'cm_data', true),
        'tipo' => get_post_meta($post_id, 'cm_tipo', true) === 'unica' ? 'unica' : 'fixa',
        'escopo' => portal_cm_scope(get_post_meta($post_id, 'cm_escopo', true)),
        'link' => (string) get_post_meta($post_id, 'cm_link', true),
        'dias_antes' => max(0, min(PORTAL_CM_MAX_DAYS_BEFORE, (int) get_post_meta($post_id, 'cm_dias_antes', true))),
        'imagem_url' => (string) get_post_meta($post_id, 'cm_imagem_url', true),
    ];
}

function portal_cm_image_url($post_id, $meta)
{
    $thumbnail = get_the_post_thumbnail_url($post_id, 'large');
    return $thumbnail ?: $meta['imagem_url'];
}

/** A data está ativa hoje? Considera a janela "exibir X dias antes". */
function portal_cm_is_active($meta, DateTimeImmutable $today)
{
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $meta['data'], $m)) {
        return false;
    }
    [$year, $month, $day] = [(int) $m[1], (int) $m[2], (int) $m[3]];

    if ($meta['tipo'] === 'unica') {
        $target = $today->setDate($year, $month, $day)->setTime(0, 0);
    } else {
        $target = null;
        foreach ([(int) $today->format('Y'), (int) $today->format('Y') + 1] as $candidate_year) {
            $candidate_day = ($month === 2 && $day === 29 && !checkdate(2, 29, $candidate_year)) ? 28 : $day;
            $candidate = $today->setDate($candidate_year, $month, $candidate_day)->setTime(0, 0);
            if ($candidate >= $today) {
                $target = $candidate;
                break;
            }
        }
    }

    if ($target === null || $target < $today) {
        return false;
    }

    return (int) $today->diff($target)->days <= $meta['dias_antes'];
}

/** Chaves "título|data|tipo" já cadastradas, para evitar duplicatas. */
function portal_cm_existing()
{
    $map = [];
    $posts = get_posts([
        'post_type' => PORTAL_CM_POST_TYPE,
        'post_status' => ['publish', 'draft', 'pending', 'private'],
        'posts_per_page' => -1,
        'fields' => 'ids',
    ]);
    foreach ($posts as $post_id) {
        $meta = portal_cm_meta($post_id);
        $map[mb_strtolower(trim(get_the_title($post_id))) . '|' . $meta['data']] = true;
    }
    return $map;
}

function portal_cm_to_utf8($text)
{
    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text);
    if (!mb_check_encoding($text, 'UTF-8')) {
        $text = mb_convert_encoding($text, 'UTF-8', 'Windows-1252');
    }
    return $text;
}

function portal_cm_create($title, $date, $type, $scope, $image_url, $link, $days_before)
{
    return wp_insert_post([
        'post_type' => PORTAL_CM_POST_TYPE,
        'post_status' => $image_url !== '' ? 'publish' : 'draft',
        'post_title' => $title,
        'meta_input' => [
            'cm_data' => $date,
            'cm_tipo' => $type,
            'cm_escopo' => $scope,
            'cm_imagem_url' => $image_url,
            'cm_link' => $link,
            'cm_dias_antes' => $days_before,
        ],
    ], true);
}

/**
 * Colunas: data;titulo;escopo;url_imagem;link;dias_antes
 * Sem url_imagem o registro entra como rascunho para revisão e publicação.
 */
function portal_cm_import($text, $dry_run)
{
    $lines = preg_split('/\r\n|\n|\r/', portal_cm_to_utf8($text));
    $lines = array_values(array_filter($lines, fn ($line) => trim($line) !== ''));

    $result = ['created' => 0, 'skipped' => 0, 'errors' => [], 'total' => 0];
    if (!$lines) {
        return $result;
    }

    $delimiter = ';';
    foreach ([';', "\t", ','] as $candidate) {
        if (strpos($lines[0], $candidate) !== false) {
            $delimiter = $candidate;
            break;
        }
    }

    $existing = portal_cm_existing();

    foreach ($lines as $index => $line) {
        $number = $index + 1;
        $cols = array_map('trim', str_getcsv($line, $delimiter));

        if ($index === 0 && mb_strtolower($cols[0] ?? '') === 'data') {
            continue;
        }

        $result['total']++;
        if ($result['total'] > PORTAL_CM_MAX_ROWS) {
            $result['errors'][] = 'Limite de ' . PORTAL_CM_MAX_ROWS . ' linhas excedido; o restante foi ignorado.';
            break;
        }

        $parsed = portal_cm_parse_date($cols[0] ?? '');
        $title = sanitize_text_field($cols[1] ?? '');
        $scope = portal_cm_scope($cols[2] ?? '');
        $image_url = esc_url_raw($cols[3] ?? '', ['http', 'https']);
        $link = esc_url_raw($cols[4] ?? '', ['http', 'https']);
        $days_before = max(0, min(PORTAL_CM_MAX_DAYS_BEFORE, (int) ($cols[5] ?? 0)));

        if ($parsed === null || $title === '') {
            $result['errors'][] = "Linha $number: data ou título inválidos ({$line}).";
            continue;
        }

        [$date, $type] = $parsed;
        $key = mb_strtolower($title) . '|' . $date;
        if (isset($existing[$key])) {
            $result['skipped']++;
            continue;
        }
        $existing[$key] = true;

        if (!$dry_run) {
            $post_id = portal_cm_create($title, $date, $type, $scope, $image_url, $link, $days_before);
            if (is_wp_error($post_id)) {
                $result['errors'][] = "Linha $number: " . $post_id->get_error_message();
                continue;
            }
        }
        $result['created']++;
    }

    return $result;
}

function portal_cm_load_base_calendar()
{
    $existing = portal_cm_existing();
    $created = 0;
    foreach (PORTAL_CM_BASE_CALENDAR as [$day_month, $title, $scope]) {
        [$date] = portal_cm_parse_date($day_month);
        if (isset($existing[mb_strtolower($title) . '|' . $date])) {
            continue;
        }
        $post_id = portal_cm_create($title, $date, 'fixa', $scope, '', '', 0);
        if (!is_wp_error($post_id)) {
            $created++;
        }
    }
    return $created;
}

/* ---------- Cadastro individual ---------- */

add_action('add_meta_boxes', function () {
    add_meta_box('portal_cm_details', 'Dados da data comemorativa', function ($post) {
        $meta = portal_cm_meta($post->ID);
        wp_nonce_field('portal_cm_details', 'portal_cm_details_nonce');
        ?>
        <table class="form-table" role="presentation">
            <tr>
                <th scope="row"><label for="cm_data">Data</label></th>
                <td><input type="date" id="cm_data" name="cm_data" value="<?php echo esc_attr($meta['data']); ?>" required></td>
            </tr>
            <tr>
                <th scope="row"><label for="cm_tipo">Repetição</label></th>
                <td>
                    <select id="cm_tipo" name="cm_tipo">
                        <option value="fixa" <?php selected($meta['tipo'], 'fixa'); ?>>Todo ano (usa só dia e mês — imagem reaproveitada automaticamente)</option>
                        <option value="unica" <?php selected($meta['tipo'], 'unica'); ?>>Única (somente no ano informado)</option>
                    </select>
                </td>
            </tr>
            <tr>
                <th scope="row"><label for="cm_escopo">Abrangência</label></th>
                <td>
                    <select id="cm_escopo" name="cm_escopo">
                        <?php foreach (PORTAL_CM_SCOPES as $value => $label) : ?>
                            <option value="<?php echo esc_attr($value); ?>" <?php selected($meta['escopo'], $value); ?>><?php echo esc_html($label); ?></option>
                        <?php endforeach; ?>
                    </select>
                </td>
            </tr>
            <tr>
                <th scope="row"><label for="cm_dias_antes">Exibir dias antes</label></th>
                <td><input type="number" id="cm_dias_antes" name="cm_dias_antes" min="0" max="<?php echo (int) PORTAL_CM_MAX_DAYS_BEFORE; ?>" value="<?php echo (int) $meta['dias_antes']; ?>"> <span class="description">0 = somente no próprio dia.</span></td>
            </tr>
            <tr>
                <th scope="row"><label for="cm_link">Link (opcional)</label></th>
                <td><input type="url" id="cm_link" name="cm_link" class="large-text" value="<?php echo esc_attr($meta['link']); ?>" placeholder="https://"></td>
            </tr>
            <tr>
                <th scope="row"><label for="cm_imagem_url">URL da imagem (opcional)</label></th>
                <td>
                    <input type="url" id="cm_imagem_url" name="cm_imagem_url" class="large-text" value="<?php echo esc_attr($meta['imagem_url']); ?>" placeholder="https://">
                    <p class="description">Use a caixa "Imagem da data" ao lado para enviar a imagem. Esta URL só vale quando não houver imagem enviada. Sem imagem, o portal exibe o título e a abrangência da data publicada.</p>
                </td>
            </tr>
        </table>
        <?php
    }, PORTAL_CM_POST_TYPE, 'normal', 'high');
});

add_action('save_post_' . PORTAL_CM_POST_TYPE, function ($post_id) {
    if (
        !isset($_POST['portal_cm_details_nonce'])
        || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['portal_cm_details_nonce'])), 'portal_cm_details')
        || !current_user_can('edit_post', $post_id)
    ) {
        return;
    }

    $parsed = portal_cm_parse_date(sanitize_text_field(wp_unslash($_POST['cm_data'] ?? '')));
    if ($parsed !== null) {
        update_post_meta($post_id, 'cm_data', $parsed[0]);
    }
    $type = sanitize_text_field(wp_unslash($_POST['cm_tipo'] ?? '')) === 'unica' ? 'unica' : 'fixa';
    update_post_meta($post_id, 'cm_tipo', $type);
    update_post_meta($post_id, 'cm_escopo', portal_cm_scope(sanitize_text_field(wp_unslash($_POST['cm_escopo'] ?? ''))));
    update_post_meta($post_id, 'cm_dias_antes', max(0, min(PORTAL_CM_MAX_DAYS_BEFORE, (int) ($_POST['cm_dias_antes'] ?? 0))));
    update_post_meta($post_id, 'cm_link', esc_url_raw(wp_unslash($_POST['cm_link'] ?? ''), ['http', 'https']));
    update_post_meta($post_id, 'cm_imagem_url', esc_url_raw(wp_unslash($_POST['cm_imagem_url'] ?? ''), ['http', 'https']));
});

add_filter('manage_' . PORTAL_CM_POST_TYPE . '_posts_columns', function ($columns) {
    $columns['cm_data'] = 'Data';
    $columns['cm_escopo'] = 'Abrangência';
    $columns['cm_imagem'] = 'Imagem';
    unset($columns['date']);
    return $columns;
});

add_action('manage_' . PORTAL_CM_POST_TYPE . '_posts_custom_column', function ($column, $post_id) {
    $meta = portal_cm_meta($post_id);
    if ($column === 'cm_data' && $meta['data'] !== '') {
        $timestamp = strtotime($meta['data'] . ' 12:00:00');
        echo esc_html($meta['tipo'] === 'fixa' ? wp_date('d/m', $timestamp) . ' (todo ano)' : wp_date('d/m/Y', $timestamp));
    } elseif ($column === 'cm_escopo') {
        echo esc_html(PORTAL_CM_SCOPES[$meta['escopo']]);
    } elseif ($column === 'cm_imagem') {
        echo portal_cm_image_url($post_id, $meta) ? 'Sim' : '<strong>Sem imagem</strong>';
    }
}, 10, 2);

/* ---------- Filtros da lista de administração ---------- */

function portal_cm_admin_date_filters()
{
    $filters = [];
    foreach (['cm_mes' => 12, 'cm_ano' => 9999] as $key => $max) {
        $value = $_GET[$key] ?? '';
        $filters[$key] = is_string($value) && preg_match('/^[0-9]{1,4}$/', $value)
            && (int) $value >= 1 && (int) $value <= $max ? (int) $value : 0;
    }
    return $filters;
}

add_filter('disable_months_dropdown', function ($disabled, $post_type) {
    return $post_type === PORTAL_CM_POST_TYPE ? true : $disabled;
}, 10, 2);

add_action('restrict_manage_posts', function ($post_type, $which) {
    if ($post_type !== PORTAL_CM_POST_TYPE || $which !== 'top') {
        return;
    }
    $filters = portal_cm_admin_date_filters();
    $months = [
        1 => 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
    ];
    ?>
    <label class="screen-reader-text" for="cm_mes">Mês da data comemorativa</label>
    <select name="cm_mes" id="cm_mes">
        <option value="">Todos os meses</option>
        <?php foreach ($months as $number => $label) : ?>
            <option value="<?php echo esc_attr(sprintf('%02d', $number)); ?>" <?php selected($filters['cm_mes'], $number); ?>><?php echo esc_html(sprintf('%02d — %s', $number, $label)); ?></option>
        <?php endforeach; ?>
    </select>
    <label class="screen-reader-text" for="cm_ano">Ano da data comemorativa (inclui datas anuais)</label>
    <input type="number" name="cm_ano" id="cm_ano" min="1" max="9999" step="1" placeholder="Todos os anos" aria-label="Ano da data comemorativa (inclui datas anuais)" value="<?php echo $filters['cm_ano'] ? esc_attr($filters['cm_ano']) : ''; ?>">
    <?php
}, 10, 2);

add_action('pre_get_posts', function ($query) {
    global $pagenow;
    if (
        !is_admin() || $pagenow !== 'edit.php' || !$query->is_main_query()
        || $query->get('post_type') !== PORTAL_CM_POST_TYPE
    ) {
        return;
    }
    $filters = portal_cm_admin_date_filters();
    $clauses = [];
    if ($filters['cm_mes']) {
        $clauses[] = [
            'key' => 'cm_data',
            'value' => sprintf('^[0-9]{4}-%02d-[0-9]{2}$', $filters['cm_mes']),
            'compare' => 'REGEXP',
        ];
    }
    if ($filters['cm_ano']) {
        // O ano armazenado nas datas anuais é apenas uma referência.
        $clauses[] = [
            'relation' => 'OR',
            ['key' => 'cm_tipo', 'value' => 'unica', 'compare' => '!='],
            ['key' => 'cm_tipo', 'compare' => 'NOT EXISTS'],
            [
                'key' => 'cm_data',
                'value' => sprintf('^%04d-', $filters['cm_ano']),
                'compare' => 'REGEXP',
            ],
        ];
    }
    if (!$clauses) {
        return;
    }
    $existing = $query->get('meta_query');
    if ($existing) {
        $clauses[] = $existing;
    }
    $query->set('meta_query', array_merge(['relation' => 'AND'], $clauses));
});

/* ---------- Páginas de administração ---------- */

add_action('admin_menu', function () {
    $parent = 'edit.php?post_type=' . PORTAL_CM_POST_TYPE;
    add_submenu_page($parent, 'Importar em lote', 'Importar em lote', 'publish_posts', 'portal-cm-import', 'portal_cm_render_import_page');
    add_submenu_page($parent, 'Como usar', 'Como usar', 'edit_posts', 'portal-cm-help', 'portal_cm_render_help_page');
});

add_action('admin_post_portal_cm_template', function () {
    if (!current_user_can('publish_posts')) {
        wp_die('Sem permissão.');
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="modelo-datas-comemorativas.csv"');
    echo "\xEF\xBB\xBF" . "data;titulo;escopo;url_imagem;link;dias_antes\r\n"
        . "19/10;Dia do Profissional de Tecnologia da Informação;nacional;https://www.example.com/imagens/dia-ti.png;;0\r\n"
        . "05/11/2026;Evento municipal de exemplo;municipal;https://www.example.com/imagens/evento.png;https://www.example.com/evento;3\r\n";
    exit;
});

function portal_cm_render_import_page()
{
    if (!current_user_can('publish_posts')) {
        wp_die('Sem permissão.');
    }

    $result = null;
    $dry_run = false;
    $error = '';
    $notice = '';

    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!empty($_POST['load_base'])) {
            check_admin_referer('portal_cm_base');
            $count = portal_cm_load_base_calendar();
            $notice = $count . ' data(s) base criada(s) como rascunho. Revise cada uma e publique; a imagem é opcional.';
        } else {
            check_admin_referer('portal_cm_import');
            $dry_run = !empty($_POST['dry_run']);
            $text = '';

            if (!empty($_FILES['csv_file']['tmp_name']) && ($_FILES['csv_file']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK && is_uploaded_file($_FILES['csv_file']['tmp_name'])) {
                if ((int) $_FILES['csv_file']['size'] > PORTAL_CM_MAX_BYTES) {
                    $error = 'O arquivo excede 2 MB.';
                } else {
                    $text = (string) file_get_contents($_FILES['csv_file']['tmp_name']);
                }
            } elseif (!empty($_POST['pasted'])) {
                $text = (string) wp_unslash($_POST['pasted']);
            }

            if ($error === '' && trim($text) === '') {
                $error = 'Envie um arquivo CSV ou cole a lista de datas.';
            }
            if ($error === '') {
                $result = portal_cm_import($text, $dry_run);
            }
        }
    }

    $help_url = admin_url('edit.php?post_type=' . PORTAL_CM_POST_TYPE . '&page=portal-cm-help');
    echo '<div class="wrap"><h1>Importar datas comemorativas em lote</h1>';
    printf(
        '<p>Formato: <code>data;titulo;escopo;url_imagem;link;dias_antes</code>. <code>DD/MM</code> repete todo ano; <code>DD/MM/AAAA</code> vale só naquele ano. <a href="%s">Baixar modelo CSV</a> · <a href="%s">Como usar</a></p>',
        esc_url(admin_url('admin-post.php?action=portal_cm_template')),
        esc_url($help_url)
    );

    if ($notice !== '') {
        printf('<div class="notice notice-success"><p>%s</p></div>', esc_html($notice));
    }
    if ($error !== '') {
        printf('<div class="notice notice-error"><p>%s</p></div>', esc_html($error));
    }
    if ($result) {
        printf(
            '<div class="notice %s"><p><strong>%s</strong> %d linha(s) lida(s): %d %s, %d já existente(s) ignorada(s), %d com erro.</p>',
            $result['errors'] ? 'notice-warning' : 'notice-success',
            $dry_run ? 'Simulação (nada foi gravado):' : 'Importação concluída:',
            (int) $result['total'],
            (int) $result['created'],
            $dry_run ? 'seriam importada(s)' : 'importada(s)',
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
    wp_nonce_field('portal_cm_import');
    echo '<table class="form-table" role="presentation">';
    echo '<tr><th scope="row"><label for="csv_file">Arquivo CSV</label></th><td><input type="file" id="csv_file" name="csv_file" accept=".csv,.txt"></td></tr>';
    echo '<tr><th scope="row"><label for="pasted">Ou cole a lista</label></th><td><textarea id="pasted" name="pasted" rows="8" class="large-text code" placeholder="19/10;Dia do Profissional de TI;nacional;https://.../imagem.png"></textarea></td></tr>';
    echo '<tr><th scope="row">Simulação</th><td><label><input type="checkbox" name="dry_run" value="1" checked> Apenas validar, sem gravar (recomendado na primeira vez)</label></td></tr>';
    echo '</table>';
    submit_button('Processar');
    echo '</form>';

    echo '<hr><h2>Calendário base</h2>';
    echo '<p>Cria como <strong>rascunho</strong> as principais datas nacionais e internacionais (' . count(PORTAL_CM_BASE_CALENDAR) . ' datas fixas). Depois é só revisar cada uma e publicar; a imagem é opcional.</p>';
    echo '<form method="post">';
    wp_nonce_field('portal_cm_base');
    echo '<input type="hidden" name="load_base" value="1">';
    submit_button('Carregar calendário base', 'secondary');
    echo '</form></div>';
}

function portal_cm_render_help_page()
{
    $add_url = admin_url('post-new.php?post_type=' . PORTAL_CM_POST_TYPE);
    $import_url = admin_url('edit.php?post_type=' . PORTAL_CM_POST_TYPE . '&page=portal-cm-import');
    $list_url = admin_url('edit.php?post_type=' . PORTAL_CM_POST_TYPE);
    ?>
    <div class="wrap">
        <h1>Datas comemorativas — como usar</h1>
        <p>As datas publicadas aparecem com título e abrangência na barra lateral do portal PORTALNET no dia da data comemorativa, com imagem quando disponível. Em dias sem datas, o bloco fica oculto.</p>

        <h2>1. Cadastrar uma data</h2>
        <ol>
            <li>Acesse <a href="<?php echo esc_url($add_url); ?>">Datas comemorativas &gt; Adicionar nova</a>.</li>
            <li>O título é o nome da data (ex.: Dia do Profissional de Tecnologia da Informação). Ele também é o texto alternativo da imagem.</li>
            <li>Escolha a <strong>data</strong>, a <strong>abrangência</strong> (institucional, municipal, estadual, nacional, internacional ou global) e a <strong>repetição</strong>:
                <ul style="list-style:disc;margin-left:20px">
                    <li><strong>Todo ano</strong>: usa só o dia e o mês e reaproveita a mesma imagem automaticamente todos os anos.</li>
                    <li><strong>Única</strong>: aparece somente no ano informado (use para eventos, Carnaval, Páscoa, Dia das Mães etc.).</li>
                </ul>
            </li>
            <li>Opcional: envie a imagem na caixa <strong>Imagem da data</strong>. Prefira PNG ou WebP com fundo transparente, até 300 px de largura de exibição.</li>
            <li>Opcional: link ao clicar na imagem (ou no título, quando não houver imagem) e "Exibir dias antes" (0 = só no dia).</li>
            <li>Clique em <strong>Publicar</strong>. Datas sem imagem também aparecem; rascunhos não aparecem no portal.</li>
        </ol>

        <h2>2. Importar várias datas</h2>
        <ol>
            <li>Abra <a href="<?php echo esc_url($import_url); ?>">Importar em lote</a> e baixe o <strong>modelo CSV</strong>.</li>
            <li>Preencha uma data por linha: <code>data;titulo;escopo;url_imagem;link;dias_antes</code>
                <pre>data;titulo;escopo;url_imagem;link;dias_antes
19/10;Dia do Profissional de Tecnologia da Informação;nacional;https://servidor/imagem.png;;0
05/11/2026;Evento municipal;municipal;https://servidor/evento.png;https://servidor/evento;3</pre>
            </li>
            <li>Sem <code>url_imagem</code>, o registro entra como rascunho para revisão. Basta publicá-lo para aparecer no portal; a imagem é opcional.</li>
            <li>Use a <strong>Simulação</strong> primeiro; depois desmarque para gravar. Datas com mesmo título e dia já existentes são ignoradas.</li>
            <li>O botão <strong>Carregar calendário base</strong> cria as principais datas nacionais e internacionais como rascunho.</li>
        </ol>

        <h2>3. Corrigir ou remover</h2>
        <p>Edite ou envie para a lixeira na <a href="<?php echo esc_url($list_url); ?>">lista de datas</a>. A coluna "Imagem" mostra quais ainda estão sem imagem.</p>
        <p>Na lista, escolha o <strong>mês da data comemorativa</strong> e, se desejar, informe o <strong>ano</strong>. Clique em <strong>Filtrar</strong>. Por exemplo: <strong>04 — Abril</strong> lista abril de qualquer ano; com <strong>2026</strong>, lista as datas únicas de abril de 2026 e as datas que se repetem todo abril. O ano sozinho lista as datas únicas daquele ano e todas as anuais. Os filtros usam a data comemorativa, não a data de publicação.</p>
        <p>Para remover os filtros, selecione <strong>Todos os meses</strong>, apague o ano e clique em <strong>Filtrar</strong>. A busca por título e os filtros de status continuam disponíveis.</p>

        <h2>4. Verificar no portal</h2>
        <p>O endereço <code><?php echo esc_html(home_url('/wp-json/portal/v1/comemoracoes')); ?></code> lista apenas as datas ativas hoje.</p>
    </div>
    <?php
}

/* ---------- API REST ---------- */

add_action('rest_api_init', function () {
    register_rest_route('portal/v1', '/comemoracoes', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function () {
            $today = new DateTimeImmutable('today', wp_timezone());
            $scope_order = array_flip(array_keys(PORTAL_CM_SCOPES));
            $items = [];

            $posts = get_posts([
                'post_type' => PORTAL_CM_POST_TYPE,
                'post_status' => 'publish',
                'posts_per_page' => -1,
            ]);

            foreach ($posts as $post) {
                $meta = portal_cm_meta($post->ID);
                $image = portal_cm_image_url($post->ID, $meta);
                if (!portal_cm_is_active($meta, $today)) {
                    continue;
                }
                $items[] = [
                    'id' => $post->ID,
                    'title' => html_entity_decode(get_the_title($post), ENT_QUOTES | ENT_HTML5, get_bloginfo('charset')),
                    'scope' => $meta['escopo'],
                    'imageUrl' => $image,
                    'link' => $meta['link'] !== '' ? $meta['link'] : null,
                ];
            }

            usort($items, fn ($a, $b) => [$scope_order[$a['scope']], $a['title']] <=> [$scope_order[$b['scope']], $b['title']]);

            $response = rest_ensure_response($items);
            $response->header('Cache-Control', 'no-store');
            return $response;
        },
    ]);
});
