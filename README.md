<div align="center">
	<h1>Elixir</h1>
	<strong>Biblioteca Digital de Coquetelaria</strong>
</div>

---

## Como rodar o aplicativo

Para testar o Elixir no celular ou emulador Android/iOS:

### Pré-requisitos

- Node.js instalado
- Expo Go no celular, se quiser testar em dispositivo físico
- `elixir-api` rodando localmente, se quiser consumir dados reais

### Instalação de dependências

```bash
npm install
```

### Configuração da API

O projeto já pode usar um arquivo `.env` na raiz:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Se estiver testando no celular com Expo Go, troque `localhost` pelo IP local da sua máquina.

Depois reinicie o Expo com cache limpo:

```bash
npx expo start -c
```

Se a variável não for definida ou a API estiver inacessível, use **Continuar sem conta**. O catálogo funciona com fallback local e os favoritos ficam salvos apenas no aparelho.

### Iniciar o projeto

```bash
npx expo start
```

### Conexão

1. Abra o Expo Go no celular ou escolha Android/iOS no terminal.
2. Escaneie o QR Code gerado pelo Expo.
3. Mantenha celular e computador na mesma rede se estiver usando a API local.

---

## Resumo do projeto

O Elixir é um aplicativo React Native com foco em navegação de catálogo de drinks. A tela inicial tenta carregar o catálogo pela API e, se ela não estiver disponível, cai automaticamente para os dados mockados para manter a experiência utilizável.

---

## Pilha tecnológica

- React Native com Expo
- React Navigation
- JavaScript
- API própria com fallback para mock local

---

## Estrutura de arquivos

```text
elixir/
|-- App.js
|-- src/
|   |-- assets/           # Imagens e ícones estáticos
|   |-- components/       # Componentes reutilizáveis
|   |-- contexts/         # Estado global de autenticação
|   |-- data/             # Fallback local do catálogo
|   |-- screens/          # Telas principais
|   |-- services/         # Integração com a API
|   `-- theme/            # Paleta e tokens visuais
```

---

## Funcionalidades atuais

1. Navegação entre catálogo e detalhes do drink
2. Busca em tempo real por nome
3. Consumo da API quando `EXPO_PUBLIC_API_URL` está configurada
4. Fallback automático para mock local quando a API falha, não existe ou está sem drinks publicados
5. Login, cadastro e restauração de sessão com armazenamento seguro
6. Área administrativa para contas com papel `ADMIN`
7. Criação, edição, publicação e arquivamento de drinks
8. Recomendação de receitas a partir dos ingredientes disponíveis

## Recomendações por ingredientes

Na Home, abra **O que posso preparar?**, selecione os ingredientes que estão
disponíveis e toque em **Ver recomendações**. A seleção é temporária e não fica
salva na conta ou no aparelho.

As receitas são ordenadas pela cobertura dos ingredientes. Resultados com pelo
menos 60% aparecem como recomendados; quando nenhum drink alcança esse limite,
o aplicativo mostra até três opções em **Quase lá**. Água, gelo e açúcar são
considerados automaticamente disponíveis.

Com a API conectada, o ranking considera todos os drinks publicados. Se a API
falhar, o aplicativo repete a mesma regra usando o catálogo local e informa que
os resultados podem ser limitados.

### Testes do aplicativo

```bash
npm test
```

## Administração do catálogo

Depois que uma conta for promovida pela API, uma aba **Admin** aparece automaticamente no aplicativo. Nela é possível criar categorias, cadastrar ingredientes junto da receita, salvar rascunhos, publicar e arquivar drinks.

Os ingredientes são informados um por linha no formato:

```text
nome | quantidade | unidade
```
