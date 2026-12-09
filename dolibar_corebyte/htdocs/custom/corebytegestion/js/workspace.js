document.addEventListener('DOMContentLoaded', () => {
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
	}

	frame.addEventListener('load', applyWorkspaceStyle);
	applyWorkspaceStyle();
});
