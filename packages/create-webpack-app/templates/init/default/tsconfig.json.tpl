{
  "compilerOptions": {
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "target": "<% if (useTsLoader) { %>es2022<% } else { %>esnext<% } %>",
    "allowJs": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "verbatimModuleSyntax": true,
<% if (useTsLoader) { %>    "jsx": "react-jsx",<% } else { %>    "erasableSyntaxOnly": true,<% } %>
    "isolatedModules": true,
    "rewriteRelativeImportExtensions": true
  },
  "include": ["./src/**/*"],
  "exclude": ["./node_modules"]
}
