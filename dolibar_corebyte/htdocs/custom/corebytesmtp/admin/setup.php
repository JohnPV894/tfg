<?php

define('CSRFCHECK_WITH_TOKEN', 1);
require __DIR__.'/../../../main.inc.php';
require_once DOL_DOCUMENT_ROOT.'/core/lib/admin.lib.php';

if (empty($user->admin) || !isModEnabled('corebytesmtp')) {
	accessforbidden();
}

$langs->loadLangs(array('admin', 'corebytesmtp@corebytesmtp'));

$pageUrl = dol_buildpath('/corebytesmtp/admin/setup.php', 1);
$server = getDolGlobalString('MAIN_MAIL_SMTP_SERVER');
$port = getDolGlobalInt('MAIN_MAIL_SMTP_PORT', 587);
$username = getDolGlobalString('MAIN_MAIL_SMTPS_ID');
$sender = getDolGlobalString('MAIN_MAIL_EMAIL_FROM');
$security = 'starttls';
if ($server !== '') {
	$security = getDolGlobalInt('MAIN_MAIL_EMAIL_TLS') ? 'tls' : (getDolGlobalInt('MAIN_MAIL_EMAIL_STARTTLS') ? 'starttls' : 'none');
}
$hasPassword = getDolGlobalString('MAIN_MAIL_SMTPS_PW') !== '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && GETPOST('action', 'aZ09') === 'save') {
	$previousRelay = array($server, $port, $security, $username);
	$server = trim(GETPOST('server', 'alphanohtml'));
	$port = filter_var(GETPOST('port', 'nohtml'), FILTER_VALIDATE_INT, array('options' => array('min_range' => 1, 'max_range' => 65535)));
	$security = GETPOST('security', 'aZ09');
	$username = trim(GETPOST('username', 'alphanohtml'));
	$password = GETPOST('smtp_password', 'password');
	$sender = trim(GETPOST('sender', 'alphanohtml'));
	$errors = array();

	if (strcasecmp($server, 'smtp.gmail.com') === 0) {
		if (preg_match('/@gmial\.com$/iD', $username) || preg_match('/@gmial\.com$/iD', $sender)) {
			$errors[] = $langs->trans('CorebyteSmtpGmailDomain');
		}
		if ($password !== '') {
			$password = preg_replace('/\s+/u', '', $password);
			if (!is_string($password) || !preg_match('/^[a-zA-Z0-9]{16}$/D', $password)) {
				$errors[] = $langs->trans('CorebyteSmtpGmailPassword');
			}
		}
	}

	if (!filter_var($server, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) &&
		($server === '' || !filter_var($server, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME))) {
		$errors[] = $langs->trans('CorebyteSmtpInvalidHost');
	}
	if ($port === false) {
		$errors[] = $langs->trans('CorebyteSmtpInvalidPort');
	}
	if (!in_array($security, array('starttls', 'tls', 'none'), true)) {
		$errors[] = $langs->trans('CorebyteSmtpInvalidSecurity');
	} elseif ($security === 'none' && $username !== '') {
		$errors[] = $langs->trans('CorebyteSmtpRequireEncryption');
	}
	if (!isValidEmail($sender)) {
		$errors[] = $langs->trans('ErrorBadEMail', $sender);
	}
	if ($username !== '' && $password === '' &&
		(!$hasPassword || $previousRelay !== array($server, $port, $security, $username))) {
		$errors[] = $langs->trans('CorebyteSmtpRequirePassword');
	}
	if ($username === '' && $password !== '') {
		$errors[] = $langs->trans('CorebyteSmtpRequireUsername');
	}

	if (!$errors) {
		$settings = array(
			'MAIN_MAIL_SENDMODE' => 'smtps',
			'MAIN_MAIL_SMTP_SERVER' => $server,
			'MAIN_MAIL_SMTP_PORT' => $port,
			'MAIN_MAIL_EMAIL_TLS' => $security === 'tls' ? 1 : 0,
			'MAIN_MAIL_EMAIL_STARTTLS' => $security === 'starttls' ? 1 : 0,
			'MAIN_MAIL_EMAIL_SMTP_ALLOW_SELF_SIGNED' => 0,
			'MAIN_MAIL_EMAIL_FROM' => $sender,
			'MAIN_MAIL_SMTPS_ID' => $username,
			'MAIN_MAIL_SMTPS_AUTH_TYPE' => $username === '' ? '' : 'LOGIN',
		);
		if ($username === '' || $password !== '') {
			$settings['MAIN_MAIL_SMTPS_PW'] = $username === '' ? '' : $password;
		}

		$db->begin();
		foreach ($settings as $key => $value) {
			if (dolibarr_set_const($db, $key, $value, 'chaine', 0, '', $conf->entity) <= 0) {
				$errors[] = $langs->trans('CorebyteSmtpSaveFailed');
				break;
			}
		}
		if (!$errors) {
			$db->commit();
			setEventMessages($langs->trans('SetupSaved'), null, 'mesgs');
			header('Location: '.$pageUrl);
			exit;
		}
		$db->rollback();
	}

	setEventMessages(null, $errors, 'errors');
}

