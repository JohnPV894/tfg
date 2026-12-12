<?php

require_once DOL_DOCUMENT_ROOT.'/core/modules/DolibarrModules.class.php';

class modCorebytegestion extends DolibarrModules
{
	public function __construct($db)
	{
		$this->db = $db;
		$this->numero = 510502;
		$this->rights_class = 'corebytegestion';
		$this->family = 'interface';
		$this->name = 'Corebytegestion';
		$this->description = 'CorebyteManagementDescription';
		$this->descriptionlong = 'CorebyteManagementDescription';
		$this->version = '1.2.0';
		$this->const_name = 'MAIN_MODULE_COREBYTEGESTION';
		$this->picto = 'commercial';
		$this->phpmin = array(7, 4);
		$this->need_dolibarr_version = array(22, 0);
		$this->langfiles = array('corebytegestion@corebytegestion');
		$this->module_parts = array('css' => array('/corebytegestion/css/administracion.css'));
		$this->depends = array('modProduct', 'modSociete', 'modFacture', 'modCommande', 'modTicket');
		$this->menu = array(
			array(
				'fk_menu' => 0,
				'type' => 'top',
				'titre' => 'CorebyteManagement',
				'prefix' => img_picto('', $this->picto, 'class="paddingright pictofixedwidth"'),
				'mainmenu' => 'corebytegestion',
				'leftmenu' => '',
				'url' => '/corebytegestion/index.php',
				'langs' => 'corebytegestion@corebytegestion',
				'position' => 85,
				'enabled' => 'isModEnabled("corebytegestion")',
				'perms' => '$user->admin || $user->hasRight("produit", "lire") || $user->hasRight("facture", "lire") || $user->hasRight("commande", "lire") || $user->hasRight("ticket", "read") || $user->hasRight("societe", "lire")',
				'target' => '',
				'user' => 0,
			),
		);
	}

	public function instalarCampoOferta()
	{
		require_once DOL_DOCUMENT_ROOT.'/core/class/extrafields.class.php';

		$campos = new ExtraFields($this->db);
		$campos->fetch_name_optionals_label('product');
		if (!empty($campos->attributes['product']['label']['precio_oferta'])) {
			return 1;
		}
		$resultado = $campos->addExtraField(
			'precio_oferta', 'CorebyteOfferPrice', 'price', 120, '', 'product',
			0, 0, '', '', 1, '', '1', 'CorebyteOfferPriceHelp', '', '', 'corebytegestion@corebytegestion'
		);
		$this->error = $campos->error;
		return $resultado;
	}

	public function init($options = '')
	{
		return $this->instalarCampoOferta() > 0 ? parent::init($options) : -1;
	}
}
