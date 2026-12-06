<?php

require_once DOL_DOCUMENT_ROOT.'/core/modules/DolibarrModules.class.php';

class modCorebytesmtp extends DolibarrModules
{
	public function __construct($db)
	{
		$this->db = $db;
		$this->numero = 510501;
		$this->rights_class = 'corebytesmtp';
		$this->family = 'interface';
		$this->name = 'Corebytesmtp';
		$this->description = 'SMTP configuration for Dolibarr';
		$this->version = '1.0.0';
		$this->const_name = 'MAIN_MODULE_COREBYTESMTP';
		$this->picto = 'email';
		$this->config_page_url = array('setup.php@corebytesmtp');
		$this->langfiles = array('corebytesmtp@corebytesmtp');
		$this->phpmin = array(7, 4);
		$this->need_dolibarr_version = array(22, 0);
	}
}
