# Segurança

Relate vulnerabilidades em canal privado ao mantenedor; não abra uma issue pública com tokens, dados pessoais ou passos exploráveis.

## Práticas do aplicativo

- Nunca inclua `.env`, tokens, senhas ou chaves privadas em commits.
- Use uma URL HTTPS para `EXPO_PUBLIC_API_URL` em builds distribuídos.
- No Android/iOS, tokens de sessão ficam no SecureStore; no Expo Web de desenvolvimento, ficam somente no `sessionStorage` da aba. O refresh token é rotacionado pela API.
- Filas offline não armazenam credenciais; guardam somente identificadores e operações pendentes.
- Links de redefinição e verificação devem ser tratados como segredos de uso único.

## Dependências

Execute `npm audit --omit=dev`, `npx expo-doctor`, testes e export do bundle em cada atualização do SDK. Advisories do toolchain devem ser reavaliados sem aplicar `npm audit fix --force`, pois isso pode migrar o Expo de forma incompatível.

O advisory atual de `image-size` afeta parsers HEIF/ICNS/JXL do processo de build. O `postinstall` executa `scripts/patch-metro-image-size.cjs`, adapta o Metro para a API segura baseada em buffers e desabilita esses parsers; não remova essa proteção enquanto a integração oficial não for atualizada.
