<?php

define('CSRFCHECK_WITH_TOKEN', 1);
require __DIR__.'/../../main.inc.php';
require_once DOL_DOCUMENT_ROOT.'/core/lib/admin.lib.php';

if (empty($user->id) || empty($user->admin) || !empty($user->socid) || !isModEnabled('corebytegestion')) {
	accessforbidden();
}

$langs->load('corebytegestion@corebytegestion');
$url = dol_buildpath('/corebytegestion/configuracion.php', 1);
$campos = array(
	'titular' => array('CorebyteLegalOperator', 'text', 160),
	'domicilio' => array('CorebyteLegalAddress', 'text', 255),
	'nif' => array('CorebyteLegalTaxId', 'text', 32),
	'correo' => array('CorebyteLegalEmail', 'email', 254),
);
$datos = (array) json_decode(getDolGlobalString('COREBYTEGESTION_DATOS_LEGALES'), true);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && GETPOST('action', 'aZ09', 2) === 'borrar' && GETPOSTINT('confirmar', 2)) {
	if (dolibarr_del_const($db, 'COREBYTEGESTION_DATOS_LEGALES', $conf->entity) > 0) {
		header('Location: '.$url, true, 303);
		exit;
	}
	setEventMessages($langs->trans('CorebyteLegalSaveError'), null, 'errors');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && GETPOST('action', 'aZ09', 2) === 'guardar') {
	$errores = array();
	foreach ($campos as $clave => list($etiqueta, $tipo, $limite)) {
		$valor = trim(GETPOST($clave, 'alphanohtml', 2));
		$datos[$clave] = $valor;
		if ($valor === '' || dol_strlen($valor) > $limite || ($tipo === 'email' && !filter_var($valor, FILTER_VALIDATE_EMAIL))) {
			$errores[] = $langs->trans('CorebyteLegalInvalidField', $langs->trans($etiqueta));
		}
	}

	if ($errores) {
		setEventMessages(null, $errores, 'errors');
	} else {
		$json = json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
		if (dolibarr_set_const($db, 'COREBYTEGESTION_DATOS_LEGALES', $json, 'chaine', 0, '', $conf->entity) > 0) {
			setEventMessages($langs->trans('CorebyteLegalSaved'), null, 'mesgs');
			header('Location: '.$url, true, 303);
			exit;
		}
		setEventMessages($langs->trans('CorebyteLegalSaveError'), null, 'errors');
	}
}

$conf->dol_hide_leftmenu = 1;
$titulo = $langs->trans('CorebyteLegalDetails');
llxHeader('', $titulo);
print load_fiche_titre($titulo, '', 'setup');
?>
<p><?php print $langs->trans('CorebyteLegalPublicNotice'); ?></p>
<form method="post" action="<?php print dol_escape_htmltag($url); ?>">
	<input type="hidden" name="token" value="<?php print newToken(); ?>">
	<input type="hidden" name="action" value="guardar">
	<table class="border centpercent">
		<?php foreach ($campos as $clave => list($etiqueta, $tipo, $limite)) { ?>
			<tr>
				<td class="titlefield"><label for="legal-<?php print $clave; ?>"><?php print $langs->trans($etiqueta); ?></label></td>
				<td><input class="minwidth200 maxwidthonsmartphone" id="legal-<?php print $clave; ?>" name="<?php print $clave; ?>"
					type="<?php print $tipo; ?>" maxlength="<?php print $limite; ?>" required
					value="<?php print dol_escape_htmltag($datos[$clave] ?? ''); ?>"></td>
			</tr>
		<?php } ?>
	</table>
	<div class="center tabsAction">
		<button class="button button-save" type="submit"><?php print $langs->trans('Save'); ?></button>
	</div>
</form>
<?php if ($datos) { ?>
<form method="post" action="<?php print dol_escape_htmltag($url); ?>">
	<input type="hidden" name="token" value="<?php print newToken(); ?>">
	<input type="hidden" name="action" value="borrar">
	<label><input name="confirmar" type="checkbox" value="1" required> <?php print $langs->trans('CorebyteClearLegal'); ?></label>
	<button class="button" type="submit"><?php print $langs->trans('Delete'); ?></button>
</form>
<?php } ?>
<?php
llxFooter();
$db->close();
