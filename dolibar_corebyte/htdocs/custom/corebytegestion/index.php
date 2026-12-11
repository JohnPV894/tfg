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
		'create' => dol_buildpath('/corebytegestion/customers.php?modo=crear', 1),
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
		'quick' => array('CorebyteStoreOrders', '/commande/list.php?mainmenu=commercial&search_ref_customer=DEMO-'),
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
		'create' => dol_buildpath('/corebytegestion/configuracion.php', 1),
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
$filaId = GETPOSTINT('registro');
$vistaFicha = $area && $filaId > 0 && in_array($view, array('ver', 'editar', 'eliminar'), true);
if ($area && !$vistaFicha && !isset($actions[$view])) {
	accessforbidden();
}

$workspaceUrl = dol_buildpath('/corebytegestion/index.php', 1);
$homeUrl = $workspaceUrl.'?mainmenu=corebytegestion';
$areaUrl = static function ($key, $action = 'list') use ($homeUrl) {
	return dol_escape_htmltag($homeUrl.'&area='.$key.'&view='.$action);
};
$frameStyleUrl = dol_buildpath('/corebytegestion/css/frame.css', 1);
require __DIR__.'/tablas.php';
$tabla = $area && $user->admin ? ($tablas[$areaKey] ?? null) : null;
$vistaTabla = $tabla && in_array($view, array('list', 'quick'), true);
if ($vistaFicha) {
	if (!$tabla || empty($tabla['ficha'])) {
		accessforbidden();
	}
	$destino = destinoCoreByte($db, $tabla, $filaId, $view);
	if (!$destino) {
		accessforbidden();
	}
	$actions[$view] = array(array('ver' => 'CorebyteView', 'editar' => 'Modify', 'eliminar' => 'Delete')[$view], $destino);
}
$title = $langs->trans('CorebyteManagement');
$trazos = array(
	'home' => 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
	'product' => 'M12 3 21 7.5v9L12 21l-9-4.5v-9zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.5',
	'bill' => 'M5 3h10l4 4v14H5zM15 3v5h4M8 12h8m-8 4h6',
	'user' => 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a7 7 0 0 1 7-5h2a7 7 0 0 1 7 5v2',
	'company' => 'M3 21h18M6 21V5l8-2v18m0-12h5v12M9 8h2m-2 4h2m-2 4h2m5-3h1m-1 4h1',
	'order' => 'M3 4h2l2.5 11h11l2-7H6m3 12h.01m9 0h.01M8 20a1 1 0 1 0 2 0 1 1 0 0 0-2 0Zm9 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0Z',
	'ticket' => 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 6v2m0 3v2m0 3v2',
	'setup' => 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
	'brand' => 'M8 3h8v4h5v10h-5v4H8v-4H3V7h5zM9 12h6m-3-3v6',
	'ver' => 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
	'editar' => 'm14 5 5 5M4 20l5-1 11-11a2 2 0 0 0-5-5L4 14z',
	'eliminar' => 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
);
$icono = static function ($clave) use ($trazos) {
	return '<svg class="corebyte-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'.$trazos[$clave].'"/></svg>';
};
$conf->dol_hide_leftmenu = 1;
$conf->dol_hide_topmenu = 1;
llxHeader('', $title, '', '', 0, 0, array('/corebytegestion/js/workspace.js'), array('/corebytegestion/css/dashboard.css'));
?>
	<div class="corebyte-workspace">
		<aside class="corebyte-sidebar">
			<a class="corebyte-brand" href="<?php print dol_escape_htmltag($homeUrl); ?>">
				<span class="corebyte-brand-mark"><?php print $icono('brand'); ?></span><span><?php print $title; ?></span>
			</a>
			<nav class="corebyte-workspace-nav" aria-label="<?php print $langs->trans('CorebyteAreas'); ?>">
			<a href="<?php print dol_escape_htmltag($homeUrl); ?>" <?php if (!$area) { ?>aria-current="page"<?php } ?>>
				<?php print $icono('home'); ?>
				<?php print $langs->trans('CorebyteHome'); ?>
			</a>
			<?php foreach ($visibleAreas as $key => $entry) { ?>
				<a href="<?php print $areaUrl($key); ?>"
					<?php if ($areaKey === $key) { ?>aria-current="page"<?php } ?>>
					<?php print $icono($entry['icon']); ?>
					<?php print $langs->trans($entry['title']); ?>
				</a>
			<?php } ?>
			</nav>
		</aside>
		<div class="corebyte-content">
		<?php if (!$area) { ?>
			<section aria-labelledby="corebyte-workspace-title">
				<header class="corebyte-heading">
					<h1 id="corebyte-workspace-title"><?php print $title; ?></h1>
					<a class="corebyte-action corebyte-return" href="<?php print dol_escape_htmltag(DOL_URL_ROOT.'/index.php'); ?>"><?php print $langs->trans('CorebyteBackToDolibarr'); ?></a>
				</header>
				<?php if (!$visibleAreas) { ?>
					<p><?php print $langs->trans('CorebyteNoAreas'); ?></p>
				<?php } ?>
				<div class="corebyte-home-grid">
					<?php foreach ($visibleAreas as $key => $entry) { ?>
						<section class="corebyte-home-card">
							<span class="corebyte-card-icon"><?php print $icono($entry['icon']); ?></span>
							<h2><?php print $langs->trans($entry['title']); ?></h2>
							<p><?php print $langs->trans($entry['title'].'Description'); ?></p>
							<div class="corebyte-management-actions">
								<?php foreach ($actionsForArea($entry) as $actionKey => $action) { ?>
									<a class="corebyte-action" href="<?php print $areaUrl($key, $actionKey); ?>"><?php print $langs->trans($action[0]); ?></a>
								<?php } ?>
							</div>
						</section>
					<?php } ?>
				</div>
			</section>
		<?php } else { ?>
		<section class="corebyte-workspace-main" aria-labelledby="corebyte-workspace-title">
			<header class="corebyte-heading">
				<span class="corebyte-card-icon"><?php print $icono($area['icon']); ?></span>
				<h1 id="corebyte-workspace-title"><?php print $langs->trans($area['title']); ?></h1>
			</header>
			<nav class="corebyte-management-actions" aria-label="<?php print $langs->trans('CorebyteAreaActions'); ?>">
				<?php foreach ($actions as $actionKey => $action) { ?>
					<a class="corebyte-action" href="<?php print $areaUrl($areaKey, $actionKey).($vistaFicha && $actionKey === $view ? '&amp;registro='.$filaId : ''); ?>"
						<?php if ($view === $actionKey) { ?>aria-current="page"<?php } ?>>
						<?php print $langs->trans($action[0]); ?>
					</a>
				<?php } ?>
			</nav>
			<?php if ($vistaTabla) { ?>
				<?php require __DIR__.'/tabla.php'; ?>
			<?php } else { ?>
			<iframe id="corebyte-workspace-frame"
				<?php if ($areaKey === 'productos' && $view === 'eliminar') { ?>data-confirmacion-producto<?php } ?>
				title="<?php print dol_escape_htmltag($langs->trans($actions[$view][0])); ?>"
				src="<?php print dol_escape_htmltag($vistaFicha || !empty($area['adminOnly']) ? $actions[$view][1] : DOL_URL_ROOT.$actions[$view][1]); ?>"
				data-stylesheet="<?php print dol_escape_htmltag($frameStyleUrl); ?>">
			</iframe>
			<?php } ?>
		</section>
		<?php } ?>
		</div>
		<?php if ($vistaTabla) { ?>
		<dialog class="corebyte-confirmacion" id="corebyte-confirmacion" aria-labelledby="corebyte-confirmacion-titulo" aria-describedby="corebyte-confirmacion-texto">
			<form method="dialog">
				<h2 id="corebyte-confirmacion-titulo"></h2>
				<p id="corebyte-confirmacion-texto"></p>
				<div class="corebyte-confirmacion-acciones">
					<button class="corebyte-action" value="cancelar" autofocus><?php print $langs->trans('Cancel'); ?></button>
					<button class="corebyte-action corebyte-confirmar" value="continuar"><?php print $langs->trans('Continue'); ?></button>
				</div>
			</form>
		</dialog>
		<?php } ?>
	</div>
<?php
llxFooter();
$db->close();
