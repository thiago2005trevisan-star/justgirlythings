# Just Girly Things — Site Oreagon
Versão independente preparada para Vercel (Hobby) e Supabase (Free).

## O que foi preservado
O desenho, as ilustrações originais, o layout responsivo, os quatro posts fictícios, a confirmação de entrada, a pesquisa, as categorias, o perfil com apelido, posts, comentários, curtidas e exclusão das próprias publicações. A autenticação foi adaptada para Supabase Auth. A confirmação de entrada é autodeclaração e não verifica identidade ou gênero. A autorização de ações utiliza o identificador validado pelo Supabase no servidor.

O banco anterior continha zero entradas, curtidas e membros na data da consulta (18/12/2026). As publicações iniciais estão em `server/stories.js`, foram copiadas integralmente e não precisam de importação SQL. Se alguém usar o site antigo depois da consulta, será necessária nova conferência antes de encerrar o serviço. Não existe exportação de senhas; uma conta ChatGPT anterior precisaria se cadastrar novamente com o novo provedor. O site antigo permanece ativo.

## 1. Código para o GitHub
Extraia o ZIP. Abra o repositório [justgirlythings](https://github.com/thiago2005trevisan-star/justgirlythings). Se estiver vazio, clique em **uploading an existing file**. Caso já tenha arquivos, use **Add file > Upload files**, revise possíveis conflitos antes de confirmar. Arraste os arquivos e pastas internos do ZIP, de modo que `package.json`, `index.html`, `api/`, `src/`, `server/`, `public/` e `supabase/` fiquem na raiz do repositório. Clique em **Commit changes**. Não envie `.env.local`, chaves, credenciais ou `node_modules`.

Alternativa para repositório vazio, com Git instalado e autenticado no seu computador:
```powershell
git init -b main
git add .
git commit -m "JGT: migracao para Vercel e Supabase"
git remote add origin https://github.com/thiago2005trevisan-star/justgirlythings.git
git push -u origin main
```
Execute dentro da pasta extraída. Se já houver commits no GitHub, use um clone e crie um commit sobre a versão existente. Não force push.

## 2. Criar banco de dados Supabase
1. Abra https://supabase.com/dashboard e crie um projeto `justgirlythings` em uma organização Free. Selecione uma região próxima aos leitores. Crie uma senha forte para o banco e guarde-a em seu gerenciador de senhas.
2. Abra **SQL Editor > New query**. Copie todo o conteúdo de `supabase/schema.sql`, cole no editor e clique **Run**. O script cria as três tabelas e duas funções privadas com controle de acesso. Não rode no banco de um projeto alheio.
3. Na conexão do projeto ou nas configurações de API, copie o Project URL e a Publishable key. Nas configurações **API Keys**, obtenha uma Secret key (ou chave legada service_role). A chave secreta ficará exclusivamente no ambiente privado da Vercel. Nunca cole no GitHub, em mensagens ou em código público.
4. Deixe a confirmação de e-mail ativa. O SMTP padrão não envia a usuários externos e tem limite baixo. Para cadastro público, configure pelo menos um método de autenticação descrito abaixo.

## 3. Login Google (recomendado para o plano gratuito)
O login Google permite que membros criem um perfil sem depender do envio de e-mails do Supabase. Selecione essa opção para começar sem SMTP.

- Consulte o guia oficial https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- Abra https://console.cloud.google.com/auth/clients e selecione/crie um projeto Google Cloud. Configure a tela de consentimento, nome JGT, público externo e e-mail de suporte. Use apenas os escopos básicos de perfil/e-mail.
- Crie um OAuth Client do tipo Web application. Em **Authorized JavaScript origins** coloque a origem final do Vercel (por exemplo, https://justgirlythings.vercel.app). Em **Authorized redirect URIs** use a URL de callback exibida no painel Supabase Google provider, normalmente `https://<project-ref>.supabase.co/auth/v1/callback`. Nunca use o domínio Vercel como callback do Google.
- Em Supabase **Authentication > Sign In / Providers > Google**, habilite o provedor e cole Client ID e Client Secret do Google. Salve. Publique o aplicativo OAuth para uso externo quando estiver pronto; no modo de teste, somente os usuários de teste podem entrar.
- No Supabase, deixe o provider Email desativado se somente Google será utilizado (`VITE_AUTH_EMAIL_PASSWORD=false`). Alternativamente, configure SMTP próprio e habilite o e-mail/senha com verificação de e-mail. Guia: https://supabase.com/docs/guides/auth/auth-smtp . Verifique custos e limites do serviço SMTP escolhido antes de utilizá-lo.

## 4. Publicar na Vercel
1. Acesse https://vercel.com/new usando sua conta GitHub. Selecione apenas o repositório `justgirlythings` quando autorizar a integração GitHub da Vercel.
2. Importe o repositório para um projeto Hobby e escolha o nome `justgirlythings`. O endereço exato depende de disponibilidade; confira o domínio atribuído no painel.
3. Framework Preset: **Vite**. Root Directory: `./`. Build Command: `npm run build`. Output Directory: `dist`. Node.js: 22.x. O arquivo `vercel.json` já define o framework e os comandos.
4. Antes de clicar Deploy, configure estas variáveis em Environment Variables. Use os valores do SEU projeto Supabase. Configure Production e, se desejar testes privados, Preview.

| Variável | Valor |
| --- | --- |
| VITE_SUPABASE_URL | Project URL, ex. https://abc.supabase.co |
| VITE_SUPABASE_PUBLISHABLE_KEY | Chave publishable (ou anon) |
| SUPABASE_SECRET_KEY | Chave secret (ou service_role), secret/sensitive |
| VITE_AUTH_GOOGLE | true se Google estiver configurado |
| VITE_AUTH_EMAIL_PASSWORD | false para Google apenas; true somente com SMTP próprio |

A chave secreta nunca pode ter prefixo VITE_. O código do navegador contém somente a URL e a chave publicável.
5. Clique **Deploy**. Copie o domínio de produção atribuído. Se o nome for diferente, abra **Settings > Domains** para escolher um nome disponível dentro de vercel.app.
6. No painel Supabase **Authentication > URL Configuration**, defina **Site URL** com o endereço Vercel FINAL. Em **Redirect URLs**, adicione o endereço final com `/?perfil=1` e, para recuperação por e-mail, `/?recuperar=1`. Não use wildcard amplo para produção. Atualize o Authorized JavaScript origins no Google Cloud com a origem final.
7. Teste o endereço público em uma janela anônima. Se a Vercel não publicou as variáveis durante o primeiro build, ajuste-as e use **Redeploy**.

## 5. Validação e manutenção
- Abra o endereço. Escolha "Não sou" e confirme que o blog fica fechado. Volte e escolha "Sim, quero entrar". As quatro publicações fictícias devem aparecer.
- Entre pelo Google ou pelo método de e-mail configurado, escolha um apelido, publique um texto de teste, comente e curta. Abra outra janela e confirme que o post está visível. Apague somente seu post de teste e verifique que comentário e curtida também desapareceram.
- Mantenha o site antigo disponível até confirmar o novo domínio e a autenticação ponta a ponta. Para migrar eventuais posts posteriores, compare novamente os dados e associe-os aos novos perfis; os identificadores de conta de provedores distintos não são intercambiáveis.
- Use os planos gratuitos, respeitando os limites e a finalidade pessoal Hobby. O Supabase Free pode pausar projetos pouco ativos por uma semana. Não autorize upgrade ou serviços pagos sem confirmar.
- Alterações futuras no GitHub podem disparar um novo deploy automaticamente. Envie somente código, nunca segredos.
- Para evitar conteúdo abusivo em um blog público, mantenha regras de RP e planeje moderação. A versão original e esta versão permitem apagar as próprias publicações, mas não incluem painel de moderador.

## Desenvolvimento local
Node.js 22.x e npm.
```powershell
npm ci
Copy-Item .env.example .env.local
# Edite .env.local com suas variáveis reais.
npm run dev
npm test
npm run build
```
Os testes do backend usam dados simulados. O teste de banco executa a migração e verifica permissões, relações e operações PostgreSQL localmente via PGlite. O build foi testado, mas o login e o deploy públicos precisam de um projeto Supabase e Vercel reais.

## Créditos
Adaptação de SCP-4319 e Just Girly Things para o RP do Site Oreagon.
- https://scp-wiki.wikidot.com/scp-4319
- https://scp-wiki.wikidot.com/just-girly-things-hub
- Conteúdo derivado da SCP Wiki sob CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/.
