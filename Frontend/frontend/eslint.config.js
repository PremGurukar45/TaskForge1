import tsParser from '@typescript-eslint/parser';
export default [{files:['src/**/*.{js,jsx}'],languageOptions:{parser:tsParser,parserOptions:{ecmaFeatures:{jsx:true}}},rules:{'no-undef':'off'}}];
