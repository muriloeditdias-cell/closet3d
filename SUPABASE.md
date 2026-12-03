# Supabase (opcional)

Sem Supabase, tudo fica salvo no navegador (IndexedDB), só neste aparelho. Com ele, a mesma conta abre o closet em vários aparelhos.

1. Crie um projeto em supabase.com.
2. No **SQL Editor**, cole e execute [`supabase/schema.sql`](../supabase/schema.sql). Ele cria as tabelas `pieces` e `looks`, as regras de acesso (RLS) e o bucket privado `closet` para as fotos.
3. Nas configurações de API do projeto, copie a **URL** e a chave **pública** (`anon` ou `publishable`).
4. Preencha `config.js`:

   ```js
   supabase: { url: 'https://SEU-PROJETO.supabase.co', anonKey: 'CHAVE-PUBLICA' },
   ```

5. Crie o usuário no painel do Supabase, como em [SENHA-E-IA.md](SENHA-E-IA.md), e recarregue o app. Ele pede a senha ao abrir.
6. Use **Enviar dados deste aparelho** para copiar o que já estava salvo. A demonstração não é enviada.

## Segurança

- A chave pública pode ficar no navegador. Quem protege os dados são as regras RLS, então não pule o passo 2.
- **Nunca** coloque a chave `service_role` ou `secret` em `config.js`.
- O projeto pode exigir confirmação de e-mail. Nesse caso, confirme antes de entrar.
- Depois que a sua conta existir, desligue novos cadastros no painel de autenticação se só você for usar.

## Limites

- As preferências (piso, luz, cabelo) e a roupa que está no boneco continuam salvas por aparelho.
- Não há edição sem internet: se a nuvem falhar ao abrir, o app avisa e mostra os dados do aparelho.
- A integração foi escrita e revisada, mas ainda não foi testada com um projeto Supabase real.
