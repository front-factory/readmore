// ============================================================================================= //
//                                            ESLINT                                             //
// ============================================================================================= //

import {
    defineConfig,
    globalIgnores
} from 'eslint/config';

import frontFactory from '@front-factory/eslint-config';

export default defineConfig([
    globalIgnores([
        '.claude/**',
        'docs/.vitepress/cache/**',
        'docs/.vitepress/dist/**'
    ]),
    {
        extends: [
            frontFactory()
        ]
    }
]);
