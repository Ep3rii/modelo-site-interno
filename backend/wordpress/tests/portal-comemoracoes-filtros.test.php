<?php
/** Execute com: php backend\wordpress\tests\portal-comemoracoes-filtros.test.php */
if (PHP_SAPI !== 'cli') {
    exit;
}

define('ABSPATH', __DIR__);
$hooks = [];
$pagenow = 'edit.php';
$admin = true;

function add_action($name, $callback, ...$args)
{
    $GLOBALS['hooks'][$name] = $callback;
}

function add_filter($name, $callback, ...$args)
{
    $GLOBALS['hooks'][$name] = $callback;
}

function is_admin()
{
    return $GLOBALS['admin'];
}

function esc_attr($value)
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function remove_accents($value)
{
    return $value;
}

function esc_html($value)
{
    return esc_attr($value);
}

function selected($value, $expected)
{
    if ((string) $value === (string) $expected) {
        echo 'selected="selected"';
    }
}

class PortalTestQuery
{
    public $vars;
    public $main = true;

    public function __construct($vars = ['post_type' => 'comemoracao'])
    {
        $this->vars = $vars;
    }

    public function is_main_query()
    {
        return $this->main;
    }

    public function get($key)
    {
        return $this->vars[$key] ?? '';
    }

    public function set($key, $value)
    {
        $this->vars[$key] = $value;
    }
}

require dirname(__DIR__) . '/portal-comemoracoes.php';

function expect_equal($actual, $expected, $message)
{
    if ($actual !== $expected) {
        throw new RuntimeException($message . ': ' . var_export($actual, true));
    }
}

function matches_meta($query, $meta)
{
    if (isset($query['key'])) {
        $value = $meta[$query['key']] ?? null;
        switch ($query['compare'] ?? '=') {
            case 'NOT EXISTS':
                return $value === null;
            case '!=':
                return $value !== null && $value !== $query['value'];
            case 'REGEXP':
                return $value !== null && preg_match('~' . $query['value'] . '~', $value) === 1;
            default:
                return $value === $query['value'];
        }
    }
    $results = [];
    foreach ($query as $key => $clause) {
        if ($key !== 'relation') {
            $results[] = matches_meta($clause, $meta);
        }
    }
    return ($query['relation'] ?? 'AND') === 'OR'
        ? in_array(true, $results, true) : !in_array(false, $results, true);
}

$dates = [
    1 => ['cm_data' => '2000-04-21', 'cm_tipo' => 'fixa'],
    2 => ['cm_data' => '2026-04-10', 'cm_tipo' => 'unica'],
    3 => ['cm_data' => '2025-04-10', 'cm_tipo' => 'unica'],
    4 => ['cm_data' => '2000-05-01', 'cm_tipo' => 'fixa'],
    5 => ['cm_data' => '2026-05-10', 'cm_tipo' => 'unica'],
    6 => ['cm_data' => '2000-04-01'],
    7 => ['cm_data' => '2026-01-01', 'cm_tipo' => 'unica'],
    8 => ['cm_data' => '2026-12-01', 'cm_tipo' => 'unica'],
];

foreach ([
    [['cm_mes' => '04'], [1, 2, 3, 6]],
    [['cm_mes' => '04', 'cm_ano' => '2026'], [1, 2, 6]],
    [['cm_ano' => '2026'], [1, 2, 4, 5, 6, 7, 8]],
    [['cm_mes' => '04', 'cm_ano' => '2027'], [1, 6]],
    [['cm_mes' => '01', 'cm_ano' => '2026'], [7]],
    [['cm_mes' => '12', 'cm_ano' => '2026'], [8]],
] as [$filters, $expected]) {
    $_GET = $filters;
    $query = new PortalTestQuery();
    $hooks['pre_get_posts']($query);
    $matched = array_keys(array_filter($dates, fn ($meta) => matches_meta($query->get('meta_query'), $meta)));
    expect_equal($matched, $expected, 'Filtro ' . json_encode($filters));
}

foreach ([[], ['cm_mes' => '13', 'cm_ano' => '0'], ['cm_mes' => ['04'], 'cm_ano' => '2026 OR 1=1']] as $filters) {
    $_GET = $filters;
    $query = new PortalTestQuery();
    $hooks['pre_get_posts']($query);
    expect_equal($query->get('meta_query'), '', 'Sem filtro ou entrada invalida nao altera consulta');
}

$_GET = ['cm_mes' => '04', 'cm_ano' => '2026'];
$existing = ['relation' => 'OR', ['key' => 'cm_escopo', 'value' => 'municipal'], ['key' => 'cm_escopo', 'value' => 'estadual']];
$query = new PortalTestQuery(['post_type' => 'comemoracao', 'meta_query' => $existing]);
$hooks['pre_get_posts']($query);
expect_equal($query->get('meta_query')[2], $existing, 'Preserva grupo de filtros existente');
expect_equal($query->get('meta_query')['relation'], 'AND', 'Combina filtros com AND');

foreach (['post_type', 'secondary', 'frontend', 'screen'] as $context) {
    $query = new PortalTestQuery();
    $query->main = $context !== 'secondary';
    $admin = $context !== 'frontend';
    $pagenow = $context === 'screen' ? 'post.php' : 'edit.php';
    if ($context === 'post_type') {
        $query->set('post_type', 'post');
    }
    $hooks['pre_get_posts']($query);
    expect_equal($query->get('meta_query'), '', 'Nao interfere em ' . $context);
}

ob_start();
$hooks['restrict_manage_posts']('comemoracao', 'top');
$html = ob_get_clean();
expect_equal(strpos($html, '04 — Abril') !== false, true, 'Exibe mes por numero e nome');
expect_equal(strpos($html, 'value="04" selected="selected"') !== false, true, 'Mantem mes selecionado');
expect_equal(strpos($html, 'value="2026"') !== false, true, 'Mantem ano selecionado');
foreach ([['post', 'top'], ['comemoracao', 'bottom']] as [$post_type, $which]) {
    ob_start();
    $hooks['restrict_manage_posts']($post_type, $which);
    expect_equal(ob_get_clean(), '', 'Filtros apenas no topo da lista correta');
}
expect_equal($hooks['disable_months_dropdown'](false, 'comemoracao'), true, 'Remove filtro de publicacao enganoso');
expect_equal($hooks['disable_months_dropdown'](false, 'post'), false, 'Preserva filtro de outros tipos');
expect_equal(
    array_keys(PORTAL_CM_SCOPES),
    ['institucional', 'municipal', 'estadual', 'nacional', 'internacional', 'global'],
    'Abrangencias em ordem de escala (menor para maior)'
);
expect_equal(portal_cm_scope('global'), 'global', 'Aceita abrangencia global');
expect_equal(portal_cm_scope('internacional'), 'internacional', 'Aceita abrangencia internacional');
echo "OK: filtros por mes/ano, repeticao anual, isolamento, validacao, abrangencias e interface.\n";
