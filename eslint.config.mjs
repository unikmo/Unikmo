import nextVitals from 'eslint-config-next/core-web-vitals';

export default [
  ...nextVitals,
  { ignores: ['.next/**', 'node_modules/**', 'dist-app/**'] },
  // The React Compiler is not enabled. Keep its effect-performance advice
  // visible while enforcing correctness rules as errors during the migration.
  { rules: { 'react-hooks/set-state-in-effect': 'warn' } },
];
