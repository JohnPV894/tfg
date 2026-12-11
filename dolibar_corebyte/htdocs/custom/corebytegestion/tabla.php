<?php

$langs->loadLangs(array('products', 'orders', 'bills', 'companies', 'tickets'));
$esc = static function ($valor) { return dol_escape_htmltag((string) $valor); };
$consulta = trim(GETPOST('q', 'alphanohtml'));
$pagina = max(0, min(100000, GETPOSTINT('pagina')));
$limite = 25;
$urlTabla = $homeUrl.'&area='.$areaKey.'&view='.$view;
?>
<div class="corebyte-table-panel">
<?php if (!empty($tabla['configuracion'])) { ?>
    <?php $valores = (array) json_decode(getDolGlobalString('COREBYTEGESTION_DATOS_LEGALES'), true); ?>
    <table class="corebyte-table"><thead><tr><th scope="col"><?php print $langs->trans('CorebyteField'); ?></th><th scope="col"><?php print $langs->trans('Value'); ?></th></tr></thead><tbody>
    <?php foreach (array('titular'=>'CorebyteLegalOperator', 'domicilio'=>'CorebyteLegalAddress', 'nif'=>'CorebyteLegalTaxId', 'correo'=>'CorebyteLegalEmail') as $campo => $etiqueta) { ?>
        <tr><th scope="row"><?php print $langs->trans($etiqueta); ?></th><td><?php print $esc($valores[$campo] ?? '—'); ?></td></tr>
    <?php } ?>
    </tbody></table>
<?php } else { ?>
    <form class="corebyte-table-toolbar" method="get" action="<?php print $esc($workspaceUrl); ?>">
        <input type="hidden" name="mainmenu" value="corebytegestion">
        <input type="hidden" name="area" value="<?php print $esc($areaKey); ?>">
        <input type="hidden" name="view" value="<?php print $esc($view); ?>">
        <label for="corebyte-buscar"><?php print $langs->trans('Search'); ?></label>
        <input id="corebyte-buscar" type="search" name="q" maxlength="120" value="<?php print $esc($consulta); ?>">
        <button class="corebyte-action" type="submit"><?php print $langs->trans('Search'); ?></button>
        <?php if ($consulta !== '') { ?><a class="corebyte-action" href="<?php print $esc($urlTabla); ?>"><?php print $langs->trans('CorebyteClearSearch'); ?></a><?php } ?>
    </form>
    <?php
    $filtro = $tabla['filtro'];
    if ($view === 'quick') {
        $filtro .= ' AND '.$tabla['rapido'];
    }
    if ($consulta !== '') {
        $patron = "'%".$db->escape($db->escapeforlike($consulta))."%'";
        $filtro .= ' AND ('.implode(' LIKE '.$patron.' OR ', $tabla['buscar']).' LIKE '.$patron.')';
    }
    $resultado = $db->query('SELECT '.$tabla['campos'].' FROM '.$tabla['origen'].' WHERE '.$filtro.' ORDER BY '.($tabla['orden'] ?? 'id DESC').$db->plimit($limite + 1, $pagina * $limite));
    $filas = array();
    if ($resultado) {
        while ($fila = $db->fetch_object($resultado)) {
            $filas[] = $fila;
        }
    }
    $haySiguiente = count($filas) > $limite;
    if ($haySiguiente) { array_pop($filas); }
    ?>
    <?php if (!$resultado) { ?>
        <p class="corebyte-table-empty" role="alert"><?php print $langs->trans('CorebyteTableFailed'); ?></p>
    <?php } elseif (!$filas) { ?>
        <p class="corebyte-table-empty"><?php print $langs->trans('CorebyteNoRecords'); ?></p>
    <?php } else { ?>
        <div class="corebyte-table-scroll" tabindex="0" role="region" aria-labelledby="corebyte-workspace-title">
        <table class="corebyte-table">
            <thead><tr>
                <?php foreach ($tabla['columnas'] as $tituloColumna) { ?><th scope="col"><?php print $langs->trans($tituloColumna); ?></th><?php } ?>
                <th scope="col"><?php print $langs->trans('Actions'); ?></th>
            </tr></thead>
            <tbody><?php foreach ($filas as $fila) { ?>
                <tr>
                <?php foreach ($tabla['columnas'] as $clave => $tituloColumna) { ?>
                    <?php $valor = $fila->$clave ?? ''; ?>
                    <td><?php if ($clave === 'estado') { ?>
                        <span class="corebyte-state"><?php print $esc(isset($tabla['estados'][$valor]) ? $langs->trans($tabla['estados'][$valor]) : $valor); ?></span>
                    <?php } else { print $esc(in_array($clave, array('price', 'total'), true) ? price($valor, 0, $langs, 1, -1, -1, $conf->currency) : ($valor === '' ? '—' : $valor)); } ?></td>
                <?php } ?>
                <td><div class="corebyte-row-actions">
                    <?php foreach (accionesFilaCoreByte($tabla, $fila) as $accion) { ?>
                        <?php $etiqueta = $langs->trans(array('ver'=>'CorebyteView', 'editar'=>'Modify', 'eliminar'=>'Delete')[$accion]).' '.(($fila->ref ?? '') ?: ($fila->name ?? $fila->tercero ?? $fila->id)); ?>
                        <a class="corebyte-action corebyte-row-<?php print $accion; ?>" href="<?php print $areaUrl($areaKey, $accion).'&amp;registro='.(int) $fila->id; ?>"
                            title="<?php print $esc($etiqueta); ?>" aria-label="<?php print $esc($etiqueta); ?>"
                            <?php if ($accion !== 'ver') { ?>data-confirmar="<?php print $esc($langs->trans($accion === 'editar' ? 'CorebyteConfirmEdit' : 'CorebyteConfirmDelete')); ?>"<?php } ?>><?php print $icono($accion); ?></a>
                    <?php } ?>
                </div></td>
                </tr>
            <?php } ?></tbody>
        </table>
        </div>
    <?php } ?>
    <?php if ($pagina || $haySiguiente) { ?>
        <nav class="corebyte-table-toolbar" aria-label="<?php print $langs->trans('Pagination'); ?>">
            <?php if ($pagina) { ?><a class="corebyte-action" href="<?php print $esc($urlTabla.'&'.http_build_query(array('q'=>$consulta, 'pagina'=>$pagina - 1))); ?>"><?php print $langs->trans('Previous'); ?></a><?php } ?>
            <span><?php print $langs->trans('CorebytePage', $pagina + 1); ?></span>
            <?php if ($haySiguiente) { ?><a class="corebyte-action" href="<?php print $esc($urlTabla.'&'.http_build_query(array('q'=>$consulta, 'pagina'=>$pagina + 1))); ?>"><?php print $langs->trans('Next'); ?></a><?php } ?>
        </nav>
    <?php } ?>
<?php } ?>
</div>
