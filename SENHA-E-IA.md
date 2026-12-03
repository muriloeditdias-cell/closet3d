# Senha e IA no site publicado

O site fica no GitHub. As roupas, as fotos, a senha e a chave da IA ficam no Supabase. Os nomes dos menus podem mudar um pouco com o tempo.

## 1. Banco de dados

1. Crie uma conta e um projeto em supabase.com.
2. Abra **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e execute.

## 2. A senha dela

1. Em **Authentication → Users**, use **Add user → Create new user**.
2. E-mail: `meu-closet@example.com`. É um endereço inventado, que ninguém recebe. Se o painel recusar, use um e-mail seu e deixe `loginEmail` vazio no passo 5; nesse caso o app pede e-mail e senha.
3. Escolha uma senha longa (12 caracteres ou mais), só para isso, e marque a confirmação automática (**Auto Confirm User**).
4. Nas opções de login do projeto, **desligue novos cadastros** (Allow new users to sign up).

Com o e-mail inventado não existe "esqueci a senha". Para trocar, execute no SQL Editor:

```sql
update auth.users set encrypted_password = extensions.crypt('NOVA-SENHA', extensions.gen_salt('bf'))
where email = 'meu-closet@example.com';
```

Não apague o usuário: isso apaga o closet dele.

## 3. Chave gratuita da IA (Gemini, do Google)

1. Entre em aistudio.google.com/apikey com uma conta Google e aceite os termos. É preciso ter 18 anos ou mais.
2. Clique em **Create API key** e copie a chave. Ela só vai no passo 4: não mande por mensagem nem coloque em arquivos.
3. Se aparecer **Unrestricted** ao lado da chave, use **Add restrictions → Restrict to Gemini API only**.
4. **Não ative o faturamento (billing)** nesse projeto. Sem ele, não há cobrança: quando o limite acaba, a IA só para por um tempo.

## 4. Função da IA

1. No Supabase, abra **Edge Functions** e crie uma função pelo editor do painel com o nome exato `closet-ai`.
2. Apague o exemplo, cole todo o conteúdo de `supabase/functions/closet-ai/index.ts` e publique. Nos detalhes da função, **desligue** **Verify JWT with legacy secret** e salve: essa opção só aceita o formato antigo de login. A própria função confere o login dela no Supabase e a lista `ALLOWED_EMAILS`.
3. Em **Edge Functions → Secrets**, adicione:

| Nome | Valor |
| --- | --- |
| `GEMINI_API_KEY` | a chave do passo 3 |
| `ALLOWED_EMAILS` | `meu-closet@example.com` |
| `DAILY_LIMIT` | `40` (usos por dia; opcional) |

## 5. Ligar no app

Em `config.js`, com a URL e a chave **pública** (`publishable` ou `anon`) do projeto:

```js
supabase: { url: 'https://SEU-PROJETO.supabase.co', anonKey: 'CHAVE-PUBLICA' },
loginEmail: 'meu-closet@example.com',
ai: 'supabase',
```

Envie o arquivo para o GitHub. Ao abrir o site, o app pede a senha. Em **Configurações → Inteligência artificial** deve aparecer "Ligada". Se não aparecer, a própria tela mostra o motivo.

## Como ela usa

- **Cadastrar:** ao adicionar a primeira foto, a IA preenche a ficha e escolhe o molde 3D mais parecido. Ela confere e salva.
- **Várias fotos:** até 20 por vez, uma peça por foto. Tudo é salvo e fica com o botão **Conferir**.
- **Sugerir looks com esta peça** e **Monte Meu Look:** a IA usa só peças do closet.

## O que saber

- **Não é uma cópia da roupa.** A personagem veste um molde parecido, com a cor e a estampa sugeridas.
- **Custo:** nenhum no nível gratuito do Gemini, com faturamento desligado. Há limite por minuto e por dia, que aparece em aistudio.google.com/rate-limit. O Google pode mudar as regras.
- **Privacidade:** no nível gratuito, o Google usa o que é enviado para melhorar os produtos, e pessoas podem revisar. Fotografe **só a roupa**, sem rosto, documentos nem outras pessoas. As fichas das peças também são enviadas quando ela pede looks à IA.
- **Idade:** os termos do Google exigem 18 anos ou mais e proíbem o uso em apps voltados a menores de idade ou que eles provavelmente vão usar. Também descrevem a API como serviço para uso profissional ou comercial. Leia os termos antes de usar.
- **Modelos:** `gemini-3.6-flash` e, se faltar cota, `gemini-3.5-flash-lite`. Se forem desativados, crie o segredo `GEMINI_MODEL` com outros nomes separados por vírgula.
- **Claude, pago:** `ANTHROPIC_API_KEY` no lugar de `GEMINI_API_KEY`. O app nunca troca sozinho da gratuita para a paga.
- **Planos gratuitos** do Supabase podem pausar o projeto depois de um tempo sem uso. Basta reativar no painel.
- Se mudar `server/ai-core.mjs`, rode `node tools/build-function.mjs` e cole a função de novo.

## O que foi testado

Login, identificação, várias fotos, looks, limite diário e bloqueio de contas não liberadas passaram com um Supabase e uma IA **simulados**. Falta o teste com os serviços reais.
