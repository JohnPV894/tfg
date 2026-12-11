<?php

define('CSRFCHECK_WITH_TOKEN', 1);
require __DIR__.'/../../main.inc.php';

if (empty($user->id) || empty($user->admin) || !empty($user->socid) || !isModEnabled('corebytegestion')) {
	accessforbidden();
}

$langs->load('corebytegestion@corebytegestion');
$pageUrl = dol_buildpath('/corebytegestion/customers.php', 1);
if (in_array(GETPOST('modo', 'aZ09'), array('crear', 'ver', 'editar', 'eliminar'), true)) {
	require __DIR__.'/cuenta.php';
	return;
}
$query = dol_substr(trim(GETPOST('q', 'alphanohtml')), 0, 120);
$page = max(0, min(100000, GETPOSTINT('page')));
$pageSize = 25;
$action = GETPOST('action', 'aZ09', 2);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && in_array($action, array('rename', 'suspend', 'reactivate'), true)) {
	$id = GETPOSTINT('id', 2);
	$name = trim(GETPOST('name', 'alphanohtml', 2));
	if ($id <= 0 || ($action === 'rename' && (dol_strlen($name) < 2 || dol_strlen($name) > 120))) {
		setEventMessages($langs->trans('CorebyteStoreUserInvalid'), null, 'errors');
	} else {
		$db->begin();
		$selected = $db->query('SELECT id FROM users WHERE id = '.((int) $id).' FOR UPDATE');
		$saved = false;
		if ($selected && $db->num_rows($selected) === 1) {
			$condition = ' WHERE id = '.((int) $id);
			if ($action === 'rename') {
				$saved = $db->query("UPDATE users SET name = '".$db->escape($name)."'".$condition);
			} else {
				$saved = $db->query('UPDATE users SET is_active = '.($action === 'reactivate' ? 1 : 0).$condition);
				if ($saved && $action === 'suspend') {
					$saved = $db->query('DELETE FROM sessions WHERE user_id = '.((int) $id))
						&& $db->query('DELETE FROM password_resets WHERE user_id = '.((int) $id));
				}
			}
		}
		if ($saved) {
			$db->commit();
			setEventMessages($langs->trans('CorebyteStoreUserSaved'), null, 'mesgs');
		} else {
			$db->rollback();
			setEventMessages($langs->trans('CorebyteStoreUsersUnavailable'), null, 'errors');
		}
	}
	header('Location: '.$pageUrl.'?'.http_build_query(array('q' => $query, 'page' => $page)), true, 303);
	exit;
}

$sql = 'SELECT id, name, email, created_at, is_active FROM users';
if ($query !== '') {
	$like = $db->escape($db->escapeforlike($query));
	$sql .= " WHERE name LIKE '%".$like."%' OR email LIKE '%".$like."%'";
}
$sql .= ' ORDER BY id DESC'.$db->plimit($pageSize + 1, $page * $pageSize);
$result = $db->query($sql);
$accounts = array();
if ($result) {
	while ($account = $db->fetch_object($result)) {
		$accounts[] = $account;
	}
}
$hasNext = count($accounts) > $pageSize;
if ($hasNext) {
	array_pop($accounts);
}
$formUrl = dol_escape_htmltag($pageUrl.'?'.http_build_query(array('q' => $query, 'page' => $page)));
$token = newToken();
$title = $langs->trans('CorebyteUsers');
$conf->dol_hide_leftmenu = 1;
llxHeader('', $title);
print load_fiche_titre($title, '', 'user');
?>
<form action="<?php print dol_escape_htmltag($pageUrl); ?>" method="get" class="marginbottomonly">
	<label for="corebyte-user-search"><?php print $langs->trans('CorebyteStoreUserSearch'); ?></label>
	<input id="corebyte-user-search" name="q" maxlength="120" type="search" value="<?php print dol_escape_htmltag($query); ?>">
	<button type="submit" class="button"><?php print $langs->trans('Search'); ?></button>
</form>
<?php if (!$result) { ?>
	<p class="error" role="alert"><?php print $langs->trans('CorebyteStoreUsersUnavailable'); ?></p>
<?php } elseif (!$accounts) { ?>
	<p><?php print $langs->trans('CorebyteStoreUsersEmpty'); ?></p>
<?php } ?>
<?php foreach ($accounts as $account) { ?>
	<section class="border centpercent padding marginbottomonly">
		<h2><?php print dol_escape_htmltag($account->name); ?></h2>
		<p>
			<?php print dol_escape_htmltag($account->email); ?> ·
			<?php print $langs->trans($account->is_active ? 'CorebyteStoreUserActive' : 'CorebyteStoreUserSuspended'); ?> ·
			<?php print $langs->trans('DateCreation'); ?>: <?php print dol_print_date($db->jdate($account->created_at), 'day'); ?>
		</p>
		<form action="<?php print $formUrl; ?>" method="post">
			<input type="hidden" name="token" value="<?php print dol_escape_htmltag($token); ?>">
			<input type="hidden" name="id" value="<?php print (int) $account->id; ?>">
			<label for="corebyte-user-name-<?php print (int) $account->id; ?>"><?php print $langs->trans('CorebyteStoreUserName'); ?></label>
			<input id="corebyte-user-name-<?php print (int) $account->id; ?>" name="name" minlength="2" maxlength="120"
				value="<?php print dol_escape_htmltag($account->name); ?>" required>
			<button class="button" type="submit" name="action" value="rename"><?php print $langs->trans('Save'); ?></button>
			<button class="button" type="submit" formnovalidate name="action" value="<?php print $account->is_active ? 'suspend' : 'reactivate'; ?>">
				<?php print $langs->trans($account->is_active ? 'CorebyteStoreUserSuspend' : 'CorebyteStoreUserReactivate'); ?>
			</button>
		</form>
	</section>
<?php } ?>
<?php if ($page > 0) { ?>
	<a class="button" href="<?php print dol_escape_htmltag($pageUrl.'?'.http_build_query(array('q' => $query, 'page' => $page - 1))); ?>"><?php print $langs->trans('Previous'); ?></a>
<?php } ?>
<?php if ($hasNext) { ?>
	<a class="button" href="<?php print dol_escape_htmltag($pageUrl.'?'.http_build_query(array('q' => $query, 'page' => $page + 1))); ?>"><?php print $langs->trans('Next'); ?></a>
<?php } ?>
<?php
llxFooter();
$db->close();
