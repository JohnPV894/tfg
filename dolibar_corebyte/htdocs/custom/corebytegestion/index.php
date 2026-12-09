<?php

require __DIR__.'/../../main.inc.php';

if (empty($user->id) || !empty($user->socid) || !isModEnabled('corebytegestion')) {
	accessforbidden();
}

$langs->load('corebytegestion@corebytegestion');

// Keep permissions aligned with the Dolibarr list and card pages.
$areas = array(
	'productos' => array(
		'module' => 'product', 'title' => 'CorebyteProducts', 'icon' => 'product',
		'read' => array('produit', 'lire'), 'write' => array('produit', 'creer'),
		'list' => '/product/list.php?type=0&mainmenu=products',
		'create' => '/product/card.php?action=create&type=0&mainmenu=products',
	),
	'facturacion' => array(
		'module' => 'invoice', 'title' => 'CorebyteBilling', 'icon' => 'bill',
		'read' => array('facture', 'lire'), 'write' => array('facture', 'creer'),
		'list' => '/compta/facture/list.php?mainmenu=billing',
		'create' => '/compta/facture/card.php?action=create&mainmenu=billing',
		'quick' => array('CorebyteUnpaidInvoices', '/compta/facture/list.php?search_status=1&mainmenu=billing'),
	),
	'usuarios' => array(
		'module' => 'corebytegestion', 'title' => 'CorebyteUsers', 'icon' => 'user',
		'adminOnly' => true,
		'list' => dol_buildpath('/corebytegestion/customers.php', 1),
	),
	'clientes' => array(
		'module' => 'societe', 'title' => 'CorebyteCustomers', 'icon' => 'company',
		'read' => array('societe', 'lire'), 'write' => array('societe', 'creer'),
		'list' => '/societe/list.php?type=c&mainmenu=companies',
		'create' => '/societe/card.php?action=create&type=c&mainmenu=companies',
	),
	'pedidos' => array(
		'module' => 'order', 'title' => 'CorebyteOrders', 'icon' => 'order',
		'read' => array('commande', 'lire'), 'write' => array('commande', 'creer'),
		'list' => '/commande/list.php?mainmenu=commercial',
		'create' => '/commande/card.php?action=create&mainmenu=commercial',
	),
	'incidencias' => array(
		'module' => 'ticket', 'title' => 'CorebyteTickets', 'icon' => 'ticket',
		'read' => array('ticket', 'read'), 'write' => array('ticket', 'write'),
		'list' => '/ticket/list.php?mainmenu=ticket',
		'create' => '/ticket/card.php?action=create&mode=init&mainmenu=ticket',
	),
	'configuracion' => array(
		'module' => 'corebytegestion', 'title' => 'CorebyteSettings', 'icon' => 'setup',
		'adminOnly' => true,
		'list' => dol_buildpath('/corebytegestion/configuracion.php', 1),
	),
);
$visibleAreas = array_filter($areas, static function ($area) use ($user) {
	if (!empty($area['adminOnly'])) {
		return !empty($user->admin);
	}
	return isModEnabled($area['module']) && (!empty($user->admin) || $user->hasRight(...$area['read']));
});

if (!$visibleAreas && empty($user->admin)) {
	accessforbidden();
}

$areaKey = GETPOST('area', 'aZ09');
if ($areaKey !== '' && !isset($visibleAreas[$areaKey])) {
	accessforbidden();
}
$area = $visibleAreas[$areaKey] ?? null;
$view = GETPOST('view', 'aZ09') ?: 'list';
$actionsForArea = static function ($area) use ($user) {
	$actions = array();
	$actions['list'] = array($area['title'].'List', $area['list']);
	if (isset($area['create']) && (!empty($user->admin) || $user->hasRight(...$area['write']))) {
		$actions['create'] = array($area['title'].'Create', $area['create']);
	}
	if (isset($area['quick'])) {
		$actions['quick'] = $area['quick'];
	}
	return $actions;
};
$actions = $area ? $actionsForArea($area) : array();
if ($area && !isset($actions[$view])) {
	accessforbidden();
}

