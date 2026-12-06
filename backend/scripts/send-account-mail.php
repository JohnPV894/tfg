<?php

if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit(1);
}

$root = getenv('DOLIBARR_ROOT');
if (!$root || !is_file($root.'/master.inc.php')) {
	exit(2);
}

$input = json_decode(stream_get_contents(STDIN, 1048576), true);
if (!is_array($input) || !isset($input['to'], $input['subject'], $input['body']) ||
	!is_string($input['to']) || !filter_var($input['to'], FILTER_VALIDATE_EMAIL) ||
	!is_string($input['subject']) || preg_match('/[\r\n]/', $input['subject']) ||
	!is_string($input['body'])) {
	exit(3);
}

require $root.'/master.inc.php';
require_once DOL_DOCUMENT_ROOT.'/core/class/CMailFile.class.php';

$from = getDolGlobalString('MAIN_MAIL_EMAIL_FROM');
if (!filter_var($from, FILTER_VALIDATE_EMAIL) || getDolGlobalInt('MAIN_DISABLE_ALL_MAILS')) {
	exit(4);
}

// Account messages must reach only the account address, including in a test installation.
$conf->global->MAIN_MAIL_FORCE_SENDTO = '';
$conf->global->MAIN_MAIL_AUTOCOPY_TO = '';
$conf->global->MAIN_MAIL_DEBUG = '0';
$conf->global->MAIN_MAIL_SENDMODE_COREBYTE = 'default';

$isHtml = (isset($input['isHtml']) ? !empty($input['isHtml']) : dol_textishtml($input['body'])) ? 1 : 0;
$mail = new CMailFile($input['subject'], $input['to'], $from, $input['body'], array(), array(), array(), '', '', 0, $isHtml, '', '', '', '', 'corebyte');
if ($mail->sendfile()) {
	exit(0);
}
if (!empty($mail->error)) {
	fwrite(STDERR, $mail->error);
}
exit(5);
