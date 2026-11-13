module.exports = {
  root: true,
  ignore: ['**/*.spec.ts', '**/*.test.ts', '**/*.stories.ts', '**/*.stories.tsx'],
  overrides: [
    {
      files: ['*.ts'],
      extends: ['eslint:recommended', 'plugin:@angular-eslint/recommended'],
      processor: '@angular-eslint/eslint-plugin-inline-template/process-inline-templates',
      rules: {
        '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
        '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
      },
    },
    {
      files: ['*.html'],
      extends: ['plugin:@angular-eslint/template/recommended'],
      rules: {},
    },
  ],
};
