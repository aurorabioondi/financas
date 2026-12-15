# Finanças: como colocar no ar

## 1. Banco de dados e login (Supabase, grátis)
1. Crie uma conta em supabase.com e clique em **New project**. Guarde a senha do banco.
2. Vá em **SQL Editor → New query**, cole todo o conteúdo de `supabase.sql` e clique em **Run**.
3. Vá em **Project Settings → API** e copie a **Project URL** e a chave **anon / publishable**. Essa chave é pública e pode ficar no app, porque o banco só mostra a cada pessoa os dados dela.
4. Abra `config.js` e cole a URL e a chave entre as aspas.

## 2. Publicar o site
A forma mais rápida é o **Netlify Drop**: entre em app.netlify.com/drop e arraste esta pasta inteira. Ele gera um endereço `https://….netlify.app`.

Se quiser receber atualizações automáticas, use GitHub + Vercel: coloque a pasta num repositório do GitHub e importe o repositório na Vercel. Toda mudança enviada ao GitHub vai para o ar sozinha.

## 3. Avisar o Supabase do endereço do site
No Supabase, vá em **Authentication → URL Configuration**, coloque o endereço do site em **Site URL** e também em **Redirect URLs**. Sem isso, os e-mails de confirmação e de "esqueci a senha" apontam para o lugar errado.

## 4. Instalar no celular
- **iPhone:** abra o endereço no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".
- **Android:** abra no Chrome, toque no menu ⋮ e depois em "Instalar app" ou "Adicionar à tela inicial".

## Ao publicar uma mudança
Troque a versão em `sw.js` (por exemplo, de `financas-v1` para `financas-v2`) para os celulares buscarem os arquivos novos.
