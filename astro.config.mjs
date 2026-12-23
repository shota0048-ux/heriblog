// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import rehypeScrollBox from './src/plugins/rehype-scroll-box.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://heli-coblog.com',
	trailingSlash: 'always',
	integrations: [mdx(), sitemap()],
	markdown: {
		rehypePlugins: [
			rehypeSlug,
			[rehypeAutolinkHeadings, {
				behavior: 'append',
				properties: { className: ['heading-anchor'], ariaLabel: 'この見出しへのリンク', 'data-pagefind-ignore': true },
				content: { type: 'text', value: ' #' },
			}],
			rehypeScrollBox,
		],
	},
});