$workspaceUrl = dol_buildpath('/corebytegestion/index.php', 1);
$homeUrl = $workspaceUrl.'?mainmenu=corebytegestion';
$areaUrl = static function ($key, $action = 'list') use ($homeUrl) {
	return dol_escape_htmltag($homeUrl.'&area='.$key.'&view='.$action);
};
$frameStyleUrl = dol_buildpath('/corebytegestion/css/frame.css', 1);
$title = $langs->trans('CorebyteManagement');
$conf->dol_hide_leftmenu = 1;
llxHeader('', $title, '', '', 0, 0, array('/corebytegestion/js/workspace.js'), array('/corebytegestion/css/dashboard.css'));
print load_fiche_titre($title, '', 'commercial');
?>
	<div class="corebyte-workspace">
		<nav class="corebyte-workspace-nav" aria-label="<?php print $langs->trans('CorebyteAreas'); ?>">
			<a href="<?php print dol_escape_htmltag($homeUrl); ?>" <?php if (!$area) { ?>aria-current="page"<?php } ?>>
				<?php print img_picto('', 'home'); ?>
				<?php print $langs->trans('CorebyteHome'); ?>
			</a>
			<?php foreach ($visibleAreas as $key => $entry) { ?>
				<a href="<?php print $areaUrl($key); ?>"
					<?php if ($areaKey === $key) { ?>aria-current="page"<?php } ?>>
					<?php print img_picto('', $entry['icon']); ?>
					<?php print $langs->trans($entry['title']); ?>
				</a>
			<?php } ?>
		</nav>
		<?php if (!$area) { ?>
			<section aria-labelledby="corebyte-workspace-title">
				<h2 id="corebyte-workspace-title"><?php print $langs->trans('CorebyteHome'); ?></h2>
				<?php if (!$visibleAreas) { ?>
					<p><?php print $langs->trans('CorebyteNoAreas'); ?></p>
				<?php } ?>
				<div class="corebyte-home-grid">
					<?php foreach ($visibleAreas as $key => $entry) { ?>
						<section class="corebyte-home-card">
							<h3><?php print img_picto('', $entry['icon'], 'class="paddingright"'); ?><?php print $langs->trans($entry['title']); ?></h3>
							<p><?php print $langs->trans($entry['title'].'Description'); ?></p>
							<div class="corebyte-management-actions">
								<?php foreach ($actionsForArea($entry) as $actionKey => $action) { ?>
									<a class="button" href="<?php print $areaUrl($key, $actionKey); ?>"><?php print $langs->trans($action[0]); ?></a>
								<?php } ?>
							</div>
						</section>
					<?php } ?>
				</div>
			</section>
		<?php } else { ?>
		<section class="corebyte-workspace-main" aria-labelledby="corebyte-workspace-title">
			<h2 id="corebyte-workspace-title"><?php print $langs->trans($area['title']); ?></h2>
			<nav class="corebyte-management-actions" aria-label="<?php print $langs->trans('CorebyteAreaActions'); ?>">
				<?php foreach ($actions as $actionKey => $action) { ?>
					<a class="button" href="<?php print $areaUrl($areaKey, $actionKey); ?>"
						<?php if ($view === $actionKey) { ?>aria-current="page"<?php } ?>>
						<?php print $langs->trans($action[0]); ?>
					</a>
				<?php } ?>
			</nav>
			<iframe id="corebyte-workspace-frame"
				title="<?php print dol_escape_htmltag($langs->trans($actions[$view][0])); ?>"
				src="<?php print dol_escape_htmltag(!empty($area['adminOnly']) ? $actions[$view][1] : DOL_URL_ROOT.$actions[$view][1]); ?>"
				data-stylesheet="<?php print dol_escape_htmltag($frameStyleUrl); ?>">
			</iframe>
		</section>
		<?php } ?>
	</div>
<?php
llxFooter();
$db->close();
