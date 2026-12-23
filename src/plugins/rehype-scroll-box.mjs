// 記事の中の表と図（SVG）を、横スクロールできる箱で包む。
// スマホでは、幅の広い表は右端が切れ、図は縮んで文字が読めなくなるため。
// 見た目は src/styles/global.css の .table-scroll / .figure-scroll で決める。
const SVG = /<svg[\s\S]*?<\/svg>/g;

function box(className, children) {
	return { type: 'element', tagName: 'div', properties: { className: [className] }, children };
}

function walk(node) {
	if (!node.children) return;
	node.children = node.children.map((child) => {
		if (child.type === 'element' && child.tagName === 'table') return box('table-scroll', [child]);
		if (child.type === 'raw' && child.value.includes('<svg')) {
			child.value = child.value.replace(SVG, (svg) => `<div class="figure-scroll">${svg}</div>`);
			return child;
		}
		walk(child);
		return child;
	});
}

export default function rehypeScrollBox() {
	return (tree) => walk(tree);
}
