<?php

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
	header('Allow: GET');
	http_response_code(405);
	exit;
}

define('NOLOGIN', 1);
define('NOREQUIREMENU', 1);
define('NOREQUIREHTML', 1);
require __DIR__.'/../../main.inc.php';

if (!isModEnabled('corebytegestion')) {
	http_response_code(404);
	exit;
}

$datos = (array) json_decode(getDolGlobalString('COREBYTEGESTION_DATOS_LEGALES'), true);
$publicos = array();
foreach (array('titular', 'domicilio', 'nif', 'correo') as $campo) {
	$publicos[$campo] = isset($datos[$campo]) && is_string($datos[$campo]) ? $datos[$campo] : '';
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
print json_encode($publicos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
$db->close();
