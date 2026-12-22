import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/', 'animations/', 'org.js']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/array-bracket-newline': ['error', 'consistent'],
      '@stylistic/comma-style': ['error', 'last', {
        exceptions: {
          VariableDeclaration: true,
        },
      }],
      '@stylistic/indent': ['error', 2, {
        MemberExpression: 'off',
        SwitchCase: 0,
        ignoreComments: true,
        ignoredNodes: ['VariableDeclaration'],
      }],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/object-curly-spacing': ['error', 'always', {
        objectsInObjects: false,
        arraysInObjects: false,
      }],
      '@typescript-eslint/no-use-before-define': ['error', 'nofunc'],
      'curly': ['error', 'multi-line'],
      'object-shorthand': 'error',
      'prefer-arrow-callback': ['error', { allowNamedFunctions: true }],
      'prefer-object-spread': 'error',
    },
  },
)
