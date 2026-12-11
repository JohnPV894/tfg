document.addEventListener('DOMContentLoaded', () => {
	const dialogo = document.getElementById('corebyte-confirmacion');
	if (dialogo?.showModal) {
		let enlace;
		document.querySelector('.corebyte-workspace').addEventListener('click', evento => {
			const accion = evento.target.closest('a[data-confirmar]');
			if (!accion || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
			evento.preventDefault();
			enlace = accion;
			dialogo.returnValue = '';
			dialogo.dataset.operacion = accion.classList.contains('corebyte-row-eliminar') ? 'eliminar' : 'editar';
			dialogo.querySelector('h2').textContent = accion.getAttribute('aria-label');
			dialogo.querySelector('p').textContent = accion.dataset.confirmar;
			dialogo.showModal();
		});
		dialogo.addEventListener('close', () => {
			if (dialogo.returnValue === 'continuar') window.location.assign(enlace.href);
			else enlace.focus();
		});
	}

	const frame = document.getElementById('corebyte-workspace-frame');
	if (!frame) return;

	function applyWorkspaceStyle() {
		const page = frame.contentDocument;
		if (!page?.head || page.getElementById('corebyte-workspace-style')) return;
		const stylesheet = page.createElement('link');
		stylesheet.id = 'corebyte-workspace-style';
		stylesheet.rel = 'stylesheet';
		stylesheet.href = frame.dataset.stylesheet;
		page.head.append(stylesheet);
		if (frame.hasAttribute('data-confirmacion-producto') && page.URL === frame.src) {
			const confirmacion = page.getElementById('action-delete');
			if (confirmacion?.getAttribute('href')?.startsWith('#')) confirmacion.click();
		}
	}

	frame.addEventListener('load', applyWorkspaceStyle);
	applyWorkspaceStyle();
});