$title = $langs->trans('CorebyteSmtpTitle');
llxHeader('', $title);
$linkBack = '<a href="'.DOL_URL_ROOT.'/admin/modules.php?restore_lastsearch_values=1">'.$langs->trans('BackToModuleList').'</a>';
print load_fiche_titre($title, $linkBack, 'email');
print '<p>'.$langs->trans('CorebyteSmtpDescription').'</p>';
if (getDolGlobalInt('MAIN_DISABLE_ALL_MAILS')) {
	print '<div class="warning">'.$langs->trans('CorebyteSmtpDisabledNotice').'</div>';
}
?>
<form method="post" action="<?php echo dol_escape_htmltag($pageUrl); ?>">
	<input type="hidden" name="token" value="<?php echo dol_escape_htmltag(newToken()); ?>">
	<input type="hidden" name="action" value="save">
	<table class="noborder centpercent">
		<tr class="liste_titre">
			<th><?php echo $langs->trans('Parameter'); ?></th>
			<th><?php echo $langs->trans('Value'); ?></th>
		</tr>
		<tr class="oddeven">
			<td><label for="server"><?php echo $langs->trans('CorebyteSmtpHost'); ?></label></td>
			<td><input class="minwidth250" name="server" id="server" maxlength="253" placeholder="smtp.example.com" required value="<?php echo dol_escape_htmltag($server); ?>"></td>
		</tr>
		<tr class="oddeven">
			<td><label for="port"><?php echo $langs->trans('CorebyteSmtpPort'); ?></label></td>
			<td><input type="number" name="port" id="port" min="1" max="65535" required value="<?php echo $port === false ? '' : (int) $port; ?>"></td>
		</tr>
		<tr class="oddeven">
			<td><label for="security"><?php echo $langs->trans('CorebyteSmtpSecurity'); ?></label></td>
			<td>
				<select name="security" id="security">
					<?php foreach (array('starttls' => 'CorebyteSmtpStarttls', 'tls' => 'CorebyteSmtpTls', 'none' => 'CorebyteSmtpNone') as $value => $label) { ?>
						<option value="<?php echo $value; ?>"<?php echo $value === $security ? ' selected' : ''; ?>><?php echo $langs->trans($label); ?></option>
					<?php } ?>
				</select>
			</td>
		</tr>
		<tr class="oddeven">
			<td><label for="username"><?php echo $langs->trans('CorebyteSmtpUsername'); ?></label></td>
			<td><input class="minwidth250" name="username" id="username" autocomplete="off" value="<?php echo dol_escape_htmltag($username); ?>"></td>
		</tr>
		<tr class="oddeven">
			<td><label for="smtp_password"><?php echo $langs->trans('Password'); ?></label></td>
			<td>
				<input class="minwidth250" type="password" name="smtp_password" id="smtp_password" autocomplete="new-password">
				<?php if ($hasPassword) { ?>
					<span class="opacitymedium"><?php echo $langs->trans('CorebyteSmtpKeepPassword'); ?></span>
				<?php } ?>
			</td>
		</tr>
		<tr class="oddeven">
			<td><label for="sender"><?php echo $langs->trans('CorebyteSmtpSender'); ?></label></td>
			<td><input class="minwidth250" type="email" name="sender" id="sender" required value="<?php echo dol_escape_htmltag($sender); ?>"></td>
		</tr>
	</table>
	<div class="center">
		<button type="submit" class="button button-save"><?php echo $langs->trans('Save'); ?></button>
		<a class="butAction" href="<?php echo DOL_URL_ROOT; ?>/admin/mails.php"><?php echo $langs->trans('CorebyteSmtpTestPage'); ?></a>
	</div>
</form>
<?php
llxFooter();
$db->close();
