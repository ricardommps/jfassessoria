# Fontes locais do painel

- `public-sans-latin-variable.woff2`: Public Sans, subconjunto latino, fonte variável; o tema utiliza os pesos 400–800.
- `barlow-latin-900.woff2`: Barlow Black, subconjunto latino, peso 900.

Arquivos preservados do cache das fontes Google já utilizadas pelo projeto. Ambos
incluem os caracteres de português e mantêm os avisos originais de copyright.
As licenças SIL Open Font License estão nos arquivos `PublicSans-OFL.txt` e
`Barlow-OFL.txt`, obtidos no repositório oficial Google Fonts:

- https://github.com/google/fonts/tree/main/ofl/publicsans
- https://github.com/google/fonts/tree/main/ofl/barlow

O carregamento usa `next/font/local`: estes arquivos precisam ser versionados
junto de `typography.js` para que o build e os clientes usem os recursos locais.
Não é necessário acessar Google Fonts durante o build.
