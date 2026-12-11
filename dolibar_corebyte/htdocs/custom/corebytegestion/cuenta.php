<?php

$modo = GETPOST('modo', 'aZ09');
$id = GETPOSTINT('id');
$cuenta = null;
if ($modo !== 'crear') {
    $resultado = $db->query('SELECT id, name, email, is_active FROM users WHERE id = '.(int) $id);
    $cuenta = $resultado ? $db->fetch_object($resultado) : null;
    if (!$cuenta) { accessforbidden(); }
}
$urlCuenta = $pageUrl.'?'.http_build_query(array('modo'=>$modo, 'id'=>$id));
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $exito = false;
    $accion = GETPOST('accion', 'aZ09', 2);
    $nombre = trim(GETPOST('nombre', 'alphanohtml', 2));
    if ($modo === 'crear') {
        $correo = strtolower(trim(GETPOST('correo', 'alphanohtml', 2)));
        $clave = GETPOST('clave', 'password', 2);
        if (dol_strlen($nombre) >= 2 && dol_strlen($nombre) <= 120 && strlen($correo) <= 254 && filter_var($correo, FILTER_VALIDATE_EMAIL)
            && dol_strlen($clave) >= 8 && dol_strlen($clave) <= 64 && function_exists('proc_open')) {
            // La tienda utiliza el mismo formato scrypt para autenticar las cuentas.
            $codigo = 'const c=require("node:crypto"), f=require("node:fs"), salt=c.randomBytes(16); process.stdout.write(salt.toString("hex")+":"+c.scryptSync(f.readFileSync(0,"utf8"),salt,64,{N:32768,r:8,p:3,maxmem:67108864}).toString("hex"));';
            $proceso = proc_open(array('node', '-e', $codigo), array(array('pipe','r'), array('pipe','w'), array('pipe','w')), $tuberias);
            if (is_resource($proceso)) {
                fwrite($tuberias[0], $clave);
                fclose($tuberias[0]);
                $hash = stream_get_contents($tuberias[1]);
                fclose($tuberias[1]);
                fclose($tuberias[2]);
                if (proc_close($proceso) === 0 && preg_match('/^[a-f0-9]{32}:[a-f0-9]{128}$/D', $hash)) {
                    $exito = $db->query("INSERT INTO users (name, email, password_hash) VALUES ('".$db->escape($nombre)."', '".$db->escape($correo)."', '".$hash."')");
                    if ($exito) { $id = $db->last_insert_id('users'); }
                }
            }
        }
    } elseif ($modo === 'editar' && $accion === 'guardar' && dol_strlen($nombre) >= 2 && dol_strlen($nombre) <= 120) {
        $exito = $db->query("UPDATE users SET name = '".$db->escape($nombre)."' WHERE id = ".(int) $id);
    } elseif ($modo === 'editar' && in_array($accion, array('suspender', 'reactivar'), true) && $db->begin()) {
        $exito = $db->query('UPDATE users SET is_active = '.($accion === 'reactivar' ? 1 : 0).' WHERE id = '.(int) $id);
        if ($exito && $accion === 'suspender') {
            $exito = $db->query('DELETE FROM sessions WHERE user_id = '.(int) $id) && $db->query('DELETE FROM password_resets WHERE user_id = '.(int) $id);
        }
        $exito = $exito && $db->commit();
        if (!$exito) { $db->rollback(); }
    } elseif ($modo === 'eliminar' && GETPOSTINT('confirmar', 2) && $db->begin()) {
        $bloqueo = $db->query('SELECT id FROM users WHERE id = '.(int) $id.' FOR UPDATE');
        $pedidos = $db->query('SELECT id FROM corebyte_pedidos WHERE usuario_id = '.(int) $id.' LIMIT 1');
        $exito = $bloqueo && $db->fetch_object($bloqueo) && $pedidos && !$db->fetch_object($pedidos)
            && $db->query('DELETE FROM users WHERE id = '.(int) $id);
        if ($exito && $db->commit()) {
            header('Location: '.$pageUrl, true, 303);
            exit;
        }
        $db->rollback();
        $exito = false;
    }
    if ($exito) {
        setEventMessages($langs->trans('CorebyteStoreUserSaved'), null, 'mesgs');
        header('Location: '.$pageUrl.'?modo=ver&id='.(int) $id, true, 303);
        exit;
    }
    setEventMessages($langs->trans('CorebyteStoreUserCrudError'), null, 'errors');
}
$conf->dol_hide_leftmenu = 1;
llxHeader('', $langs->trans('CorebyteUsers'));
print load_fiche_titre($langs->trans('CorebyteUsers'), '', 'user');
?>
<?php if ($modo === 'ver') { ?>
    <h2><?php print dol_escape_htmltag($cuenta->name); ?></h2>
    <p><?php print dol_escape_htmltag($cuenta->email); ?></p>
    <p><?php print $langs->trans($cuenta->is_active ? 'CorebyteStoreUserActive' : 'CorebyteStoreUserSuspended'); ?></p>
<?php } else { ?>
    <form method="post" action="<?php print dol_escape_htmltag($urlCuenta); ?>">
        <input type="hidden" name="token" value="<?php print newToken(); ?>">
        <?php if ($modo === 'eliminar') { ?>
            <label><input type="checkbox" name="confirmar" value="1" required> <?php print $langs->trans('CorebyteConfirmUserDelete'); ?> <strong><?php print dol_escape_htmltag($cuenta->email); ?></strong></label>
            <button type="submit" class="button"><?php print $langs->trans('Delete'); ?></button>
        <?php } else { ?>
            <p><label><?php print $langs->trans('Name'); ?> <input name="nombre" required minlength="2" maxlength="120" value="<?php print dol_escape_htmltag($cuenta->name ?? ''); ?>"></label></p>
            <?php if ($modo === 'crear') { ?>
                <p><label><?php print $langs->trans('Email'); ?> <input type="email" name="correo" required maxlength="254"></label></p>
                <p><label><?php print $langs->trans('Password'); ?> <input type="password" name="clave" autocomplete="new-password" required minlength="8" maxlength="64"></label></p>
            <?php } ?>
            <button type="submit" class="button" name="accion" value="guardar"><?php print $langs->trans('Save'); ?></button>
            <?php if ($modo === 'editar') { ?>
                <button type="submit" class="button" formnovalidate name="accion" value="<?php print $cuenta->is_active ? 'suspender' : 'reactivar'; ?>"><?php print $langs->trans($cuenta->is_active ? 'CorebyteStoreUserSuspend' : 'CorebyteStoreUserReactivate'); ?></button>
            <?php } ?>
        <?php } ?>
    </form>
<?php } ?>
<?php llxFooter(); $db->close(); ?>
