# Elixir

Aplicativo Expo/React Native para descobrir, recomendar e preparar drinks a partir dos ingredientes disponíveis.

## Recursos

- catálogo paginado com busca, categorias e filtros alcoólico/sem álcool;
- recomendador v2 com ingredientes canônicos, aliases, substituições e itens opcionais;
- “Minha bancada” persistente, com sincronização por conta;
- lista de compras inteligente, incluindo quantos drinks uma compra libera;
- modo grupo para planejar data, horário, local e convidados, combinando as bancadas de festas e encontros;
- preparo guiado com passos, timers, avaliações, notas e histórico;
- favoritos com atualização otimista, fila offline e cache de imagens;
- cadastro, login, refresh token, logout, verificação de e-mail e recuperação de senha;
- painel administrativo com diagnóstico da API, busca, filtros e cadastro guiado de receitas;
- imagens de drinks por galeria, câmera ou URL, com upload protegido pelo backend;
- Bottom Tabs nativas, deep links e fallback local quando a API não responde.

## Executar

Requisitos: Node.js 22+ e Expo Go compatível com SDK 54.

```bash
npm ci
```

Crie `.env` na raiz:

```env
EXPO_PUBLIC_API_URL=http://IP-DO-COMPUTADOR:3000
```

Em dispositivo físico, não use `localhost`: informe o IP da rede local ou o IP do Tailscale. Depois:

1. Inicie a API no repositório `elixir-api` com `npm run start:dev`;
2. confirme que `http://IP-DO-COMPUTADOR:3000/health/ready` responde;
3. inicie o aplicativo:

```bash
npx expo start -c
```

Escaneie o QR Code no Expo Go. O painel administrativo exibe o endereço configurado e o estado da conexão. Sem API, o modo visitante mantém catálogo, bancada, compras, favoritos e histórico no aparelho.

O upload usa o Supabase Storage somente pela API. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e, opcionalmente, `SUPABASE_STORAGE_BUCKET` no `.env` do backend. Nunca exponha a service role em variáveis `EXPO_PUBLIC_*`.

## Deep links de conta

- `elixir://app/verify-email?token=...`
- `elixir://app/reset-password?token=...`

Em produção, configure o mesmo esquema no serviço que envia os e-mails.

## Qualidade

```bash
npm run lint
npm test -- --ci
npx expo-doctor
npx expo export --platform android
```

O workflow em `.github/workflows/ci.yml` executa essas verificações em pushes e pull requests para `main`.

## Segurança e armazenamento

- access e refresh tokens ficam no `expo-secure-store`;
- dados não sensíveis e filas offline ficam no AsyncStorage;
- o app não contém credenciais do banco ou chaves privadas;
- use HTTPS para a API fora do ambiente local;
- PostCSS e UUID transitivos foram atualizados por overrides compatíveis com Expo 54;
- o advisory restante é do `image-size` usado pelo Metro. Como ainda não há release que o npm considere corrigido, os parsers afetados (`heif`, `icns` e `jxl`) são explicitamente desabilitados em `metro.config.js`. Eles não são formatos aceitos pelo catálogo do app;
- a CI bloqueia vulnerabilidades críticas e qualquer futura troca de SDK deve repetir Expo Doctor, testes e export nativo.

## Estrutura

```text
App.js
src/
  components/   componentes reutilizáveis
  contexts/     sessão e estado compartilhado
  data/         catálogo de fallback
  screens/      telas e fluxos
  services/     API, cache e persistência offline
  theme/        tokens visuais
```
